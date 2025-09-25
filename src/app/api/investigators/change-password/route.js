import { NextResponse } from 'next/server';
import { connectToDatabase } from '../../../../lib/mongodb';
import bcrypt from 'bcryptjs';
import { ObjectId } from 'mongodb';

export async function POST(req) {
  try {
    const body = await req.json();
    const { investigatorId, newPassword } = body;

    if (!investigatorId || !newPassword) {
      return NextResponse.json(
        { success: false, error: 'Missing investigatorId or newPassword' },
        { status: 400 }
      );
    }
    if (newPassword.length < 8) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 8 characters' },
        { status: 400 }
      );
    }

    const { db } = await connectToDatabase();
    const usersCollection = db.collection('users');

    // Find investigator
    const user = await usersCollection.findOne({
      _id: new ObjectId(investigatorId),
      role: 'investigator',
    });
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Investigator not found' },
        { status: 404 }
      );
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Update password and mustChangePassword flag
    const result = await usersCollection.updateOne(
      { _id: new ObjectId(investigatorId) },
      {
        $set: {
          password: hashedPassword,
          mustChangePassword: false,
          updatedAt: new Date(),
          passwordChangedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { success: false, error: 'Failed to update password' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    console.error('Change password API error:', error);
    if (error.stack) {
      console.error('Stack trace:', error.stack);
    }
    return NextResponse.json(
      { success: false, error: error.message, stack: error.stack },
      { status: 500 }
    );
  }
}
