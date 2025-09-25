// Check database collections and documents
import { connectToDatabase } from './src/lib/database.js';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function checkDB() {
  try {
    console.log('🔍 Checking database...');

    await connectToDatabase();

    // Get database info
    const dbName = mongoose.connection.db.databaseName;
    console.log('📊 Database:', dbName);

    // List collections
    const collections = await mongoose.connection.db
      .listCollections()
      .toArray();
    console.log('📁 Collections:');

    for (const col of collections) {
      const count = await mongoose.connection.db
        .collection(col.name)
        .countDocuments();
      console.log(`  ${col.name}: ${count} documents`);

      // If this collection has documents, show a sample
      if (count > 0) {
        const sample = await mongoose.connection.db
          .collection(col.name)
          .findOne();
        if (
          col.name.toLowerCase().includes('fraud') ||
          col.name.toLowerCase().includes('report')
        ) {
          console.log(`  📄 Sample from ${col.name}:`, Object.keys(sample));
        }
      }
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkDB();
