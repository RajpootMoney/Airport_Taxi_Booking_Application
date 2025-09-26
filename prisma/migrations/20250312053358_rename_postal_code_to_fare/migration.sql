/*
  Warnings:

  - You are about to drop the column `postalCode` on the `Booking` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Booking" DROP COLUMN "postalCode",
ADD COLUMN     "Fare" DOUBLE PRECISION NOT NULL DEFAULT 0;
