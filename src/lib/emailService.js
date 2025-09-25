// Email service using Resend
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendPasswordResetEmail(email, resetUrl) {
  try {
    const data = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || 'noreply@fraudreport.gov.gh',
      to: [email],
      subject: 'Reset Your Password - Fraud Reporting System',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #2563eb; text-align: center;">Password Reset Request</h2>
          
          <p>You have requested to reset your password for the Fraud Reporting System.</p>
          
          <p>Click the button below to reset your password. This link will expire in 60 minutes.</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" 
               style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
              Reset Password
            </a>
          </div>
          
          <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #6b7280;">${resetUrl}</p>
          
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
          
          <p style="font-size: 14px; color: #6b7280;">
            If you didn't request this password reset, please ignore this email. Your password will remain unchanged.
          </p>
          
          <p style="font-size: 14px; color: #6b7280;">
            For security reasons, this link will expire in 60 minutes.
          </p>
        </div>
      `,
    });

    return { success: true, messageId: data.id };
  } catch (error) {
    console.error('Error sending password reset email:', error);
    return { success: false, error: error.message };
  }
}

export async function sendPasswordResetOTP(email, otp, userType = 'user') {
  try {
    const data = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || 'noreply@fraudreport.gov.gh',
      to: [email],
      subject: `Password Reset OTP - Fraud Reporting System`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #2563eb; text-align: center;">Password Reset OTP</h2>
          
          <p>You have requested to reset your password for the Fraud Reporting System${
            userType !== 'user'
              ? ` (${
                  userType.charAt(0).toUpperCase() + userType.slice(1)
                } Account)`
              : ''
          }.</p>
          
          <p>Use the following One-Time Password (OTP) to reset your password:</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <div style="background-color: #f3f4f6; border: 2px dashed #2563eb; padding: 20px; border-radius: 8px; display: inline-block;">
              <span style="font-size: 28px; font-weight: bold; color: #2563eb; letter-spacing: 4px;">${otp}</span>
            </div>
          </div>
          
          <p style="text-align: center; color: #dc2626; font-weight: bold;">This OTP will expire in 10 minutes.</p>
          
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
          
          <p style="font-size: 14px; color: #6b7280;">
            If you didn't request this password reset, please ignore this email. Your password will remain unchanged.
          </p>
          
          <p style="font-size: 14px; color: #6b7280;">
            For security reasons, this OTP will expire in 10 minutes.
          </p>
        </div>
      `,
    });

    return { success: true, messageId: data.id };
  } catch (error) {
    console.error('Error sending OTP email:', error);
    return { success: false, error: error.message };
  }
}
