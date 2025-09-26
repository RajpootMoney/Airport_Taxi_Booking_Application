import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import passport from 'passport';

const router = Router();
const prisma = new PrismaClient();

export default (io) => {
  router.post(
    '/send',
    passport.authenticate('jwt', { session: false }),
    async (req, res) => {
      try {
        const { bookingId, content } = req.body;
        const senderId = req.user.id;

        if (!bookingId || !content.trim()) {
          return res
            .status(400)
            .json({ error: 'Booking ID and content are required' });
        }

        // ✅ Fetch booking details
        const booking = await prisma.booking.findUnique({
          where: { id: bookingId },
          select: { customerId: true, assignedDriverId: true },
        });

        if (!booking) {
          return res.status(404).json({ error: 'Booking not found' });
        }

        // ✅ Determine Receiver ID
        let receiverId =
          senderId === booking.customerId
            ? booking.assignedDriverId
            : senderId === booking.assignedDriverId
            ? booking.customerId
            : null;

        if (!receiverId) {
          return res
            .status(403)
            .json({ error: 'You are not part of this booking' });
        }

        // ✅ Check if driver is assigned
        if (!booking.assignedDriverId) {
          return res
            .status(400)
            .json({ error: 'Driver is not assigned to this booking yet' });
        }

        // ✅ Save message in DB
        const message = await prisma.message.create({
          data: { senderId, receiverId, bookingId, content: content.trim() },
        });

        io.to(`chat_${bookingId}`).emit('new-message', message);

        res.status(201).json(message);
      } catch (err) {
        console.error('Error sending message:', err);
        res.status(500).json({ error: 'Internal server error' });
      }
    }
  );

  return router;
};
