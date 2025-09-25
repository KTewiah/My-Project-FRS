// POST /api/auth/forgot-password-investigator
// Request password reset for investigator: generates OTP, saves to PasswordReset, sends email
import { connectToDatabase } from '../../../lib/database';
import { Investigator, PasswordReset } from '../../../models/mongoose-schemas';
import { sendPasswordResetOTPGmail } from '../../../lib/gmailService';

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res
      .status(405)
      .json({ success: false, message: 'Method not allowed' });
  }
  const { email } = req.body;
  if (!email) {
    return res
      .status(400)
      .json({ success: false, message: 'Email is required' });
  }
  await connectToDatabase();
  const investigator = await Investigator.findOne({
    email: email.toLowerCase(),
  });
  if (!investigator) {
    return res.status(404).json({
      success: false,
      message: 'No investigator found with this email',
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
  // Generate OTP and expiry
  const otp = generateOTP();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min
  await PasswordReset.create({ email, otp, expiresAt });

  // Send email using Gmail SMTP
  try {
    const emailResult = await sendPasswordResetOTPGmail(
      email,
      otp,
      'investigator'
    );

    if (!emailResult.success) {
      console.error(
        'Failed to send investigator password reset OTP:',
        emailResult.error
      );
      return res.status(500).json({
        success: false,
        message: 'Failed to send OTP email. Please try again.',
      });
    }
  } catch (emailErr) {
    console.error('Error sending investigator password reset OTP:', emailErr);
    return res.status(500).json({
      success: false,
      message: 'Failed to send OTP email. Please try again.',
    });
  }

  return res.status(200).json({ success: true, message: 'OTP sent to email.' });
}
