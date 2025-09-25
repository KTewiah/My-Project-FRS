const { MongoClient } = require('mongodb');
require('dotenv').config({ path: '.env.local' });

// Try both local and Atlas connections
const LOCAL_URI = 'mongodb://localhost:27017/fraud_reporting_local';
const ATLAS_URI = process.env.MONGODB_URI;

async function checkDatabase(uri, dbName, label) {
  let client;

  try {
    console.log(`\n🔌 Connecting to ${label}...`);
    console.log(`URI: ${uri.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@')}`); // Hide credentials

    client = new MongoClient(uri);
    await client.connect();
    console.log(`✅ Connected to ${label}`);

    const db = client.db(dbName);

    // List all collections
    const collections = await db.listCollections().toArray();
    console.log(`\n📊 Collections in ${label}:`);

    if (collections.length === 0) {
      console.log('   No collections found');
      return;
    }

    for (const collection of collections) {
      const collectionName = collection.name;
      const count = await db.collection(collectionName).countDocuments();
      console.log(`   - ${collectionName}: ${count} documents`);
    }

    // Check specific collections we care about
    const adminCollection = db.collection('admins');
    const reportsCollection = db.collection('fraud_reports');

    // Check admins
    const adminCount = await adminCollection.countDocuments();
    if (adminCount > 0) {
      console.log(`\n👤 Admin users in ${label}:`);
      const admins = await adminCollection
        .find({}, { projection: { password: 0 } })
        .toArray();
      admins.forEach((admin) => {
        console.log(
          `   - ${admin.email} (${admin.role}) - Active: ${admin.isActive}`
        );
      });
    }

    // Check fraud reports
    const reportsCount = await reportsCollection.countDocuments();
    if (reportsCount > 0) {
      console.log(`\n📋 Fraud reports in ${label}:`);
      const reports = await reportsCollection.find({}).limit(5).toArray();
      reports.forEach((report, i) => {
        console.log(
          `   ${i + 1}. ${report.fraudType} - ${report.region} (${
            report.status
          })`
        );
      });
      if (reportsCount > 5) {
        console.log(`   ... and ${reportsCount - 5} more reports`);
      }
    }

    return true;
  } catch (error) {
    console.log(`❌ Cannot connect to ${label}:`, error.message);
    return false;
  } finally {
    if (client) {
      await client.close();
    }
  }
}

async function main() {
  console.log('🔍 Checking MongoDB databases for data...\n');

  // Check local MongoDB first
  const localConnected = await checkDatabase(
    LOCAL_URI,
    'fraud_reporting_local',
    'Local MongoDB'
  );

  // Check Atlas MongoDB
  const atlasConnected = await checkDatabase(
    ATLAS_URI,
    'fraud_reporting',
    'MongoDB Atlas'
  );

  console.log('\n📋 Summary:');
  console.log(
    `Local MongoDB: ${localConnected ? '✅ Available' : '❌ Not available'}`
  );
  console.log(
    `MongoDB Atlas: ${atlasConnected ? '✅ Available' : '❌ Not available'}`
  );

  if (!localConnected && !atlasConnected) {
    console.log('\n⚠️ No databases available. You need to:');
    console.log('1. Start local MongoDB, OR');
    console.log('2. Use MongoDB Atlas connection');
  } else if (localConnected) {
    console.log('\n💡 To use local MongoDB, ensure .env.local has:');
    console.log('MONGODB_URI=mongodb://localhost:27017/fraud_reporting_local');
  } else if (atlasConnected) {
    console.log('\n💡 Currently using MongoDB Atlas');
  }
}

main();
