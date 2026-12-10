import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { PrismaService } from 'src/prisma/prisma.service';
import { VaultCryptoService } from './vault-crypto.service';

const MAX_ATTEMPTS_BEFORE_LOCKOUT = 5;
const BASE_LOCKOUT_MS = 15 * 60 * 1000;
const MAX_LOCKOUT_MS = 24 * 60 * 60 * 1000;
const MAX_ITEMS = 2000;
const MAX_CIPHERTEXT_CHARS = 128 * 1024;

// Minimums the server enforces so a tampered client can't register a vault
// with a cheap-to-crack key derivation.
const KDF_LIMITS = {
  memoryKiB: { min: 19 * 1024, max: 1024 * 1024 },
  iterations: { min: 2, max: 10 },
  parallelism: { min: 1, max: 4 },
};

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

export interface KdfParams {
  alg: 'argon2id';
  memoryKiB: number;
  iterations: number;
  parallelism: number;
}

/** Client-side ciphertext: AES-256-GCM output, base64 encoded. */
export interface CipherBlob {
  v: 1;
  iv: string;
  ct: string;
}

export interface SetupInput {
  kdfSalt: string;
  kdfParams: KdfParams;
  authKey: string;
  encryptedDek: CipherBlob;
  /** Raw DEK, base64 — sent once over the authenticated connection so the
   *  server can hold a standing escrow copy for owner-authenticated reset. */
  rawDek: string;
  /** ECDH P-256 sharing keypair, generated client-side alongside the DEK. */
  publicKey?: string;
  encryptedPrivateKey?: CipherBlob;
  rawPrivateKey?: string;
}

export interface ChangeMasterInput {
  currentAuthKey: string;
  newKdfSalt: string;
  newKdfParams: KdfParams;
  newAuthKey: string;
  newEncryptedDek: CipherBlob;
  /** Re-wrap of the same sharing private key under the new master password. */
  newEncryptedPrivateKey?: CipherBlob;
}

export interface EnableRecoveryInput {
  /** Raw DEK (not wrapped by the KEK), base64 — only sent while the vault is
   *  already unlocked, i.e. the admin currently knows their master password. */
  rawDek: string;
  rawPrivateKey?: string;
}

export interface OwnerResetCompleteInput {
  newKdfSalt: string;
  newKdfParams: KdfParams;
  newAuthKey: string;
  newEncryptedDek: CipherBlob;
  newEncryptedPrivateKey?: CipherBlob;
}

export interface KeypairInput {
  publicKey: string;
  encryptedPrivateKey: CipherBlob;
}

export interface CreateShareInput {
  toAdminId: string;
  fromItemId?: string;
  ephemeralPublicKey: string;
  payload: CipherBlob;
}

