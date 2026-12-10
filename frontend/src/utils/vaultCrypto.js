import { argon2id } from 'hash-wasm';

// Client side of the AbyDash password locker. The master password never
// leaves the browser: Argon2id stretches it into a master key, HKDF splits
// that into an encryption key (wraps the vault's random data key) and an
// auth key (the only thing the server sees, which it hashes again with
// scrypt). Every item is sealed with AES-256-GCM under the data key.

export const DEFAULT_KDF = { alg: 'argon2id', memoryKiB: 64 * 1024, iterations: 3, parallelism: 1 };

const AAD_DEK = new TextEncoder().encode('abydash-vault/dek/v1');
const AAD_ITEM = new TextEncoder().encode('abydash-vault/item/v1');
const AAD_PRIVATE_KEY = new TextEncoder().encode('abydash-vault/sharing-key/v1');
const AAD_SHARE = new TextEncoder().encode('abydash-vault/share/v1');
const ECDH_PARAMS = { name: 'ECDH', namedCurve: 'P-256' };

const toB64 = (bytes) => {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
};
const fromB64 = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n));

async function deriveKeys(password, kdfSaltB64, kdf) {
  if (kdf?.alg !== 'argon2id') throw new Error('Unsupported key derivation');
  const master = await argon2id({
    password: password.normalize('NFKC'),
    salt: fromB64(kdfSaltB64),
    parallelism: kdf.parallelism,
    iterations: kdf.iterations,
    memorySize: kdf.memoryKiB,
    hashLength: 32,
    outputType: 'binary',
  });
  const hkdfKey = await crypto.subtle.importKey('raw', master, 'HKDF', false, ['deriveKey', 'deriveBits']);
  master.fill(0);
  const hkdf = (info) => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: new TextEncoder().encode(info) });

  const kek = await crypto.subtle.deriveKey(
    hkdf('abydash-vault/kek/v1'), hkdfKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
  const authBits = new Uint8Array(await crypto.subtle.deriveBits(hkdf('abydash-vault/auth/v1'), hkdfKey, 256));
  const authKey = toB64(authBits);
  authBits.fill(0);
  return { kek, authKey };
}

async function seal(key, plaintext, aad) {
  const iv = randomBytes(12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, plaintext));
  return { v: 1, iv: toB64(iv), ct: toB64(ct) };
}

async function open(key, blob, aad) {
  if (blob?.v !== 1) throw new Error('Unsupported ciphertext version');
  return new Uint8Array(
    await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(blob.iv), additionalData: aad }, key, fromB64(blob.ct)),
  );
}

const importDek = (raw) => crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);

// ─── Sharing keypair ─────────────────────────────────────────────────────
// Each admin has one long-term ECDH P-256 keypair. The public key is not
// secret and is handed out to anyone who wants to share with you; the
// private key is wrapped by the same KEK that wraps the DEK, so it's only
// ever usable after the master password has unlocked the vault.

async function generateSharingKeypair() {
  return crypto.subtle.generateKey(ECDH_PARAMS, true, ['deriveKey']);
}

async function exportPublicKey(publicKey) {
  return toB64(new Uint8Array(await crypto.subtle.exportKey('raw', publicKey)));
}

async function exportPrivateKeyRaw(privateKey) {
  return new Uint8Array(await crypto.subtle.exportKey('pkcs8', privateKey));
}

async function importPrivateKeyRaw(raw) {
  return crypto.subtle.importKey('pkcs8', raw, ECDH_PARAMS, true, ['deriveKey']);
}

async function sealPrivateKey(kek, privateKey) {
  const raw = await exportPrivateKeyRaw(privateKey);
  return seal(kek, raw, AAD_PRIVATE_KEY);
}

async function openPrivateKey(kek, encryptedPrivateKey) {
  const raw = await open(kek, encryptedPrivateKey, AAD_PRIVATE_KEY);
  try {
    return await importPrivateKeyRaw(raw);
  } finally {
    raw.fill(0);
  }
}

const importRemotePublicKey = (b64) => crypto.subtle.importKey('raw', fromB64(b64), ECDH_PARAMS, true, []);

/**
 * New vault: random 256-bit data key wrapped by the master-password key, plus
 * a sharing keypair. The raw DEK and private key are also sent to the server
 * once here (base64, over the authenticated HTTPS connection) as a standing
 * escrow copy — this is what lets a forgotten master password be reset later
 * without losing data; see POST /vault/owner-reset/* and the comment on the
 * VaultAccount model for the trade-off this represents.
 */
