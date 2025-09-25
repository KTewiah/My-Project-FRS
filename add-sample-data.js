const { MongoClient } = require('mongodb');

const MONGODB_URI = 'mongodb://localhost:27017';
const DB_NAME = 'fraud_reporting_local';

async function addSampleData() {
  let client;

  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    console.log('✅ Connected to MongoDB');

    const db = client.db(DB_NAME);
    const collection = db.collection('fraud_reports');

    // Clear existing data
    await collection.deleteMany({});
    console.log('🧹 Cleared existing data');

    const sampleReports = [
      {
        reportNumber: 'FR000001',
        fraudType: 'Mobile Money Fraud',
        region: 'Greater Accra',
        status: 'pending',
        estimatedLoss: 500,
        createdAt: new Date('2025-01-15'),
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
        createdAt: new Date('2025-01-20'),
        reporterInfo: {
          name: 'Jane Smith',
          email: 'jane@test.com',
        },
      },
      {
        reportNumber: 'FR000003',
        fraudType: 'Mobile Money Fraud',
        region: 'Western',
        status: 'pending',
        estimatedLoss: 800,
        createdAt: new Date('2025-01-25'),
        reporterInfo: {
          name: 'Bob Wilson',
          email: 'bob@test.com',
        },
      },
    ];

    const result = await collection.insertMany(sampleReports);
    console.log(`✅ Added ${result.insertedCount} sample reports`);

    // Verify the data
    const count = await collection.countDocuments();
    console.log(`📊 Total reports in database: ${count}`);

    const reports = await collection.find({}).toArray();
    console.log('Sample reports:');
    reports.forEach((report, index) => {
      console.log(
        `${index + 1}. ${report.fraudType} - ${report.region} (${
          report.status
        })`
      );
    });
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (client) {
      await client.close();
    }
  }
}

addSampleData();
