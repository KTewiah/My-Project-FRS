// POST /api/auth/verify-otp-investigator
// Verifies OTP for investigator password reset
import { connectToDatabase } from '../../../lib/database';
import { PasswordReset } from '../../../models/mongoose-schemas';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res
      .status(405)
      .json({ success: false, message: 'Method not allowed' });
  }
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res
      .status(400)
      .json({ success: false, message: 'Email and OTP are required' });
  }
  await connectToDatabase();
  const reset = await PasswordReset.findOne({
    email,
    otp,
    expiresAt: { $gt: new Date() },
    verified: false,
  });
  if (!reset) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid or expired OTP' });
  }
  reset.verified = true;
  await reset.save();
  return res.status(200).json({ success: true, message: 'OTP verified' });
}
