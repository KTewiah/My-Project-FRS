// STUDY NOTE: User login API endpoint
// Handles user authentication with email/password

import { connectToDatabase } from '../../../lib/mongodb';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// STUDY NOTE: JWT secret from environment variables
const JWT_SECRET =
  process.env.JWT_SECRET || 'fraud-reporting-system-secret-key-2024';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export default async function handler(req, res) {
  // STUDY NOTE: Only allow POST requests for login
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use POST.',
    });
  }

  try {
    const { email, password } = req.body;

    // STUDY NOTE: Input validation
    if (!email || typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Email is required',
      });
    }

    if (!password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Password is required',
      });
    }

    // STUDY NOTE: Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address',
      });
    }

    // STUDY NOTE: Connect to database
    const { db } = await connectToDatabase();
    const usersCollection = db.collection('users');

    // STUDY NOTE: Find user by email (include password for verification)
    const user = await usersCollection.findOne({
      email: email.toLowerCase(),
    });

    // DEV DEBUG: Log whether the user was found and whether a password field exists
    if (process.env.NODE_ENV !== 'production') {
      console.log('[debug][api/auth/login] attempt=', {
        email: email.toLowerCase(),
        userFound: !!user,
        passwordPresent: !!(user && user.password),
      });
    }

    if (!user) {
      // Avoid leaking which part failed in production; include a hint in development logs
      const resp = { success: false, message: 'Invalid email or password' };
      if (process.env.NODE_ENV !== 'production') {
        resp.hint = 'user_not_found';
      }
      return res.status(401).json(resp);
    }

    // STUDY NOTE: Check if user account is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is disabled. Contact support.',
      });
    }

    // STUDY NOTE: Verify password using bcrypt
    if (process.env.NODE_ENV !== 'production') {
      try {
        const stored = user.password || '';
        console.log('[debug][api/auth/login] storedPasswordPreview=', {
          prefix: stored.slice(0, 4),
          length: stored.length,
        });
      } catch (e) {
        console.log(
          '[debug][api/auth/login] error previewing stored password',
          e
        );
      }
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (process.env.NODE_ENV !== 'production') {
      console.log('[debug][api/auth/login] passwordValid=', {
        email: email.toLowerCase(),
        isPasswordValid,
      });
    }

    if (!isPasswordValid) {
      const resp = { success: false, message: 'Invalid email or password' };
      if (process.env.NODE_ENV !== 'production') {
        resp.hint = 'invalid_password';
        try {
          const stored = user.password || '';
          resp.storedPreview = {
            prefix: stored.slice(0, 6),
            length: stored.length,
          };
        } catch (e) {
          resp.storedPreview = { error: 'preview_failed' };
        }
      }
      return res.status(401).json(resp);
    }

    // STUDY NOTE: Update last login timestamp
    await usersCollection.updateOne(
      { _id: user._id },
      { $set: { lastLogin: new Date() } }
    );

    // STUDY NOTE: Create JWT token
    const tokenPayload = {
      userId: user._id,
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
    };

    const token = jwt.sign(tokenPayload, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });

    // STUDY NOTE: Prepare user response (exclude password)
    const userResponse = {
      id: user._id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phoneNumber: user.phoneNumber,
      role: user.role,
      region: user.region,
      city: user.city,
      emailVerified: user.emailVerified,
      lastLogin: new Date(),
      passwordChangeRequired: user.passwordChangeRequired || false,
      temporaryPassword: user.temporaryPassword || false,
    };

    return res.status(200).json({
      success: true,
      message: user.passwordChangeRequired
        ? 'Login successful. Password change required.'
        : 'Login successful',
      user: userResponse,
      token,
      passwordChangeRequired: user.passwordChangeRequired || false,
      expiresIn: JWT_EXPIRES_IN,
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.',
    });
  }
}
