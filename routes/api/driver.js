// import { Router } from 'express';
// import passport from 'passport';
// import { PrismaClient } from '@prisma/client';

// const router = Router();
// const prisma = new PrismaClient();

// // ✅ Assign Job API
// router.post(
//   '/assign-job',
//   passport.authenticate('jwt', { session: false }),
//   async (req, res) => {
//     const { bookingId, driverId } = req.body;

//     try {
//       // ✅ Find Booking
//       const booking = await prisma.booking.findUnique({
//         where: { id: bookingId },
//       });
//       if (!booking) return res.status(404).json({ error: 'Booking not found' });

//       // ✅ Find Driver
//       const driver = await prisma.user.findUnique({
//         where: { id: driverId, role: 'DRIVER' },
//       });
//       if (!driver)
//         return res
//           .status(404)
//           .json({ error: 'Driver not found or not a valid driver' });

//       // ✅ Update Booking with Assigned Driver
//       await prisma.booking.update({
//         where: { id: bookingId },
//         data: {
//           assignedDriverId: driver.id,
//           status: 'ACCEPTED', // ✅ Updating status
//         },
//       });

//       // ✅ Create Notifications
//       await prisma.notification.createMany({
//         data: [
//           {
//             userId: driver.id,
//             message: `You have been assigned a new booking (ID: ${bookingId}).`,
//             type: 'JOB_ASSIGNED',
//           },
//           {
//             userId: booking.customerId,
//             message: `Your booking has been assigned to a driver (ID: ${driverId}).`,
//             type: 'JOB_ASSIGNED',
//           },
//         ],
//       });

//       res.json({ success: true, message: 'Driver assigned successfully' });
//     } catch (err) {
//       console.error('Error in /assign-job:', err);
//       res.status(500).json({ error: 'Server error' });
//     }
//   }
// );

// // ✅ Get Driver List API
// router.get(
//   '/get-driver-list',
//   passport.authenticate('jwt', { session: false }),
//   async (req, res) => {
//     try {
//       // ✅ Check if User is Admin
//       if (req.user.role !== 'ADMIN') {
//         return res
//           .status(403)
//           .json({ message: 'Forbidden: Admin access required' });
//       }

//       // ✅ Fetch All Drivers
//       const drivers = await prisma.user.findMany({
//         where: { role: 'DRIVER' },
//         select: { id: true, name: true, email: true, mobileNumber: true },
//       });

//       res.json({ success: true, drivers });
//     } catch (error) {
//       console.error('Error fetching drivers:', error);
//       res.status(500).json({ message: 'Server Error' });
//     }
//   }
// );

// export default router;

import { Router } from 'express';
import passport from 'passport';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

export default (io) => {
  // ✅ Assign Job API
  router.post(
    '/assign-job',
    passport.authenticate('jwt', { session: false }),
    async (req, res) => {
      const { bookingId, driverId } = req.body;

      try {
        // ✅ Transaction for Consistency
        const result = await prisma.$transaction(async (tx) => {
          // ✅ Find Booking
          const booking = await tx.booking.findUnique({
            where: { id: bookingId },
          });
          if (!booking) throw new Error('BookingNotFound');

          // ✅ Find Driver
          const driver = await tx.user.findFirst({
            where: { id: driverId, role: 'DRIVER' },
          });
          if (!driver) throw new Error('DriverNotFound');

          // ✅ Update Booking with Assigned Driver
          await tx.booking.update({
            where: { id: bookingId },
            data: { assignedDriverId: driver.id, status: 'ACCEPTED' },
          });
          const createdAt = new Date();

          // ✅ Create Notifications
          const notifications = await tx.notification.createMany({
            data: [
              {
                userId: driver.id,
                message: `You have been assigned a new booking from ${booking.pickupLocation.name} to ${booking.dropoffLocation.name}.`,
                createdAt: createdAt,
                type: 'JOB_ASSIGNED',
              },
              {
                userId: booking.customerId,
                message: `Your booking has been assigned to a driver: ${driver.name}.`,
                createdAt: createdAt,
                type: 'JOB_ASSIGNED',
              },
            ],
          });

          // ✅ Emit Real-time Notification via Socket.IO
          io.to(driver.id).emit('notification', {
            message: `You have been assigned a new booking from ${booking.pickupLocation.name} to ${booking.dropoffLocation.name}.`,
            createdAt: createdAt,
            type: 'JOB_ASSIGNED',
          });

          io.to(booking.customerId).emit('notification', {
            message: `Your booking has been assigned to a driver: ${driver.name}.`,
            createdAt: createdAt,
            type: 'JOB_ASSIGNED',
          });

          return { success: true, message: 'Driver assigned successfully' };
        });

        res.json(result);
      } catch (err) {
        console.error('Error in /assign-job:', err);

        if (err.message === 'BookingNotFound') {
          return res.status(404).json({ error: 'Booking not found' });
        }
        if (err.message === 'DriverNotFound') {
          return res
            .status(404)
            .json({ error: 'Driver not found or not a valid driver' });
        }

        res.status(500).json({ error: 'Server error' });
      }
    }
  );

  // ✅ Get Driver List API
  router.get(
    '/get-driver-list',
    passport.authenticate('jwt', { session: false }),
    async (req, res) => {
      try {
        // ✅ Check if User is Admin
        if (req.user.role !== 'ADMIN') {
          return res
            .status(403)
            .json({ message: 'Forbidden: Admin access required' });
        }

        // ✅ Fetch All Drivers
        const drivers = await prisma.user.findMany({
          where: { role: 'DRIVER' },
          select: { id: true, name: true, email: true, mobileNumber: true },
        });

        res.json({ success: true, drivers });
      } catch (error) {
        console.error('Error fetching drivers:', error);
        res.status(500).json({ message: 'Server Error' });
      }
    }
  );

  return router;
};
