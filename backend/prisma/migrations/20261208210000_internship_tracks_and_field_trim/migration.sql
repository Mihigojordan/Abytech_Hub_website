-- AlterTable: trim unused internship-application fields, add address,
-- and switch internshipType from a fixed enum to a free string that
-- references InternshipTrack.value (admin-managed, so new tracks don't
-- need a migration).
ALTER TABLE `InternshipApplication`
    DROP COLUMN `country`,
    DROP COLUMN `city`,
    DROP COLUMN `linkedinUrl`,
    DROP COLUMN `githubUrl`,
    DROP COLUMN `preferredEnd`,
    ADD COLUMN `address` VARCHAR(191) NULL,
    MODIFY `internshipType` VARCHAR(191) NOT NULL;

-- CreateTable
CREATE TABLE `InternshipTrack` (
    `id` VARCHAR(191) NOT NULL,
    `label` VARCHAR(191) NOT NULL,
    `value` VARCHAR(191) NOT NULL,
    `order` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `InternshipTrack_value_key`(`value`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Seed default tracks (idempotent)
INSERT IGNORE INTO `InternshipTrack` (`id`, `label`, `value`, `order`, `isActive`, `createdAt`, `updatedAt`) VALUES
    ('trk_software_development', 'Software Development', 'SOFTWARE_DEVELOPMENT', 0, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
    ('trk_ui_ux',                'UI/UX Design',          'UI_UX',                1, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
    ('trk_data',                 'Data & Analytics',      'DATA',                 2, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
    ('trk_marketing',            'Digital Marketing',     'MARKETING',            3, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
    ('trk_it_support',           'IT Support',            'IT_SUPPORT',           4, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
    ('trk_cisco_training',       'Cisco Training',        'CISCO_TRAINING',       5, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3));
