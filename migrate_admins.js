// Migration script: Move admins from users to admins collection
const mongoose = require('mongoose');
const { User, Admin } = require('./src/models/mongoose-schemas');
const { connectToDatabase } = require('./src/lib/database');

async function migrateAdmins() {
  await connectToDatabase();
  const admins = await User.find({ role: 'admin' });
  let migrated = 0;
  for (const user of admins) {
    // Copy fields (customize as needed)
    const adminData = {
      email: user.email,
      password: user.password,
      name: user.name || '',
      role: 'admin',
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      // Add other fields as needed
    };
    // Check if already exists
    const exists = await Admin.findOne({ email: user.email });
    if (!exists) {
      await Admin.create(adminData);
      migrated++;
    }
    // Optionally remove from users collection
    // await User.deleteOne({ _id: user._id });
  }
  console.log(`Migrated ${migrated} admin accounts.`);
  mongoose.connection.close();
}

migrateAdmins().catch((err) => {
  console.error('Migration error:', err);
  mongoose.connection.close();
});
