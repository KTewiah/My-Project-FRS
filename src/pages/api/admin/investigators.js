import { connectToDatabase } from '../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import bcrypt from 'bcryptjs';
import { getUserFromRequest } from '../../../lib/auth';

// Helper: verify admin access
const verifyAdminAccess = (req) => {
  const user = getUserFromRequest(req);
  if (user && ['admin', 'superadmin'].includes(user.role)) {
    return user;
  }
  // Fallback to x-admin-auth header
  const adminAuth = req.headers['x-admin-auth'];
  if (!adminAuth) return null;
  try {
    const parsedAuth = JSON.parse(adminAuth);
    const expires = new Date(parsedAuth.expires);
    const now = new Date();
    if (
      expires > now &&
      parsedAuth.user &&
      ['admin', 'superadmin'].includes(parsedAuth.user.role)
    ) {
      return parsedAuth.user;
    }
    return null;
  } catch (error) {
    return null;
  }
};

export default async function handler(req, res) {
  if (req.method === 'GET') {
    // Admin fetch all investigators
    const admin = verifyAdminAccess(req);
    if (!admin) {
      return res
        .status(401)
        .json({ success: false, message: 'Admin authentication required' });
    }
    try {
      const { db } = await connectToDatabase();
      const investigatorsCollection = db.collection('investigators');
      const investigators = await investigatorsCollection.find({}).toArray();
      return res.status(200).json({ success: true, data: { investigators } });
    } catch (error) {
      console.error('Error fetching investigators:', error);
      return res
        .status(500)
        .json({ success: false, message: 'Internal server error' });
    }
  }

  // Only allow POST for creating investigators
  if (req.method !== 'POST') {
    return res
      .status(405)
      .json({ success: false, message: 'Method not allowed' });
  }

  // Verify admin authentication
  const admin = verifyAdminAccess(req);
  if (!admin) {
    return res
      .status(401)
      .json({ success: false, message: 'Admin authentication required' });
  }

  const {
    firstName,
    lastName,
    email,
    phoneNumber,
    password,
    department,
    specialization,
    region,
  } = req.body;
  if (!firstName || !email) {
    return res
      .status(400)
      .json({ success: false, message: 'Missing required fields' });
  }

  // Set default password if not provided
  const rawPassword = password || 'changeme';

  try {
    const { db } = await connectToDatabase();
    const investigatorsCollection = db.collection('investigators');

    // Check if investigator already exists
    const existing = await investigatorsCollection.findOne({ email });
    if (existing) {
      return res
        .status(409)
        .json({ success: false, message: 'Investigator already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create investigator document
    const investigator = {
      firstName,
      lastName: lastName || '',
      email,
      phoneNumber: phoneNumber || '',
      password: hashedPassword,
      role: 'investigator',
      department: department || 'General Investigation',
      specialization: specialization || '',
      region: region || '',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      emailVerified: false,
      mustChangePassword: true,
      temporaryPassword: true,
    };

    const result = await investigatorsCollection.insertOne(investigator);
    return res.status(201).json({
      success: true,
      data: { id: result.insertedId, ...investigator },
      message: 'Investigator created successfully',
    });
  } catch (error) {
    console.error('Error creating investigator:', error);
    return res
      .status(500)
      .json({ success: false, message: 'Internal server error' });
  }
}