@Injectable()
export class VaultService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: VaultCryptoService,
  ) {}

  // ─── Validation ────────────────────────────────────────────────────────

  private assertBase64(value: unknown, field: string, bytes?: number): string {
    if (typeof value !== 'string' || !BASE64.test(value)) {
      throw new BadRequestException(`${field} must be base64`);
    }
    if (bytes !== undefined && Buffer.from(value, 'base64').length !== bytes) {
      throw new BadRequestException(`${field} must be ${bytes} bytes`);
    }
    return value;
  }

  private assertKdf(params: any): KdfParams {
    if (!params || params.alg !== 'argon2id') {
      throw new BadRequestException('kdfParams.alg must be argon2id');
    }
    for (const key of Object.keys(KDF_LIMITS) as (keyof typeof KDF_LIMITS)[]) {
      const v = params[key];
      const { min, max } = KDF_LIMITS[key];
      if (!Number.isInteger(v) || v < min || v > max) {
        throw new BadRequestException(`kdfParams.${key} must be between ${min} and ${max}`);
      }
    }
    return {
      alg: 'argon2id',
      memoryKiB: params.memoryKiB,
      iterations: params.iterations,
      parallelism: params.parallelism,
    };
  }

  private assertBlob(blob: any, field: string): string {
    if (!blob || blob.v !== 1) throw new BadRequestException(`${field} is malformed`);
    this.assertBase64(blob.iv, `${field}.iv`, 12);
    this.assertBase64(blob.ct, `${field}.ct`);
    if (blob.ct.length > MAX_CIPHERTEXT_CHARS) {
      throw new BadRequestException(`${field} is too large`);
    }
    // GCM tag alone is 16 bytes; anything shorter cannot be real ciphertext.
    if (Buffer.from(blob.ct, 'base64').length < 17) {
      throw new BadRequestException(`${field} is malformed`);
    }
    return JSON.stringify({ v: 1, iv: blob.iv, ct: blob.ct });
  }

  // ─── Vault lifecycle ───────────────────────────────────────────────────

  async status(adminId: string) {
    const vault = await this.prisma.vaultAccount.findUnique({ where: { adminId } });
    if (!vault) return { exists: false };
    return {
      exists: true,
      kdfSalt: vault.kdfSalt,
      kdfParams: vault.kdfParams,
      lockedUntil: vault.lockedUntil && vault.lockedUntil > new Date() ? vault.lockedUntil : null,
      lastUnlockedAt: vault.lastUnlockedAt,
      canShare: Boolean(vault.publicKey),
      canRecover: Boolean(vault.escrowDek),
    };
  }

  async setup(adminId: string, input: SetupInput) {
    const kdfSalt = this.assertBase64(input?.kdfSalt, 'kdfSalt', 16);
    const kdfParams = this.assertKdf(input?.kdfParams);
    const authKey = this.assertBase64(input?.authKey, 'authKey', 32);
    const dek = this.assertBlob(input?.encryptedDek, 'encryptedDek');
    const rawDek = this.assertBase64(input?.rawDek, 'rawDek', 32);
    const keypair = input?.publicKey ? this.assertKeypair(input) : null;
    const rawPrivateKey = input?.rawPrivateKey
      ? this.assertBase64(input.rawPrivateKey, 'rawPrivateKey')
      : null;
    if (keypair && !rawPrivateKey) {
      throw new BadRequestException('rawPrivateKey is required for a sharing-enabled vault');
    }

    const existing = await this.prisma.vaultAccount.findUnique({ where: { adminId } });
    if (existing) throw new ConflictException('Vault already exists');

    const authSalt = this.crypto.newSalt();
    const authHash = await this.crypto.hashAuthKey(authKey, authSalt);
    // Id is chosen up front so the DEK envelope can be bound to it via AAD.
    const id = randomUUID();
    const vault = await this.prisma.vaultAccount.create({
      data: {
        id,
        adminId,
        kdfSalt,
        kdfParams: kdfParams as any,
        authSalt,
        authHash,
        encryptedDek: this.crypto.seal(dek, this.dekContext(id)),
        escrowDek: this.crypto.seal(rawDek, this.escrowDekContext(id)),
        publicKey: keypair?.publicKey ?? null,
        encryptedPrivateKey: keypair ? this.crypto.seal(keypair.privateKey, this.privateKeyContext(id)) : null,
        escrowPrivateKey: rawPrivateKey ? this.crypto.seal(rawPrivateKey, this.escrowPrivateKeyContext(id)) : null,
        lastUnlockedAt: new Date(),
      },
    });
    return { token: this.issueSession(adminId, vault.id, vault.sessionVersion) };
  }

  async unlock(adminId: string, authKey: string) {
    this.assertBase64(authKey, 'authKey', 32);
    const vault = await this.prisma.vaultAccount.findUnique({ where: { adminId } });
    if (!vault) throw new NotFoundException('No vault set up yet');
    this.assertNotLockedOut(vault.lockedUntil);

    const ok = await this.crypto.verifyAuthKey(authKey, vault.authSalt, vault.authHash);
    if (!ok) await this.recordFailure(vault.id);

    const fresh = await this.prisma.vaultAccount.update({
      where: { id: vault.id },
      data: { failedAttempts: 0, lockedUntil: null, lastUnlockedAt: new Date() },
    });
    return {
      encryptedDek: JSON.parse(this.crypto.open(fresh.encryptedDek, this.dekContext(fresh.id))),
      encryptedPrivateKey: fresh.encryptedPrivateKey
        ? JSON.parse(this.crypto.open(fresh.encryptedPrivateKey, this.privateKeyContext(fresh.id)))
        : null,
      publicKey: fresh.publicKey,
      token: this.issueSession(adminId, fresh.id, fresh.sessionVersion),
    };
  }

  /** Revokes every open vault session for this admin (all tabs/devices). */
  async lock(adminId: string) {
    await this.prisma.vaultAccount.updateMany({
      where: { adminId },
      data: { sessionVersion: { increment: 1 } },
    });
  }

  async changeMaster(adminId: string, vaultId: string, input: ChangeMasterInput) {
    const currentAuthKey = this.assertBase64(input?.currentAuthKey, 'currentAuthKey', 32);
    const kdfSalt = this.assertBase64(input?.newKdfSalt, 'newKdfSalt', 16);
    const kdfParams = this.assertKdf(input?.newKdfParams);
    const newAuthKey = this.assertBase64(input?.newAuthKey, 'newAuthKey', 32);
    const dek = this.assertBlob(input?.newEncryptedDek, 'newEncryptedDek');
    // The keypair itself never changes (existing shares are wrapped to the same
    // public key) — only its private-key envelope is re-wrapped for the new KEK.
    const newPrivateKey = input?.newEncryptedPrivateKey
      ? this.assertBlob(input.newEncryptedPrivateKey, 'newEncryptedPrivateKey')
      : null;

    const vault = await this.prisma.vaultAccount.findUnique({ where: { id: vaultId } });
    if (!vault || vault.adminId !== adminId) throw new NotFoundException('Vault not found');
    this.assertNotLockedOut(vault.lockedUntil);
    if (!(await this.crypto.verifyAuthKey(currentAuthKey, vault.authSalt, vault.authHash))) {
      await this.recordFailure(vault.id);
    }
    if (vault.publicKey && !newPrivateKey) {
      throw new BadRequestException('newEncryptedPrivateKey is required for a sharing-enabled vault');
    }

    const authSalt = this.crypto.newSalt();
    const updated = await this.prisma.vaultAccount.update({
      where: { id: vault.id },
      data: {
        kdfSalt,
        kdfParams: kdfParams as any,
        authSalt,
        authHash: await this.crypto.hashAuthKey(newAuthKey, authSalt),
        encryptedDek: this.crypto.seal(dek, this.dekContext(vault.id)),
        ...(newPrivateKey && { encryptedPrivateKey: this.crypto.seal(newPrivateKey, this.privateKeyContext(vault.id)) }),
        failedAttempts: 0,
        lockedUntil: null,
        sessionVersion: { increment: 1 },
      },
    });
    return { token: this.issueSession(adminId, updated.id, updated.sessionVersion) };
  }

  /**
   * Lets an admin who still knows their current master password hand the
   * server a standing escrow copy of their raw DEK (and sharing private key),
   * wrapped only with the server key. This is what makes owner-reset possible
   * later if they forget their password — vaults created before this existed
   * need to call this once while still unlocked to opt in.
   */
  async enableRecovery(adminId: string, vaultId: string, input: EnableRecoveryInput) {
    const vault = await this.prisma.vaultAccount.findUnique({ where: { id: vaultId } });
    if (!vault || vault.adminId !== adminId) throw new NotFoundException('Vault not found');
    const rawDek = this.assertBase64(input?.rawDek, 'rawDek', 32);
    const rawPrivateKey = input?.rawPrivateKey
      ? this.assertBase64(input.rawPrivateKey, 'rawPrivateKey')
      : null;
    if (vault.publicKey && !rawPrivateKey) {
      throw new BadRequestException('rawPrivateKey is required for a sharing-enabled vault');
    }

    await this.prisma.vaultAccount.update({
      where: { id: vault.id },
      data: {
        escrowDek: this.crypto.seal(rawDek, this.escrowDekContext(vault.id)),
        ...(rawPrivateKey && { escrowPrivateKey: this.crypto.seal(rawPrivateKey, this.escrowPrivateKeyContext(vault.id)) }),
      },
    });
    return { ok: true };
  }

  async disableRecovery(adminId: string, vaultId: string) {
    const vault = await this.prisma.vaultAccount.findUnique({ where: { id: vaultId } });
    if (!vault || vault.adminId !== adminId) throw new NotFoundException('Vault not found');
    await this.prisma.vaultAccount.update({
      where: { id: vault.id },
      data: { escrowDek: null, escrowPrivateKey: null },
    });
    return { ok: true };
  }

  /**
   * Step 1 of owner-authenticated recovery: the admin is logged in (normal
   * admin auth) but has forgotten their master password, so cannot produce a
   * vault session the normal way. If they previously enabled recovery, the
   * server unwraps its standing escrow copy of the DEK and hands it back —
   * this is the explicit trade-off described on the model: the server can
   * do this without ever knowing the master password.
   */
  async ownerResetStart(adminId: string) {
    const vault = await this.prisma.vaultAccount.findUnique({ where: { adminId } });
    if (!vault) throw new NotFoundException('No vault set up yet');
    if (!vault.escrowDek) {
      throw new BadRequestException(
        'Recovery was never enabled for this vault. Unlock it with your current password once to enable it first.',
      );
    }
    return {
      rawDek: this.crypto.open(vault.escrowDek, this.escrowDekContext(vault.id)),
      rawPrivateKey: vault.escrowPrivateKey
        ? this.crypto.open(vault.escrowPrivateKey, this.escrowPrivateKeyContext(vault.id))
        : null,
      publicKey: vault.publicKey,
    };
  }

  /** Step 2: the browser re-wrapped the DEK (and private key) under a brand
   *  new master password; store the new envelopes and new KDF/auth material. */
  async ownerResetComplete(adminId: string, input: OwnerResetCompleteInput) {
    const kdfSalt = this.assertBase64(input?.newKdfSalt, 'newKdfSalt', 16);
    const kdfParams = this.assertKdf(input?.newKdfParams);
    const newAuthKey = this.assertBase64(input?.newAuthKey, 'newAuthKey', 32);
    const dek = this.assertBlob(input?.newEncryptedDek, 'newEncryptedDek');

    const vault = await this.prisma.vaultAccount.findUnique({ where: { adminId } });
    if (!vault) throw new NotFoundException('No vault set up yet');
    if (!vault.escrowDek) throw new BadRequestException('Recovery is not enabled for this vault');

    const newPrivateKey = input?.newEncryptedPrivateKey
      ? this.assertBlob(input.newEncryptedPrivateKey, 'newEncryptedPrivateKey')
      : null;
    if (vault.publicKey && !newPrivateKey) {
      throw new BadRequestException('newEncryptedPrivateKey is required for a sharing-enabled vault');
    }

    const authSalt = this.crypto.newSalt();
    const updated = await this.prisma.vaultAccount.update({
      where: { id: vault.id },
      data: {
        kdfSalt,
        kdfParams: kdfParams as any,
        authSalt,
        authHash: await this.crypto.hashAuthKey(newAuthKey, authSalt),
        encryptedDek: this.crypto.seal(dek, this.dekContext(vault.id)),
        ...(newPrivateKey && { encryptedPrivateKey: this.crypto.seal(newPrivateKey, this.privateKeyContext(vault.id)) }),
        failedAttempts: 0,
        lockedUntil: null,
        sessionVersion: { increment: 1 },
      },
    });
    return { token: this.issueSession(adminId, updated.id, updated.sessionVersion) };
  }

  /** One-time backfill for vaults created before sharing existed. */
  async enableSharing(adminId: string, vaultId: string, input: KeypairInput) {
    const keypair = this.assertKeypair(input);
    const vault = await this.prisma.vaultAccount.findUnique({ where: { id: vaultId } });
    if (!vault || vault.adminId !== adminId) throw new NotFoundException('Vault not found');
    if (vault.publicKey) throw new ConflictException('Sharing is already enabled for this vault');

    await this.prisma.vaultAccount.update({
      where: { id: vault.id },
      data: {
        publicKey: keypair.publicKey,
        encryptedPrivateKey: this.crypto.seal(keypair.privateKey, this.privateKeyContext(vault.id)),
      },
    });
    return { ok: true };
  }

  /**
   * Permanently destroys the vault and every item in it. For a vault with
   * recovery enabled, prefer POST /vault/owner-reset/* — it keeps the data.
   * This is only needed for a vault with recovery never enabled, where a
   * forgotten master password really is unrecoverable.
   */
  async destroy(adminId: string, confirm: string) {
    if (confirm !== 'DELETE MY VAULT') {
      throw new BadRequestException('Type "DELETE MY VAULT" to confirm');
    }
    await this.prisma.vaultAccount.deleteMany({ where: { adminId } });
  }

  // ─── Items ─────────────────────────────────────────────────────────────

  async listItems(vaultId: string) {
    const items = await this.prisma.vaultItem.findMany({
      where: { vaultId },
      orderBy: { updatedAt: 'desc' },
    });
    return items.map((item) => this.toClient(item));
  }

  async createItem(vaultId: string, payload: CipherBlob) {
    const blob = this.assertBlob(payload, 'payload');
    const count = await this.prisma.vaultItem.count({ where: { vaultId } });
    if (count >= MAX_ITEMS) throw new BadRequestException('Vault item limit reached');
    const item = await this.prisma.vaultItem.create({
      data: { vaultId, payload: this.crypto.seal(blob, this.itemContext(vaultId)) },
    });
    return this.toClient(item);
  }

  async updateItem(vaultId: string, id: string, payload: CipherBlob) {
    const blob = this.assertBlob(payload, 'payload');
    await this.findOwnedItem(vaultId, id);
    const item = await this.prisma.vaultItem.update({
      where: { id },
      data: { payload: this.crypto.seal(blob, this.itemContext(vaultId)) },
    });
    return this.toClient(item);
  }

  async deleteItem(vaultId: string, id: string) {
    await this.findOwnedItem(vaultId, id);
    await this.prisma.vaultItem.delete({ where: { id } });
    return { deleted: true };
  }

  async getSessionVersion(vaultId: string): Promise<number | null> {
    const vault = await this.prisma.vaultAccount.findUnique({
      where: { id: vaultId },
      select: { sessionVersion: true },
    });
    return vault?.sessionVersion ?? null;
  }

  // ─── Sharing ───────────────────────────────────────────────────────────
  // An item is shared by wrapping an independent, encrypted snapshot of it to
  // the recipient's public key (ephemeral ECDH + AES-256-GCM) entirely in the
  // browser before it reaches here. The server only ever adds its own opaque
  // wrap layer on top, exactly as it does for personal items — it can't read
  // a shared item's contents any more than it can read a personal one.

  /** Every other admin who has sharing enabled, so the sender can pick a recipient. */
  async getDirectory(selfAdminId: string) {
    const accounts = await this.prisma.vaultAccount.findMany({
      where: { publicKey: { not: null }, adminId: { not: selfAdminId } },
      select: { adminId: true, publicKey: true },
    });
    return accounts.map((a) => ({ adminId: a.adminId, publicKey: a.publicKey }));
  }

  async createShare(fromVaultId: string, fromAdminId: string, input: CreateShareInput) {
    if (!input?.toAdminId || typeof input.toAdminId !== 'string') {
      throw new BadRequestException('toAdminId is required');
    }
    if (input.toAdminId === fromAdminId) {
      throw new BadRequestException('Cannot share an item with yourself');
    }
    const ephemeralPublicKey = this.assertBase64(input.ephemeralPublicKey, 'ephemeralPublicKey', 65);
    const payload = this.assertBlob(input.payload, 'payload');
    const fromItemId =
      input.fromItemId !== undefined && input.fromItemId !== null ? String(input.fromItemId) : null;

    const toVault = await this.prisma.vaultAccount.findUnique({ where: { adminId: input.toAdminId } });
    if (!toVault || !toVault.publicKey) {
      throw new NotFoundException('That admin has not enabled their locker for sharing');
    }

    const share = await this.prisma.vaultSharedItem.create({
      data: {
        fromVaultId,
        toVaultId: toVault.id,
        fromItemId,
        ephemeralPublicKey,
        payload: this.crypto.seal(payload, this.shareContext(toVault.id)),
      },
    });
    return { id: share.id, createdAt: share.createdAt };
  }

  /** Items shared TO me — still just ciphertext; my browser decrypts them with my private key. */
  async listReceivedShares(toVaultId: string) {
    const shares = await this.prisma.vaultSharedItem.findMany({
      where: { toVaultId },
      orderBy: { createdAt: 'desc' },
      include: { fromVault: { select: { adminId: true } } },
    });
    return shares.map((s) => ({
      id: s.id,
      fromAdminId: s.fromVault.adminId,
      ephemeralPublicKey: s.ephemeralPublicKey,
      payload: JSON.parse(this.crypto.open(s.payload, this.shareContext(toVaultId))),
      createdAt: s.createdAt,
    }));
  }

  /** What I've shared and with whom — metadata only; I can't re-decrypt my own sent shares. */
  async listSentShares(fromVaultId: string) {
    const shares = await this.prisma.vaultSharedItem.findMany({
      where: { fromVaultId },
      orderBy: { createdAt: 'desc' },
      include: { toVault: { select: { adminId: true } } },
    });
    return shares.map((s) => ({
      id: s.id,
      toAdminId: s.toVault.adminId,
      fromItemId: s.fromItemId,
      createdAt: s.createdAt,
    }));
  }

  async revokeShare(fromVaultId: string, id: string) {
    const share = await this.prisma.vaultSharedItem.findUnique({ where: { id } });
    if (!share || share.fromVaultId !== fromVaultId) throw new NotFoundException('Share not found');
    await this.prisma.vaultSharedItem.delete({ where: { id } });
    return { deleted: true };
  }

  // ─── Helpers ───────────────────────────────────────────────────────────

  private async findOwnedItem(vaultId: string, id: string) {
    const item = await this.prisma.vaultItem.findUnique({ where: { id } });
    if (!item || item.vaultId !== vaultId) throw new NotFoundException('Item not found');
    return item;
  }

  private toClient(item: { id: string; vaultId: string; payload: string; createdAt: Date; updatedAt: Date }) {
    return {
      id: item.id,
      payload: JSON.parse(this.crypto.open(item.payload, this.itemContext(item.vaultId))),
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  private assertNotLockedOut(lockedUntil: Date | null) {
    if (lockedUntil && lockedUntil > new Date()) {
      throw new HttpException(
        { message: 'Too many failed attempts. Vault is temporarily locked.', lockedUntil },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  /** Counts a wrong master password atomically and always throws. */
  private async recordFailure(vaultId: string): Promise<never> {
    const { failedAttempts } = await this.prisma.vaultAccount.update({
      where: { id: vaultId },
      data: { failedAttempts: { increment: 1 } },
      select: { failedAttempts: true },
    });
    if (failedAttempts % MAX_ATTEMPTS_BEFORE_LOCKOUT === 0) {
      // 15 min, 30 min, 1 h, ... capped at 24 h.
      const rounds = failedAttempts / MAX_ATTEMPTS_BEFORE_LOCKOUT - 1;
      const lockedUntil = new Date(
        Date.now() + Math.min(BASE_LOCKOUT_MS * 2 ** rounds, MAX_LOCKOUT_MS),
      );
      await this.prisma.vaultAccount.update({ where: { id: vaultId }, data: { lockedUntil } });
      throw new HttpException(
        { message: 'Too many failed attempts. Vault is temporarily locked.', lockedUntil },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    throw new UnauthorizedException({
      message: 'Wrong master password',
      attemptsLeft: MAX_ATTEMPTS_BEFORE_LOCKOUT - (failedAttempts % MAX_ATTEMPTS_BEFORE_LOCKOUT),
    });
  }

  private issueSession(adminId: string, vaultId: string, sessionVersion: number) {
    return this.crypto.signSession({ adminId, vaultId, sessionVersion });
  }

  private dekContext(vaultId: string) {
    return `vault-dek:${vaultId}`;
  }

  private itemContext(vaultId: string) {
    return `vault-item:${vaultId}`;
  }

  private privateKeyContext(vaultId: string) {
    return `vault-privkey:${vaultId}`;
  }

  /** Distinct AAD context from dekContext/privateKeyContext so the escrow
   *  envelope can never be swapped in for the KEK-wrapped one (or vice versa)
   *  even though both ultimately hold the same bytes once unwrapped. */
  private escrowDekContext(vaultId: string) {
    return `vault-escrow-dek:${vaultId}`;
  }

  private escrowPrivateKeyContext(vaultId: string) {
    return `vault-escrow-privkey:${vaultId}`;
  }

  /** Shares are bound to the *recipient's* vault id, not the sender's. */
  private shareContext(toVaultId: string) {
    return `vault-share:${toVaultId}`;
  }

  /** Raw uncompressed P-256 point: 0x04 prefix + 32-byte X + 32-byte Y = 65 bytes. */
  private assertKeypair(input: { publicKey?: unknown; encryptedPrivateKey?: unknown }) {
    const publicKey = this.assertBase64(input.publicKey, 'publicKey', 65);
    const privateKey = this.assertBlob(input.encryptedPrivateKey, 'encryptedPrivateKey');
    return { publicKey, privateKey };
  }
}
