-- CreateTable
CREATE TABLE `SalesInternEvaluation` (
    `id` VARCHAR(191) NOT NULL,
    `internName` VARCHAR(191) NOT NULL,
    `supervisorName` VARCHAR(191) NULL,
    `periodStart` DATETIME(3) NOT NULL,
    `periodEnd` DATETIME(3) NOT NULL,
    `targetQualifiedLeads` INTEGER NOT NULL DEFAULT 20,
    `targetSignedContracts` INTEGER NOT NULL DEFAULT 2,
    `targetBusinessContacts` INTEGER NOT NULL DEFAULT 50,
    `targetProductDemos` INTEGER NOT NULL DEFAULT 10,
    `productKnowledgeScore` INTEGER NULL,
    `leadGenScore` INTEGER NULL,
    `salesConversionScore` INTEGER NULL,
    `evaluationDate` DATETIME(3) NULL,
    `evaluationComments` TEXT NULL,
    `supervisorRecommendation` TEXT NULL,
    `createdByAdminId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `SalesInternEvaluation_createdByAdminId_idx`(`createdByAdminId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DailyActivityLog` (
    `id` VARCHAR(191) NOT NULL,
    `evaluationId` VARCHAR(191) NOT NULL,
    `date` DATETIME(3) NOT NULL,
    `businessesContacted` INTEGER NOT NULL DEFAULT 0,
    `qualifiedLeads` INTEGER NOT NULL DEFAULT 0,
    `productDemos` INTEGER NOT NULL DEFAULT 0,
    `followUps` INTEGER NOT NULL DEFAULT 0,
    `contractsSigned` INTEGER NOT NULL DEFAULT 0,
    `salesValue` DOUBLE NOT NULL DEFAULT 0,
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `DailyActivityLog_evaluationId_idx`(`evaluationId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SalesLead` (
    `id` VARCHAR(191) NOT NULL,
    `evaluationId` VARCHAR(191) NOT NULL,
    `businessName` VARCHAR(191) NOT NULL,
    `contactPerson` VARCHAR(191) NULL,
    `contactInfo` VARCHAR(191) NULL,
    `businessType` VARCHAR(191) NULL,
    `opportunity` TEXT NULL,
    `isDecisionMaker` BOOLEAN NULL,
    `nextAction` TEXT NULL,
    `nextActionDate` DATETIME(3) NULL,
    `status` ENUM('NEW', 'CONTACTED', 'QUALIFIED', 'NOT_INTERESTED', 'CONVERTED') NOT NULL DEFAULT 'NEW',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `SalesLead_evaluationId_idx`(`evaluationId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SalesPipelineEntry` (
    `id` VARCHAR(191) NOT NULL,
    `evaluationId` VARCHAR(191) NOT NULL,
    `businessName` VARCHAR(191) NOT NULL,
    `contactPerson` VARCHAR(191) NULL,
    `contactInfo` VARCHAR(191) NULL,
    `productPackage` VARCHAR(191) NULL,
    `potentialValue` DOUBLE NOT NULL DEFAULT 0,
    `stage` ENUM('PROSPECTING', 'CONTACTED', 'NEGOTIATION', 'SIGNED', 'LOST') NOT NULL DEFAULT 'PROSPECTING',
    `expectedCloseDate` DATETIME(3) NULL,
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `SalesPipelineEntry_evaluationId_idx`(`evaluationId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `SalesInternEvaluation` ADD CONSTRAINT `SalesInternEvaluation_createdByAdminId_fkey` FOREIGN KEY (`createdByAdminId`) REFERENCES `Admin`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DailyActivityLog` ADD CONSTRAINT `DailyActivityLog_evaluationId_fkey` FOREIGN KEY (`evaluationId`) REFERENCES `SalesInternEvaluation`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SalesLead` ADD CONSTRAINT `SalesLead_evaluationId_fkey` FOREIGN KEY (`evaluationId`) REFERENCES `SalesInternEvaluation`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SalesPipelineEntry` ADD CONSTRAINT `SalesPipelineEntry_evaluationId_fkey` FOREIGN KEY (`evaluationId`) REFERENCES `SalesInternEvaluation`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
