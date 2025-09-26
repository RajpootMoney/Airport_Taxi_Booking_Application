import nodemailer from 'nodemailer';
import keys from '../config/keys.js'; // Ensure you have email credentials in config

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: keys.emailUser, // Your email
    pass: keys.emailPass, // Your App Password (not your email password)
  },
});

export const sendResetPasswordEmail = async (email, resetToken) => {
  const mailOptions = {
    from: keys.emailUser,
    to: email,
    subject: 'Reset Your Password',
    html: `
      <p>You requested a password reset. Click the link below to reset your password:</p>
      <a href="http://localhost:5173/reset-password/token=${resetToken}">Reset Password</a>
      <p>If you didn’t request this, ignore this email.</p>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log('Reset email sent!');
  } catch (error) {
    console.error('Error sending email:', error);
  }
};
