import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import passport from 'passport';

const router = Router();
const prisma = new PrismaClient();

/**
 * @route   POST /api/chat/send
 * @desc    Send a message
 * @access  Private
 */
// router.post(
//   '/send',
//   passport.authenticate('jwt', { session: false }),
//   async (req, res) => {
//     try {
//       const { bookingId, content } = req.body;
//       const senderId = req.user.id;

//       if (!bookingId || !content) {
//         return res
//           .status(400)
//           .json({ error: 'Booking ID and content are required' });
//       }

//       // Booking details fetch karo
//       const booking = await prisma.booking.findUnique({
//         where: { id: bookingId },
//         select: { customerId: true, assignedDriverId: true },
//       });

//       if (!booking) {
//         return res.status(404).json({ error: 'Booking not found' });
//       }

//       // Receiver ID determine karo
//       let receiverId;
//       if (senderId === booking.customerId) {
//         receiverId = booking.assignedDriverId;
//       } else if (senderId === booking.assignedDriverId) {
//         receiverId = booking.customerId;
//       } else {
//         return res
//           .status(403)
//           .json({ error: 'You are not part of this booking' });
//       }

//       // Agar booking me driver assigned nahi hai
//       if (!receiverId) {
//         return res
//           .status(400)
//           .json({ error: 'Driver is not assigned to this booking yet' });
//       }

//       // Message save karo
//       const message = await prisma.message.create({
//         data: { senderId, receiverId, bookingId, content },
//       });

//       res.status(201).json(message);
//     } catch (err) {
//       console.error(err);
//       res.status(500).json({ error: 'Server error' });
//     }
//   }
// );

/**
 * @route   GET /api/chat/user-inbox
 * @desc    Get user inbox (all unique users user has chatted with)
 * @access  Private
 */
router.get(
  '/user-inbox',
  passport.authenticate('jwt', { session: false }),
  async (req, res) => {
    try {
      const userId = req.user.id;

      const inbox = await prisma.message.findMany({
        where: {
          OR: [{ senderId: userId }, { receiverId: userId }],
        },
        distinct: ['senderId', 'receiverId'],
        select: {
          bookingId: true,
          sender: { select: { id: true, name: true, avatar: true } },
          receiver: { select: { id: true, name: true, avatar: true } },
        },
      });

      const uniqueUsers = new Map();
      inbox.forEach(({ sender, receiver, bookingId }) => {
        if (sender.id !== userId)
          uniqueUsers.set(sender.id, { ...sender, bookingId });
        if (receiver.id !== userId)
          uniqueUsers.set(receiver.id, { ...receiver, bookingId });
      });

      res.json(Array.from(uniqueUsers.values()));
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

/**
 * @route   GET /api/chat/messages/:userId
 * @desc    Get chat messages between logged-in user & specific user
 * @access  Private
 */
router.get(
  '/messages/:bookingId',
  passport.authenticate('jwt', { session: false }),
  async (req, res) => {
    try {
      const { bookingId } = req.params;
      const userId = req.user.id; // ✅ Logged-in user ID

      // ✅ Check if user is involved in this booking
      const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
        select: {
          customerId: true,
          assignedDriverId: true,
        },
      });

      if (!booking) {
        return res.status(404).json({ error: 'Booking not found' });
      }

      // ✅ Ensure user is either the customer or the assigned driver
      if (
        userId !== booking.customerId &&
        userId !== booking.assignedDriverId
      ) {
        return res.status(403).json({ error: 'Unauthorized access' });
      }

      // ✅ Fetch Messages only if user is authorized
      const messages = await prisma.message.findMany({
        where: { bookingId },
        orderBy: { createdAt: 'asc' },
      });

      res.json(messages);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

/**
 * @route   PUT /api/chat/mark-as-read/:userId
 * @desc    Mark messages as read
 * @access  Private
 */
router.put(
  '/mark-as-read/:userId',
  passport.authenticate('jwt', { session: false }),
  async (req, res) => {
    try {
      const loggedInUserId = req.user.id;
      const chatUserId = req.params.userId;

      await prisma.message.updateMany({
        where: {
          senderId: chatUserId,
          receiverId: loggedInUserId,
          status: 'SENT',
        },
        data: { status: 'READ' },
      });

      res.json({ message: 'Messages marked as read' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

export default router;
