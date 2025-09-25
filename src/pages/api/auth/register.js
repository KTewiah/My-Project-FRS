// STUDY NOTE: User registration API endpoint
// Handles user registration with validation and password hashing

import { connectToDatabase } from '../../../lib/mongodb';
import bcrypt from 'bcryptjs';
import {
  validateEmail,
  validatePhoneNumber,
  validatePassword,
} from '../../../models';

export default async function handler(req, res) {
  console.log('Registration request received');
  console.log('Method:', req.method);
  console.log('Body keys:', Object.keys(req.body || {}));

  // STUDY NOTE: Only allow POST requests for registration
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use POST.',
    });
  }

  try {
    const {
      email,
      password,
      confirmPassword,
      firstName,
      lastName,
      phoneNumber,
      dateOfBirth,
      gender,
      region,
      city,
      occupation,
    } = req.body;

    // STUDY NOTE: Input validation
    const errors = [];

    if (!firstName?.trim()) errors.push('First name is required');
    if (!lastName?.trim()) errors.push('Last name is required');
    if (!email?.trim()) errors.push('Email is required');
    if (!password) errors.push('Password is required');
    if (!phoneNumber?.trim()) errors.push('Phone number is required');

    // STUDY NOTE: Email format validation
    if (email && !validateEmail(email)) {
      errors.push('Please enter a valid email address');
    }

    // STUDY NOTE: Phone number validation
    if (phoneNumber && !validatePhoneNumber(phoneNumber)) {
      errors.push('Please enter a valid Ghana phone number');
    }

    // STUDY NOTE: Password validation
    if (password && !validatePassword(password)) {
      errors.push(
        'Password must be at least 8 characters with uppercase, lowercase, and number'
      );
    }

    // STUDY NOTE: Password confirmation
    if (password !== confirmPassword) {
      errors.push('Passwords do not match');
    }

    if (errors.length > 0) {
      console.log('Validation errors:', errors);
      console.log('Request body:', {
        email,
        firstName,
        lastName,
        phoneNumber,
        password: password ? '[PROVIDED]' : '[MISSING]',
        confirmPassword: confirmPassword ? '[PROVIDED]' : '[MISSING]',
      });
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
      });
    }

    // STUDY NOTE: Connect to database
    const { db } = await connectToDatabase();
    const usersCollection = db.collection('users');

    // STUDY NOTE: Check if user already exists
    const existingUser = await usersCollection.findOne({
      $or: [{ email: email.toLowerCase() }, { phoneNumber }],
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message:
          existingUser.email === email.toLowerCase()
            ? 'Email already registered'
            : 'Phone number already registered',
      });
    }

    // STUDY NOTE: Hash password before storing
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // STUDY NOTE: Create user document
    const newUser = {
      email: email.toLowerCase(),
      password: hashedPassword,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phoneNumber: phoneNumber.trim(),
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
      gender: gender || null,
      region: region || null,
      city: city || null,
      occupation: occupation || null,

      // System fields
      role: 'user',
      isActive: true,
      emailVerified: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLogin: null,
    };

    // STUDY NOTE: Insert user into database
    const result = await usersCollection.insertOne(newUser);

    if (result.acknowledged) {
      // STUDY NOTE: Return success response (don't include password)
      const userResponse = {
        id: result.insertedId,
        email: newUser.email,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        phoneNumber: newUser.phoneNumber,
        role: newUser.role,
        createdAt: newUser.createdAt,
      };

      return res.status(201).json({
        success: true,
        message: 'User registered successfully',
        user: userResponse,
      });
    } else {
      throw new Error('Failed to create user');
    }
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.',
    });
  }
}
