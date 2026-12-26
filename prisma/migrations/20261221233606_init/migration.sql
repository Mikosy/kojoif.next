-- CreateTable
CREATE TABLE `Image` (
    `id` VARCHAR(191) NOT NULL,
    `landlordId` VARCHAR(191) NOT NULL,
    `propertyId` VARCHAR(191) NOT NULL,
    `unitId` VARCHAR(191) NULL,
    `storageKey` VARCHAR(191) NOT NULL,
    `contentType` VARCHAR(191) NOT NULL,
    `sizeBytes` INTEGER NOT NULL,
    `isCover` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Image_storageKey_key`(`storageKey`),
    INDEX `Image_landlordId_propertyId_idx`(`landlordId`, `propertyId`),
    INDEX `Image_unitId_idx`(`unitId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Image` ADD CONSTRAINT `Image_landlordId_propertyId_fkey` FOREIGN KEY (`landlordId`, `propertyId`) REFERENCES `Property`(`landlordId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Image` ADD CONSTRAINT `Image_landlordId_unitId_fkey` FOREIGN KEY (`landlordId`, `unitId`) REFERENCES `Unit`(`landlordId`, `id`) ON DELETE CASCADE ON UPDATE RESTRICT;
