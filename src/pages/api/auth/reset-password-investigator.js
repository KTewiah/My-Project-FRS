// POST /api/auth/reset-password-investigator
// Resets investigator password after OTP verification
import { connectToDatabase } from '../../../lib/database';
import { Investigator, PasswordReset } from '../../../models/mongoose-schemas';
import bcrypt from 'bcryptjs';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res
      .status(405)
      .json({ success: false, message: 'Method not allowed' });
  }
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) {
    return res.status(400).json({
      success: false,
      message: 'Email, OTP, and new password are required',
    });
  }
  await connectToDatabase();
  const reset = await PasswordReset.findOne({
    email,
    otp,
    verified: true,
    expiresAt: { $gt: new Date() },
  });
  if (!reset) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid or expired OTP' });
  }
  const investigator = await Investigator.findOne({
    email: email.toLowerCase(),
  });
  if (!investigator) {
    return res
      .status(404)
      .json({ success: false, message: 'Investigator not found' });
  }
  investigator.password = await bcrypt.hash(newPassword, 12);
  await investigator.save();
  await PasswordReset.deleteMany({ email }); // Remove all reset entries for this email
  return res
    .status(200)
    .json({ success: true, message: 'Password reset successful' });
}
