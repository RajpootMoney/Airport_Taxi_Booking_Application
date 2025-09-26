/*
  Warnings:

  - You are about to drop the column `Fare` on the `Booking` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Booking" DROP COLUMN "Fare",
ADD COLUMN     "fare" DOUBLE PRECISION NOT NULL DEFAULT 0;
