import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import passport from 'passport';

const router = Router();
const prisma = new PrismaClient();

// @route      GET api/booking/get-driver-list
// @desc       Return List of all drivers
// @access     Private(Admin)
router.get(
  '/get-user-notification',
  passport.authenticate('jwt', { session: false }),
  async (req, res) => {
    try {
      // ✅ Fetch all users with role "DRIVER"
      const drivers = await prisma.notification.findMany({
        where: { userId: req.user.id },
        select: {
          id: true,
          createdAt: true,
          message: true,
          type: true,
          userId: true,
        },
        orderBy: {
          createdAt: 'desc', // 🔥 Sort by newest first
        },
      });

      res.json(drivers);
    } catch (error) {
      console.error('Error fetching drivers:', error);
      res.status(500).json({ message: 'Server Error' });
    }
  }
);

export default router;
