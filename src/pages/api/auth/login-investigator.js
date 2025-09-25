// Investigator login API endpoint
import { connectToDatabase } from '../../../lib/mongodb';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET =
  process.env.JWT_SECRET || 'fraud-reporting-system-secret-key-2024';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res
      .status(405)
      .json({ success: false, message: 'Method not allowed. Use POST.' });
  }
  try {
    const { email, password } = req.body;
    if (!email || typeof email !== 'string' || !email.trim()) {
      return res
        .status(400)
        .json({ success: false, message: 'Email is required' });
    }
    if (!password || typeof password !== 'string') {
      return res
        .status(400)
        .json({ success: false, message: 'Password is required' });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address',
      });
    }
    const { db } = await connectToDatabase();
    const investigatorsCollection = db.collection('investigators');
    const investigator = await investigatorsCollection.findOne({
      email: email.toLowerCase(),
    });
    if (!investigator) {
      return res
        .status(401)
        .json({ success: false, message: 'Invalid email or password' });
    }
    if (!investigator.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is disabled. Contact support.',
      });
    }
    const isPasswordValid = await bcrypt.compare(
      password,
      investigator.password
    );
    if (!isPasswordValid) {
      return res
        .status(401)
        .json({ success: false, message: 'Invalid email or password' });
    }
    await investigatorsCollection.updateOne(
      { _id: investigator._id },
      { $set: { lastLogin: new Date() } }
    );
    const tokenPayload = {
      userId: investigator._id,
      email: investigator.email,
      role: investigator.role,
      name: investigator.name,
    };
    const token = jwt.sign(tokenPayload, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });
    const investigatorResponse = {
      id: investigator._id,
      email: investigator.email,
      name: investigator.name,
      role: investigator.role,
      isActive: investigator.isActive,
      lastLogin: new Date(),
    };
    return res.status(200).json({
      success: true,
      message: 'Investigator login successful',
      investigator: investigatorResponse,
      token,
      expiresIn: JWT_EXPIRES_IN,
    });
  } catch (error) {
    console.error('Investigator login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.',
    });
  }
}
