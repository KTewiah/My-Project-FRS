// POST /api/auth/forgot-password
// Request password reset: generates OTP, saves to PasswordReset, sends email
import { connectToDatabase } from '../../../lib/database';
import { User, PasswordReset } from '../../../models/mongoose-schemas';
import { sendPasswordResetEmailGmail } from '../../../lib/gmailService';
import crypto from 'crypto';
import { promisify } from 'util';

const randomBytesAsync = promisify(crypto.randomBytes);

function generateToken(size = 48) {
  return randomBytesAsync(size).then((buf) => buf.toString('hex'));
}

function sha256(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res
      .status(405)
      .json({ success: false, message: 'Method not allowed' });
  }
  const { email, role } = req.body;
  if (!email) {
    return res
      .status(400)
      .json({ success: false, message: 'Email is required' });
  }
  await connectToDatabase();
  // Build query: include role only if provided by client
  const userQuery = { email: email.toLowerCase() };
  if (role) userQuery.role = role;
  const user = await User.findOne(userQuery);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'No user found with this email and role',
    });
  }
  // Rate limit: 5 per hour
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await PasswordReset.countDocuments({
    email,
    createdAt: { $gte: oneHourAgo },
  });
  if (recent >= 5) {
    return res.status(429).json({
      success: false,
      message: 'Too many reset requests. Try again later.',
    });
  }
  // Generate secure token, store its hash, and send a reset link
  const rawToken = await generateToken(32); // 64 hex chars
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 60 minutes

  // Store tokenHash in the existing 'otp' field to avoid schema migration
  await PasswordReset.create({ email, otp: tokenHash, expiresAt });

  // Build reset URL - frontend should provide a /reset-password page that accepts token+email
  const origin =
    process.env.NEXT_PUBLIC_APP_URL ||
    `http://localhost:${process.env.PORT || 3000}`;
  const resetUrl = `${origin}/reset-password?token=${rawToken}&email=${encodeURIComponent(
    email
  )}`;

  // Send email with reset link
  try {
    const emailResult = await sendPasswordResetEmailGmail(email, resetUrl);

    if (!emailResult.success) {
      console.error('Failed to send password reset email:', emailResult.error);
      // Continue and return generic success so callers aren't exposed to internal errors
    }
  } catch (emailErr) {
    // Log the email sending error but don't reveal details to client
    console.error('Error sending password reset email:', emailErr);
    // Continue and return generic success so callers aren't exposed to internal errors
  }

  return res.status(200).json({
    success: true,
    message:
      'If that account exists, password reset instructions have been sent.',
  });
}
