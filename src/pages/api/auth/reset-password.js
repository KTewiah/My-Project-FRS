// POST /api/auth/reset-password
// Resets user password after OTP verification
import { connectToDatabase } from '../../../lib/database';
import { User, PasswordReset } from '../../../models/mongoose-schemas';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

function sha256(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res
      .status(405)
      .json({ success: false, message: 'Method not allowed' });
  }
  const { email, token, newPassword } = req.body;
  if (!email || !token || !newPassword) {
    return res.status(400).json({
      success: false,
      message: 'Email, token, and new password are required',
    });
  }

  await connectToDatabase();

  // Hash incoming token and find matching reset entry
  const tokenHash = sha256(token);
  const reset = await PasswordReset.findOne({
    email,
    otp: tokenHash,
    expiresAt: { $gt: new Date() },
  });

  if (!reset) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid or expired token' });
  }
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }
  // Assign plain password and let the User schema pre-save hook hash it once
  user.password = newPassword;
  await user.save();

  if (process.env.NODE_ENV !== 'production') {
    console.log(
      '[debug][api/auth/reset-password] passwordSaved for',
      user.email,
      'id=',
      user._id
    );
  }

  // Remove all reset entries for this email to prevent reuse
  await PasswordReset.deleteMany({ email });
  // TODO: Invalidate all sessions/tokens for this user if session system exists
  return res
    .status(200)
    .json({ success: true, message: 'Password reset successful' });
}
