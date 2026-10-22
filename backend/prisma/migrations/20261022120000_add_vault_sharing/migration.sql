-- AlterTable
ALTER TABLE `VaultAccount` ADD COLUMN `encryptedPrivateKey` TEXT NULL,
    ADD COLUMN `publicKey` TEXT NULL;

-- CreateTable
CREATE TABLE `VaultSharedItem` (
    `id` VARCHAR(191) NOT NULL,
    `fromVaultId` VARCHAR(191) NOT NULL,
    `toVaultId` VARCHAR(191) NOT NULL,
    `fromItemId` VARCHAR(191) NULL,
    `ephemeralPublicKey` TEXT NOT NULL,
    `payload` LONGTEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `VaultSharedItem_toVaultId_idx`(`toVaultId`),
    INDEX `VaultSharedItem_fromVaultId_fromItemId_idx`(`fromVaultId`, `fromItemId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `VaultSharedItem` ADD CONSTRAINT `VaultSharedItem_fromVaultId_fkey` FOREIGN KEY (`fromVaultId`) REFERENCES `VaultAccount`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VaultSharedItem` ADD CONSTRAINT `VaultSharedItem_toVaultId_fkey` FOREIGN KEY (`toVaultId`) REFERENCES `VaultAccount`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