export async function createVault(password) {
  const kdfSalt = toB64(randomBytes(16));
  const kdfParams = { ...DEFAULT_KDF };
  const { kek, authKey } = await deriveKeys(password, kdfSalt, kdfParams);
  const rawDek = randomBytes(32);
  const encryptedDek = await seal(kek, rawDek, AAD_DEK);
  const rawDekB64 = toB64(rawDek);
  const dek = await importDek(rawDek);
  rawDek.fill(0);

  const { publicKey, privateKey } = await generateSharingKeypair();
  const publicKeyB64 = await exportPublicKey(publicKey);
  const encryptedPrivateKey = await sealPrivateKey(kek, privateKey);
  const rawPrivateKeyB64 = toB64(await exportPrivateKeyRaw(privateKey));

  return {
    setup: {
      kdfSalt, kdfParams, authKey, encryptedDek,
      rawDek: rawDekB64,
      publicKey: publicKeyB64, encryptedPrivateKey,
      rawPrivateKey: rawPrivateKeyB64,
    },
    dek,
    encryptedDek,
    privateKey,
    publicKey: publicKeyB64,
  };
}

/** For a vault created before escrow existed: send a standing escrow copy of
 *  the already-unlocked DEK/private key while the admin still knows the
 *  current password, enabling owner-reset from then on. */
export async function prepareEnableRecovery(dek, privateKey) {
  const rawDek = new Uint8Array(await crypto.subtle.exportKey('raw', dek));
  const rawDekB64 = toB64(rawDek);
  rawDek.fill(0);
  const rawPrivateKey = privateKey ? toB64(await exportPrivateKeyRaw(privateKey)) : undefined;
  return { rawDek: rawDekB64, ...(rawPrivateKey && { rawPrivateKey }) };
}

/**
 * Owner-authenticated reset: given the raw DEK/private key the server handed
 * back (POST /vault/owner-reset/start — only possible because recovery was
 * enabled earlier), derive a brand new KEK from the new master password and
 * re-wrap everything under it, ready to send to /vault/owner-reset/complete.
 */
export async function prepareOwnerReset(newPassword, rawDekB64, rawPrivateKeyB64) {
  const rawDek = fromB64(rawDekB64);
  const newKdfSalt = toB64(randomBytes(16));
  const newKdfParams = { ...DEFAULT_KDF };
  const next = await deriveKeys(newPassword, newKdfSalt, newKdfParams);
  const newEncryptedDek = await seal(next.kek, rawDek, AAD_DEK);
  const dek = await importDek(rawDek);
  rawDek.fill(0);

  let privateKey = null;
  let newEncryptedPrivateKey;
  if (rawPrivateKeyB64) {
    const rawPrivateKey = fromB64(rawPrivateKeyB64);
    privateKey = await importPrivateKeyRaw(rawPrivateKey);
    newEncryptedPrivateKey = await sealPrivateKey(next.kek, privateKey);
    rawPrivateKey.fill(0);
  }

  return {
    body: {
      newKdfSalt, newKdfParams, newAuthKey: next.authKey, newEncryptedDek,
      ...(newEncryptedPrivateKey && { newEncryptedPrivateKey }),
    },
    dek,
    privateKey,
    status: { kdfSalt: newKdfSalt, kdfParams: newKdfParams },
  };
}

/** Step 1 of unlocking: derive the auth key to prove the password to the server. */
export const deriveUnlockKeys = (password, status) => deriveKeys(password, status.kdfSalt, status.kdfParams);

/** Step 2 of unlocking: unwrap the data key the server returned. */
export async function openDek(kek, encryptedDek) {
  const raw = await open(kek, encryptedDek, AAD_DEK);
  try {
    return await importDek(raw);
  } finally {
    raw.fill(0);
  }
}

/** Step 3 (if sharing is enabled): unwrap the sharing private key the server returned. */
export async function openSharingKey(kek, encryptedPrivateKey) {
  if (!encryptedPrivateKey) return null;
  return openPrivateKey(kek, encryptedPrivateKey);
}

/** For a vault that predates sharing: generate and wrap a keypair with the already-unlocked KEK. */
export async function createSharingKeypair(kek) {
  const { publicKey, privateKey } = await generateSharingKeypair();
  const publicKeyB64 = await exportPublicKey(publicKey);
  const encryptedPrivateKey = await sealPrivateKey(kek, privateKey);
  return { body: { publicKey: publicKeyB64, encryptedPrivateKey }, privateKey, publicKey: publicKeyB64 };
}

