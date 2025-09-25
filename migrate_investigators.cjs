// Migration script: Move investigators from users to investigators collection
import { connectToDatabase } from './src/lib/mongodb.js';
import { User, Investigator } from './src/models/mongoose-schemas.js';

async function migrateInvestigators() {
  const { db } = await connectToDatabase();
  const investigators = await db
    .collection('users')
    .find({ role: 'investigator' })
    .toArray();
  let migrated = 0;
  for (const user of investigators) {
    // Copy all relevant fields
    const investigatorData = {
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
      department: user.department,
      specialization: user.specialization,
      // Add any other fields as needed
    };
    // Check if already exists
    const exists = await db
      .collection('investigators')
      .findOne({ email: user.email });
    if (!exists) {
      await db.collection('investigators').insertOne(investigatorData);
      migrated++;
    }
    // Optionally remove from users collection
    // await User.deleteOne({ _id: user._id });
  }
  console.log(`Migrated ${migrated} investigator accounts.`);
  // No need to close connection explicitly (handled by mongodb.js)
}

migrateInvestigators().catch((err) => {
  console.error('Migration error:', err);
});
