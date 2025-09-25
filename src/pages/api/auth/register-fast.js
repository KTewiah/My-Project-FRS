// Fast registration endpoint for testing - uses in-memory storage
import bcrypt from 'bcryptjs';
import {
  validateEmail,
  validatePhoneNumber,
  validatePassword,
} from '../../../models';

// In-memory user storage for development
let users = [];

// Export users array for data viewing
export { users };

export default async function handler(req, res) {
  console.log('Fast registration request received');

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
    } = req.body;

    console.log('Registration data:', {
      email,
      firstName,
      lastName,
      phoneNumber,
      hasPassword: !!password,
      hasConfirmPassword: !!confirmPassword,
    });

    // Input validation
    const errors = [];

    if (!firstName?.trim()) errors.push('First name is required');
    if (!lastName?.trim()) errors.push('Last name is required');
    if (!email?.trim()) errors.push('Email is required');
    if (!password) errors.push('Password is required');
    if (!phoneNumber?.trim()) errors.push('Phone number is required');

    // Email format validation
    if (email && !validateEmail(email)) {
      errors.push('Please enter a valid email address');
    }

    // Phone number validation
    if (phoneNumber && !validatePhoneNumber(phoneNumber)) {
      errors.push('Please enter a valid Ghana phone number');
    }

    // Password validation
    if (password && !validatePassword(password)) {
      errors.push(
        'Password must be at least 8 characters with uppercase, lowercase, and number'
      );
    }

    // Password confirmation
    if (password !== confirmPassword) {
      errors.push('Passwords do not match');
    }

    if (errors.length > 0) {
      console.log('Validation errors:', errors);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
      });
    }

    // Check if user already exists
    const existingUser = users.find(
      (user) =>
        user.email === email.toLowerCase() || user.phoneNumber === phoneNumber
    );

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message:
          existingUser.email === email.toLowerCase()
            ? 'Email already registered'
            : 'Phone number already registered',
      });
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user
    const newUser = {
      id: Date.now().toString(),
      email: email.toLowerCase(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phoneNumber,
      password: hashedPassword,
      role: 'user',
      isActive: true,
      emailVerified: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Store user in memory
    users.push(newUser);

    console.log('User registered successfully:', newUser.email);

    // Return success with user data (excluding password)
    const { password: _, ...userResponse } = newUser;

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: userResponse,
    });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.',
    });
  }
}
