// Investigator registration API endpoint
import { connectToDatabase } from '../../../lib/mongodb';
import bcrypt from 'bcryptjs';
import { Investigator } from '../../../models/mongoose-schemas';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res
      .status(405)
      .json({ success: false, message: 'Method not allowed. Use POST.' });
  }
  try {
    const { email, password, name } = req.body;
    if (!email || !password || !name) {
      return res
        .status(400)
        .json({ success: false, message: 'Missing required fields.' });
    }
    const { db } = await connectToDatabase();
    const investigatorsCollection = db.collection('investigators');
    const existingInvestigator = await investigatorsCollection.findOne({
      email: email.toLowerCase(),
    });
    if (existingInvestigator) {
      return res
        .status(409)
        .json({ success: false, message: 'Email already registered.' });
    }
    const hashedPassword = await bcrypt.hash(password, 12);
    const newInvestigator = {
      email: email.toLowerCase(),
      password: hashedPassword,
      name: name.trim(),
      role: 'investigator',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLogin: null,
    };
    const result = await investigatorsCollection.insertOne(newInvestigator);
    if (result.acknowledged) {
      return res.status(201).json({
        success: true,
        message: 'Investigator registered successfully',
        investigator: {
          id: result.insertedId,
          email: newInvestigator.email,
          name: newInvestigator.name,
          role: newInvestigator.role,
        },
      });
    } else {
      throw new Error('Failed to create investigator');
    }
  } catch (error) {
    console.error('Investigator registration error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.',
    });
  }
}
