// Migration script: Move admins from users to admins collection
import { connectToDatabase } from './src/lib/mongodb.js';
import { User, Admin } from './src/models/mongoose-schemas.js';

async function migrateAdmins() {
  const { db } = await connectToDatabase();
  const admins = await db.collection('users').find({ role: 'admin' }).toArray();
  let migrated = 0;
  for (const user of admins) {
    // Copy all relevant fields
    const adminData = {
      email: user.email,
      password: user.password,
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      phoneNumber: user.phoneNumber || '',
      region: user.region || '',
      city: user.city || '',
      occupation: user.occupation || '',
      dateOfBirth: user.dateOfBirth || null,
      gender: user.gender || null,
      role: user.role,
      isActive: user.isActive,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      lastLogin: user.lastLogin,
      passwordChangeRequired: user.passwordChangeRequired,
      temporaryPassword: user.temporaryPassword,
      mustChangePassword: user.mustChangePassword,
      passwordResetAt: user.passwordResetAt,
      passwordChangedAt: user.passwordChangedAt,
      // Add any other fields as needed
    };
    // Check if already exists
    const exists = await db.collection('admins').findOne({ email: user.email });
    if (!exists) {
      await db.collection('admins').insertOne(adminData);
      migrated++;
    }
    // Optionally remove from users collection
    // await User.deleteOne({ _id: user._id });
  }
  console.log(`Migrated ${migrated} admin accounts.`);
  // No need to close connection explicitly (handled by mongodb.js)
}

migrateAdmins().catch((err) => {
  console.error('Migration error:', err);
});
