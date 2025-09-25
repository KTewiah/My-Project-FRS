// Migration script: Move investigators from users to investigators collection
const mongoose = require('mongoose');
const { User, Investigator } = require('./src/models/mongoose-schemas');
const { connectToDatabase } = require('./src/lib/database');

async function migrateInvestigators() {
  await connectToDatabase();
  const investigators = await User.find({ role: 'investigator' });
  let migrated = 0;
  for (const user of investigators) {
    // Copy fields (customize as needed)
    const investigatorData = {
      email: user.email,
      password: user.password,
      name: user.name || '',
      role: 'investigator',
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      // Add other fields as needed
    };
    // Check if already exists
    const exists = await Investigator.findOne({ email: user.email });
    if (!exists) {
      await Investigator.create(investigatorData);
      migrated++;
    }
    // Optionally remove from users collection
    // await User.deleteOne({ _id: user._id });
  }
  console.log(`Migrated ${migrated} investigator accounts.`);
  mongoose.connection.close();
}

migrateInvestigators().catch((err) => {
  console.error('Migration error:', err);
  mongoose.connection.close();
});
