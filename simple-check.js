// Simple investigators check using the same connection as the app
import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';

dotenv.config({ path: '.env.local' });

async function main() {
  const uri = process.env.MONGODB_URI;
  console.log('🔗 Connecting to MongoDB...');
  console.log('URI configured:', uri ? 'Yes' : 'No');

  if (!uri) {
    console.error('❌ MONGODB_URI not found in environment variables');
    return;
  }

  try {
    const client = new MongoClient(uri);
    await client.connect();
    console.log('✅ Connected successfully');

    const db = client.db('fraud_reporting');

    // Check users collection for investigators
    const investigators = await db
      .collection('users')
      .find({
        role: 'investigator',
      })
      .toArray();

    console.log(
      `\n📊 Found ${investigators.length} investigators in 'users' collection:`
    );
    investigators.forEach((inv, index) => {
      console.log(`${index + 1}. Email: ${inv.email}`);
      console.log(`   Name: ${inv.firstName} ${inv.lastName}`);
      console.log(`   Active: ${inv.isActive}`);
      console.log(`   Created: ${inv.createdAt}`);
      console.log(`   Temporary Password: ${inv.temporaryPassword || false}`);
      console.log('   ---');
    });

    // Also check admins collection just in case
    const adminInvestigators = await db
      .collection('admins')
      .find({
        role: 'investigator',
      })
      .toArray();

    console.log(
      `\n📊 Found ${adminInvestigators.length} investigators in 'admins' collection:`
    );
    adminInvestigators.forEach((inv, index) => {
      console.log(`${index + 1}. Email: ${inv.email}`);
      console.log(`   Name: ${inv.name}`);
      console.log(`   Active: ${inv.isActive}`);
      console.log(`   Created: ${inv.createdAt}`);
      console.log('   ---');
    });

    console.log(
      `\n🎯 TOTAL INVESTIGATORS: ${
        investigators.length + adminInvestigators.length
      }`
    );

    await client.close();
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

main();
