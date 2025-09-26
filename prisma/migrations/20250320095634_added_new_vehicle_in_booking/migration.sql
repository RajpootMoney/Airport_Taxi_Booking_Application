/*
  Warnings:

  - Added the required column `passengerMobile` to the `Booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `passengerName` to the `Booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `vehicleType` to the `Booking` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "VehicleType" AS ENUM ('SEDAN', 'SUV', 'HATCHBACK', 'MINI', 'LUXURY');

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "noteForDriver" TEXT,
ADD COLUMN     "passengerMobile" TEXT NOT NULL,
ADD COLUMN     "passengerName" TEXT NOT NULL,
ADD COLUMN     "vehicleType" "VehicleType" NOT NULL;
