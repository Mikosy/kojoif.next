/*
  Warnings:

  - A unique constraint covering the columns `[landlordId,id]` on the table `RepairRequest` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `repairrequest` ADD COLUMN `landlordNote` TEXT NULL,
    ADD COLUMN `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

-- CreateTable
CREATE TABLE `RepairPhoto` (
    `id` VARCHAR(191) NOT NULL,
    `landlordId` VARCHAR(191) NOT NULL,
    `repairId` VARCHAR(191) NOT NULL,
    `storageKey` VARCHAR(191) NOT NULL,
    `sizeBytes` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `RepairPhoto_storageKey_key`(`storageKey`),
    INDEX `RepairPhoto_landlordId_repairId_idx`(`landlordId`, `repairId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `RepairRequest_landlordId_id_key` ON `RepairRequest`(`landlordId`, `id`);

-- AddForeignKey
ALTER TABLE `RepairPhoto` ADD CONSTRAINT `RepairPhoto_landlordId_repairId_fkey` FOREIGN KEY (`landlordId`, `repairId`) REFERENCES `RepairRequest`(`landlordId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;
