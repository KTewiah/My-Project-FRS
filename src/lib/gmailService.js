// Gmail SMTP Email service
import nodemailer from 'nodemailer';

// Create Gmail transporter
const createGmailTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

export async function sendPasswordResetEmailGmail(email, resetUrl) {
  try {
    const transporter = createGmailTransporter();

    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: email,
      subject: 'Reset Your Password - Fraud Reporting System',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #2563eb; margin: 0; font-size: 28px;">🛡️ Fraud Reporting System</h1>
              <h2 style="color: #1f2937; margin: 10px 0 0 0; font-size: 24px;">Password Reset Request</h2>
            </div>
            
            <div style="background-color: #f0f9ff; padding: 20px; border-radius: 8px; border-left: 4px solid #2563eb; margin: 20px 0;">
              <p style="margin: 0; font-size: 16px; color: #1f2937;">
                You have requested to reset your password for the Fraud Reporting System.
              </p>
            </div>
            
            <p style="font-size: 16px; color: #374151; line-height: 1.6;">
              Click the button below to reset your password. This link will expire in <strong>60 minutes</strong> for security reasons.
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" 
                 style="background-color: #2563eb; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; display: inline-block; font-size: 16px; font-weight: bold; box-shadow: 0 4px 6px rgba(37, 99, 235, 0.3);">
                🔐 Reset My Password
              </a>
            </div>
            
            <div style="background-color: #f3f4f6; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="margin: 0; font-size: 14px; color: #6b7280;">
                <strong>Can't click the button?</strong> Copy and paste this link into your browser:
              </p>
              <p style="margin: 5px 0 0 0; word-break: break-all; color: #2563eb; font-size: 14px;">
                ${resetUrl}
              </p>
            </div>
            
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
            
            <div style="background-color: #fef3c7; padding: 15px; border-radius: 6px; border-left: 4px solid #f59e0b; margin: 20px 0;">
              <p style="margin: 0; font-size: 14px; color: #92400e;">
                <strong>⚠️ Security Notice:</strong> If you didn't request this password reset, please ignore this email. Your password will remain unchanged.
              </p>
            </div>
            
            <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
              <p style="margin: 0; font-size: 14px; color: #6b7280;">
                This email was sent from the Ghana Fraud Reporting System
              </p>
              <p style="margin: 5px 0 0 0; font-size: 12px; color: #9ca3af;">
                For security reasons, this link expires in 60 minutes.
              </p>
            </div>
            
          </div>
        </div>
      `,
    };

    const result = await transporter.sendMail(mailOptions);
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error('Error sending password reset email via Gmail:', error);
    return { success: false, error: error.message };
  }
}

export async function sendPasswordResetOTPGmail(email, otp, userType = 'user') {
  try {
    const transporter = createGmailTransporter();

    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: email,
      subject: `Password Reset OTP - Fraud Reporting System`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #2563eb; margin: 0; font-size: 28px;">🛡️ Fraud Reporting System</h1>
              <h2 style="color: #1f2937; margin: 10px 0 0 0; font-size: 24px;">Password Reset OTP</h2>
            </div>
            
            <div style="background-color: ${
              userType === 'admin'
                ? '#fef3c7'
                : userType === 'investigator'
                ? '#f0f9ff'
                : '#f0fdf4'
            }; padding: 20px; border-radius: 8px; border-left: 4px solid ${
        userType === 'admin'
          ? '#f59e0b'
          : userType === 'investigator'
          ? '#2563eb'
          : '#10b981'
      }; margin: 20px 0;">
              <p style="margin: 0; font-size: 16px; color: #1f2937;">
                You have requested to reset your password for the Fraud Reporting System${
                  userType !== 'user'
                    ? ` (${
                        userType.charAt(0).toUpperCase() + userType.slice(1)
                      } Account)`
                    : ''
                }.
              </p>
            </div>
            
            <p style="font-size: 16px; color: #374151; line-height: 1.6;">
              Use the following One-Time Password (OTP) to reset your password:
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <div style="background-color: #f3f4f6; border: 3px dashed #2563eb; padding: 25px; border-radius: 12px; display: inline-block;">
                <span style="font-size: 32px; font-weight: bold; color: #2563eb; letter-spacing: 6px; font-family: 'Courier New', monospace;">${otp}</span>
              </div>
            </div>
            
            <div style="text-align: center; margin: 20px 0;">
              <p style="color: #dc2626; font-weight: bold; font-size: 16px; margin: 0;">
                ⏰ This OTP will expire in 10 minutes
              </p>
            </div>
            
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
            
            <div style="background-color: #fef3c7; padding: 15px; border-radius: 6px; border-left: 4px solid #f59e0b; margin: 20px 0;">
              <p style="margin: 0; font-size: 14px; color: #92400e;">
                <strong>⚠️ Security Notice:</strong> If you didn't request this password reset, please ignore this email. Your password will remain unchanged.
              </p>
            </div>
            
            <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
              <p style="margin: 0; font-size: 14px; color: #6b7280;">
                This email was sent from the Ghana Fraud Reporting System
              </p>
              <p style="margin: 5px 0 0 0; font-size: 12px; color: #9ca3af;">
                For security reasons, this OTP expires in 10 minutes.
              </p>
            </div>
            
          </div>
        </div>
      `,
    };

    const result = await transporter.sendMail(mailOptions);
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error('Error sending OTP email via Gmail:', error);
    return { success: false, error: error.message };
  }
}

// Test function
export async function testGmailSMTP(testEmail = 'test@example.com') {
  try {
    console.log('🧪 Testing Gmail SMTP...');
    console.log('Email User:', process.env.EMAIL_USER);
    console.log('Email Service:', process.env.EMAIL_SERVICE);

    const transporter = createGmailTransporter();

    // Verify connection
    await transporter.verify();
    console.log('✅ Gmail SMTP connection verified');

    // Send test email
    const result = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: testEmail,
      subject: 'Test Email - Gmail SMTP Working!',
      html: `
        <h2>🎉 Gmail SMTP is Working!</h2>
        <p>This is a test email to confirm that Gmail SMTP is properly configured for your Fraud Reporting System.</p>
        <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
      `,
    });

    console.log('✅ Test email sent successfully:', result.messageId);
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error('❌ Gmail SMTP test failed:', error);
    return { success: false, error: error.message };
  }
}
