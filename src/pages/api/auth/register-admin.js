// Admin registration API endpoint
import { connectToDatabase } from '../../../lib/mongodb';
import bcrypt from 'bcryptjs';
import { Admin } from '../../../models/mongoose-schemas';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res
      .status(405)
      .json({ success: false, message: 'Method not allowed. Use POST.' });
  }
  try {
    const { email, password, name, role } = req.body;
    if (!email || !password || !name) {
      return res
        .status(400)
        .json({ success: false, message: 'Missing required fields.' });
    }
    if (!['admin', 'superadmin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role.' });
    }
    const { db } = await connectToDatabase();
    const adminsCollection = db.collection('admins');
    const existingAdmin = await adminsCollection.findOne({
      email: email.toLowerCase(),
    });
    if (existingAdmin) {
      return res
        .status(409)
        .json({ success: false, message: 'Email already registered.' });
    }
    const hashedPassword = await bcrypt.hash(password, 12);
    const newAdmin = {
      email: email.toLowerCase(),
      password: hashedPassword,
      name: name.trim(),
      role,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLogin: null,
    };
    const result = await adminsCollection.insertOne(newAdmin);
    if (result.acknowledged) {
      return res.status(201).json({
        success: true,
        message: 'Admin registered successfully',
        admin: {
          id: result.insertedId,
          email: newAdmin.email,
          name: newAdmin.name,
          role: newAdmin.role,
        },
      });
    } else {
      throw new Error('Failed to create admin');
    }
  } catch (error) {
    console.error('Admin registration error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.',
    });
  }
}
