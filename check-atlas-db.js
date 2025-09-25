const { MongoClient } = require('mongodb');
require('dotenv').config({ path: '.env.local' });

const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = process.env.MONGODB_DB || 'fraud_reporting';

async function checkDatabase() {
  let client;

  try {
    console.log('🔌 Connecting to MongoDB Atlas...');
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    console.log('✅ Connected to MongoDB Atlas');

    const db = client.db(DB_NAME);

    // Check collections
    const collections = await db.listCollections().toArray();
    console.log(
      '📊 Collections:',
      collections.map((c) => c.name)
    );

    // Check fraud_reports collection
    const reportsCollection = db.collection('fraud_reports');
    const reportsCount = await reportsCollection.countDocuments();
    console.log(`📈 Total fraud_reports: ${reportsCount}`);

    if (reportsCount > 0) {
      console.log('📋 Sample reports:');
      const sampleReports = await reportsCollection.find({}).limit(3).toArray();
      sampleReports.forEach((report, i) => {
        console.log(
          `${i + 1}. ${report.fraudType || 'Unknown'} - ${
            report.region || 'Unknown'
          } (${report.status || 'pending'})`
        );
      });
    } else {
      console.log('❌ No fraud reports found');

      // Add some sample data
      console.log('🌱 Adding sample data...');
      const sampleReports = [
        {
          reportNumber: 'FR000001',
          fraudType: 'Mobile Money Fraud',
          region: 'Greater Accra',
          status: 'pending',
          estimatedLoss: 500,
          createdAt: new Date(),
          reporterInfo: {
            name: 'John Doe',
            email: 'john@test.com',
          },
        },
        {
          reportNumber: 'FR000002',
          fraudType: 'Online Banking Fraud',
          region: 'Ashanti',
          status: 'verified',
          estimatedLoss: 1200,
          createdAt: new Date(),
          reporterInfo: {
            name: 'Jane Smith',
            email: 'jane@test.com',
          },
        },
      ];

      await reportsCollection.insertMany(sampleReports);
      console.log('✅ Sample data added');
    }

    // Check admin_users
    const adminCollection = db.collection('admin_users');
    const adminCount = await adminCollection.countDocuments();
    console.log(`👤 Admin users: ${adminCount}`);
  } catch (error) {
    console.error('❌ Database error:', error.message);
  } finally {
    if (client) {
      await client.close();
    }
  }
}

checkDatabase();