/** Re-wraps the data key (and sharing private key, if any) under a new master password. */
export async function rewrapForNewPassword(currentPassword, newPassword, status, encryptedDek, privateKey) {
  const current = await deriveKeys(currentPassword, status.kdfSalt, status.kdfParams);
  const raw = await open(current.kek, encryptedDek, AAD_DEK).catch(() => {
    throw new Error('Current master password is wrong');
  });
  try {
    const newKdfSalt = toB64(randomBytes(16));
    const newKdfParams = { ...DEFAULT_KDF };
    const next = await deriveKeys(newPassword, newKdfSalt, newKdfParams);
    const newEncryptedDek = await seal(next.kek, raw, AAD_DEK);
    const newEncryptedPrivateKey = privateKey ? await sealPrivateKey(next.kek, privateKey) : undefined;
    return {
      body: {
        currentAuthKey: current.authKey,
        newKdfSalt,
        newKdfParams,
        newAuthKey: next.authKey,
        newEncryptedDek,
        ...(newEncryptedPrivateKey && { newEncryptedPrivateKey }),
      },
      encryptedDek: newEncryptedDek,
      status: { ...status, kdfSalt: newKdfSalt, kdfParams: newKdfParams },
    };
  } finally {
    raw.fill(0);
  }
}

export async function encryptItem(dek, data) {
  return seal(dek, new TextEncoder().encode(JSON.stringify(data)), AAD_ITEM);
}

export async function decryptItem(dek, blob) {
  return JSON.parse(new TextDecoder().decode(await open(dek, blob, AAD_ITEM)));
}

// ─── Sharing an item ─────────────────────────────────────────────────────
// Anonymous-sender ECDH: a fresh, single-use keypair is generated for this
// one share, combined with the recipient's long-term public key to derive an
// AES-256-GCM key. Only someone holding the recipient's private key can ever
// redo that derivation, so only they can decrypt it — not the server, not
// anyone else, not even the sender afterwards (the ephemeral key is discarded).

export async function encryptForRecipient(recipientPublicKeyB64, data) {
  const recipientPublicKey = await importRemotePublicKey(recipientPublicKeyB64);
  const ephemeral = await crypto.subtle.generateKey(ECDH_PARAMS, true, ['deriveKey']);
  const shareKey = await crypto.subtle.deriveKey(
    { name: 'ECDH', public: recipientPublicKey }, ephemeral.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt'],
  );
  const ephemeralPublicKey = await exportPublicKey(ephemeral.publicKey);
  const payload = await seal(shareKey, new TextEncoder().encode(JSON.stringify(data)), AAD_SHARE);
  return { ephemeralPublicKey, payload };
}

export async function decryptFromSender(privateKey, ephemeralPublicKeyB64, payload) {
  const ephemeralPublicKey = await importRemotePublicKey(ephemeralPublicKeyB64);
  const shareKey = await crypto.subtle.deriveKey(
    { name: 'ECDH', public: ephemeralPublicKey }, privateKey, { name: 'AES-GCM', length: 256 }, false, ['decrypt'],
  );
  return JSON.parse(new TextDecoder().decode(await open(shareKey, payload, AAD_SHARE)));
}

// ─── Password tools ─────────────────────────────────────────────────────

const CHARSETS = {
  lower: 'abcdefghijkmnopqrstuvwxyz',
  upper: 'ABCDEFGHJKLMNPQRSTUVWXYZ',
  digits: '23456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.?/~',
};

/** Unbiased random integer in [0, max) via rejection sampling. */
function randomInt(max) {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf); while (buf[0] >= limit);
  return buf[0] % max;
}

export function generatePassword({ length = 24, lower = true, upper = true, digits = true, symbols = true } = {}) {
  const sets = Object.entries({ lower, upper, digits, symbols }).filter(([, on]) => on).map(([k]) => CHARSETS[k]);
  if (!sets.length) sets.push(CHARSETS.lower);
  const all = sets.join('');
  // One from every chosen class, the rest from the union, then shuffle.
  const chars = sets.map((set) => set[randomInt(set.length)]);
  while (chars.length < length) chars.push(all[randomInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

// Predictable chunks an attacker's wordlist tries first; each match only
// counts as a single character of entropy.
const COMMON_PATTERNS = /password|passw0rd|qwerty|azerty|letmein|welcome|admin|abytech|abydash|iloveyou|monkey|dragon|master|secret|(?:0123|1234|2345|3456|4567|5678|6789|7890)\d*|(?:abcd|bcde|cdef)[a-z]*|(.)\1{2,}/gi;

/** Rough entropy estimate → { score 0-4, label }. */
export function passwordStrength(pw = '') {
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/\d/.test(pw)) pool += 10;
  if (/[^A-Za-z0-9]/.test(pw)) pool += 33;
  const effective = pw.replace(COMMON_PATTERNS, '\u0000');
  const unique = new Set(effective).size;
  const bits = pool ? Math.min(effective.length, unique * 2) * Math.log2(pool) : 0;
  const score = bits < 40 ? 0 : bits < 60 ? 1 : bits < 80 ? 2 : bits < 100 ? 3 : 4;
  return { score, bits: Math.round(bits), label: ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'][score] };
}

export const MIN_MASTER_LENGTH = 12;
