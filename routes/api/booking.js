import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import passport from 'passport';
import validateBookingInput from '../../validations/booking.js';
import dotenv from 'dotenv';

dotenv.config();

const router = Router();
const azureSubscriptionKey = process.env.AZURE_SUBSCRIPTION_KEY;
const azureApiUrl = process.env.AZURE_API_URL;

const prisma = new PrismaClient();

// @route      GET api/booking/get-driver-list
// @desc       Return List of all drivers
// @access     Private(Admin)
router.get(
  '/get-driver-list',
  passport.authenticate('jwt', { session: false }),
  async (req, res) => {
    try {
      // ✅ Check if user is an admin
      if (req.user.role !== 'ADMIN') {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      // ✅ Fetch all users with role "DRIVER"
      const drivers = await prisma.user.findMany({
        where: { role: 'DRIVER' },
        select: {
          id: true,
          name: true,
          email: true,
          mobileNumber: true,
        },
      });

      res.json(drivers);
    } catch (error) {
      console.error('Error fetching drivers:', error);
      res.status(500).json({ message: 'Server Error' });
    }
  }
);

// ✅ Get Driver List API
router.get(
  '/open-jobs',
  passport.authenticate('jwt', { session: false }),
  async (req, res) => {
    try {
      if (req.user.role !== 'DRIVER') {
        return res
          .status(403)
          .json({ message: 'Forbidden: Driver access required' });
      }
      const driverId = req.user.id;
      const openJobs = await prisma.booking.findMany({
        where: { assignedDriverId: driverId },
      });

      res.json(openJobs);
    } catch (error) {
      console.error('Error fetching drivers:', error);
      res.status(500).json({ message: 'Server Error' });
    }
  }
);

// ✅ Create a new booking
router.post(
  '/',
  passport.authenticate('jwt', { session: false }),
  async (req, res) => {
    const { errors, isValid } = validateBookingInput(req.body);

    if (!isValid) {
      return res.status(400).json(errors);
    }

    try {
      const customerId = req.user.id;

      if (customerId === null || customerId === undefined) {
        return res.status(401).json({ message: 'Unautorized user' });
      }
      const {
        pickupLocation,
        dropoffLocation,
        pickupTime,
        passengerName,
        passengerMobile,
        vehicleType,
        noteForDriver,
      } = req.body;

      const { fare, distanceInKm } = await calculateFare(
        pickupLocation,
        dropoffLocation
      );

      const newBooking = await prisma.booking.create({
        data: {
          customerId,
          pickupLocation,
          dropoffLocation,
          passengerName,
          passengerMobile,
          vehicleType,
          noteForDriver,
          fare: parseFloat(fare),
          pickupTime: new Date(pickupTime),
        },
      });

      res.json(newBooking);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  }
);

// ✅ Update an existing booking
router.put(
  '/:bookingId',
  passport.authenticate('jwt', { session: false }),
  async (req, res) => {
    const { errors, isValid } = validateBookingInput(req.body);

    if (!isValid) {
      return res.status(400).json(errors);
    }

    try {
      const customerId = req.user.id;
      const { bookingId } = req.params;
      const {
        pickupLocation,
        dropoffLocation,
        pickupTime,
        passengerName,
        passengerMobile,
        vehicleType,
        noteForDriver,
      } = req.body;

      const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
      });

      if (!booking) {
        return res.status(404).json({ error: 'Booking not found' });
      }

      if (booking.customerId !== customerId) {
        return res
          .status(403)
          .json({ error: 'Unauthorized to edit this booking' });
      }

      // ✅ Check if current time is within 1 hour of pickupTime
      const oneHourBeforePickup = new Date(
        booking.pickupTime.getTime() - 60 * 60 * 1000
      );
      const now = new Date();

      if (now >= oneHourBeforePickup) {
        return res.status(400).json({
          error: 'Booking cannot be updated within 1 hour of pickup time',
        });
      }

      // ✅ Calculate new fare and distance if needed
      const { fare, distanceInKm } = await calculateFare(
        pickupLocation,
        dropoffLocation
      );

      // ✅ Update booking
      const updatedBooking = await prisma.booking.update({
        where: { id: bookingId },
        data: {
          pickupLocation,
          dropoffLocation,
          passengerName,
          passengerMobile,
          vehicleType,
          noteForDriver,
          pickupTime: new Date(pickupTime),
          fare: parseFloat(fare),
        },
      });

      res.json(updatedBooking);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// ✅ Cancel a Booking
router.post(
  '/cancel/:id',
  passport.authenticate('jwt', { session: false }),
  async (req, res) => {
    try {
      const bookingId = req.params.id;
      const customerId = req.user.id;

      const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
      });

      if (!booking) {
        return res.status(404).json({ error: 'Booking not found' });
      }

      if (booking.customerId !== customerId) {
        return res
          .status(403)
          .json({ error: 'Unauthorized to cancel this booking' });
      }

      if (
        booking.status === 'COMPLETED' ||
        booking.status === 'CANCELLED' ||
        booking.status === 'ACCEPTED'
      ) {
        return res.status(400).json({ error: 'Booking cannot be cancelled' });
      }

      // ✅ Check if within the allowed cancellation time (at least 1 hour before pickup)
      const currentTime = new Date();
      const pickupTime = new Date(booking.pickupTime);
      const oneHourBeforePickup = new Date(
        pickupTime.getTime() - 60 * 60 * 1000
      );

      if (currentTime > oneHourBeforePickup) {
        return res.status(400).json({
          error:
            'Booking can only be cancelled at least 1 hour before pickup time',
        });
      }

      // ✅ Update booking status to CANCELLED
      const cancelledBooking = await prisma.booking.update({
        where: { id: bookingId },
        data: { status: 'CANCELLED' },
      });

      return res
        .status(200)
        .json({ message: 'Booking cancelled successfully', cancelledBooking });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// ✅ Get all bookings (Admin only)
router.get(
  '/',
  passport.authenticate('jwt', { session: false }),
  async (req, res) => {
    try {
      if (req.user.role !== 'ADMIN') {
        res.status(401).json({ error: 'Unauthorize' });
      }
      const bookings = await prisma.booking.findMany({
        include: { customer: true, assignedDriver: true },
        orderBy: {
          createdAt: 'desc',
        },
      });
      res.json(bookings);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// ✅ Get bookings of logged-in customer
router.get(
  '/my-bookings',
  passport.authenticate('jwt', { session: false }),
  async (req, res) => {
    try {
      const customerId = req.user.id;

      const bookings = await prisma.booking.findMany({
        where: { customerId },
        orderBy: {
          createdAt: 'desc', // 🔥 Newest bookings first
        },
        include: {
          assignedDriver: {
            select: {
              id: true,
              name: true, // ✅ Driver ka naam include
            },
          },
        },
      });

      res.json(bookings);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// ✅ Update booking status (Driver/Admin)
router.put(
  '/:id/status',
  passport.authenticate('jwt', { session: false }),
  async (req, res) => {
    try {
      const { status } = req.body;
      const { id } = req.params;

      const updatedBooking = await prisma.booking.update({
        where: { id },
        data: { status },
      });

      res.json(updatedBooking);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// ✅ Assign a driver to a booking
router.put(
  '/:id/assign-driver',
  passport.authenticate('jwt', { session: false }),
  async (req, res) => {
    try {
      const { assignedDriverId } = req.body;
      const { id } = req.params;

      const updatedBooking = await prisma.booking.update({
        where: { id },
        data: { assignedDriverId },
      });

      res.json(updatedBooking);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

//TODO: Move this method to separate file.
// Fare Calculation Function
const calculateFare = async (pickupCoords, dropCoords) => {
  if (!azureSubscriptionKey || !azureApiUrl) {
    throw new Error(
      'Azure API Key or URL is missing in environment variables!'
    );
  }

  try {
    const url = `${azureApiUrl}?subscription-key=${azureSubscriptionKey}&api-version=1.0&query=${pickupCoords.lat},${pickupCoords.lng}:${dropCoords.lat},${dropCoords.lng}`;

    const response = await fetch(url, { method: 'GET' });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    const distanceMeters = data?.routes[0]?.summary?.lengthInMeters;
    if (!distanceMeters) {
      throw new Error('Distance could not be calculated.');
    }

    const distanceInKm = (distanceMeters / 1000).toFixed(2);
    const fare = (distanceInKm * 1.6).toFixed(2);

    return { fare, distanceInKm };
  } catch (error) {
    console.error('Error calculating fare:', error.message);
    throw new Error('Fare calculation failed.');
  }
};

export default router;
