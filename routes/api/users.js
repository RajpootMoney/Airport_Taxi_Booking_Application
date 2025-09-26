import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import gravatar from 'gravatar';
import validateRegisterInput from '../../validations/register.js';
import keys from '../../config/keys.js';
import jwt from 'jsonwebtoken';
import passport from 'passport';
import crypto from 'crypto';
import { sendResetPasswordEmail } from '../../utils/emailService.js';

const router = Router();

const prisma = new PrismaClient();

router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;

  try {
    // Find user in PostgreSQL (Prisma)
    const user = await prisma.user.findUnique({ where: { email: email } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Generate random token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    const hashedToken1 = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    // Store token in database (valid for 1 hour)
    await prisma.user.update({
      where: { email },
      data: {
        resetPasswordToken: hashedToken,
        resetPasswordExpires: new Date(Date.now() + 3600000),
      },
    });

    // Send email
    await sendResetPasswordEmail(email, resetToken);

    res.json({ success: true, message: 'Reset email sent successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/reset-password/:token', async (req, res) => {
  let { token } = req.params;
  const { newPassword } = req.body;

  try {
    token = token.replace('token=', '');
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Find user by token & check expiry
    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: hashedToken,
        resetPasswordExpires: { gt: new Date() },
      },
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedNewPassword = await bcrypt.hash(newPassword, salt);

    // Update password & clear reset token
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedNewPassword,
        resetPasswordToken: null,
        resetPasswordExpires: null,
      },
    });

    res.json({ success: true, message: 'Password reset successful' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/register', async (req, res) => {
  const { errors, isValid } = validateRegisterInput(req.body);

  if (!isValid) {
    return res.status(400).json(errors);
  }

  try {
    const existingUser = await prisma.user.findUnique({
      where: { email: req.body.email },
    });

    if (existingUser) {
      return res.status(400).json({ email: 'Email Already Exists' });
    }

    // Generate avatar
    const avatar = gravatar.url(req.body.email, {
      s: '200',
      r: 'pg',
      d: 'mm',
    });

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(req.body.password, salt);
    const role = req.body.isDriver ? 'DRIVER' : 'CUSTOMER';

    // Create new user in PostgreSQL
    const newUser = await prisma.user.create({
      data: {
        name: req.body.name,
        email: req.body.email,
        avatar,
        mobileNumber: req.body.mobileNumber,
        password: hashedPassword,
        role,
      },
    });

    // Remove password before sending response
    const { password, ...userWithoutPassword } = newUser;
    res.json(userWithoutPassword);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route      POST api/users/login
// @desc       Login User / Returning JWT Token
// @access     Public
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    // Find user in PostgreSQL (Prisma)
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(404).json({ email: 'User email not found' });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ password: 'Password incorrect' });
    }

    // Generate JWT Token
    const payload = { id: user.id, name: user.name, role: user.role };

    const token = jwt.sign(payload, keys.secretOrKey, { expiresIn: '1h' });

    res.json({ success: true, token: `Bearer ${token}` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route      PUT api/users/change-password
// @desc       Change user password
// @access     Private
router.put(
  '/change-password',
  passport.authenticate('jwt', { session: false }),
  async (req, res) => {
    const { oldPassword, newPassword } = req.body;

    try {
      // Get user ID from JWT
      const userId = req.user.id;

      // Find user in PostgreSQL
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Check if old password is correct
      const isMatch = await bcrypt.compare(oldPassword, user.password);

      if (!isMatch) {
        return res.status(400).json({ error: 'Old password is incorrect' });
      }

      // Hash new password
      const salt = await bcrypt.genSalt(10);
      const hashedNewPassword = await bcrypt.hash(newPassword, salt);

      // Update user password in database
      await prisma.user.update({
        where: { id: userId },
        data: { password: hashedNewPassword },
      });

      res.json({ success: true, message: 'Password updated successfully' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// @route      GET api/users/current
// @desc       Return Current user
// @access     Private
router.get(
  '/current',
  passport.authenticate('jwt', { session: false }),
  (req, res) => {
    res.json({
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
    });
  }
);

export default router;
