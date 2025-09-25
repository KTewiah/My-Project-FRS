// Quick test for analytics API
import { connectToDatabase } from './src/lib/database.js';
import { FraudReport } from './src/models/mongoose-schemas.js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function quickTest() {
  try {
    console.log('🔍 Direct database check...');
    await connectToDatabase();

    // Count all reports
    const totalCount = await FraudReport.countDocuments();
    console.log('📊 Total reports in database:', totalCount);

    // Get fraud types aggregation
    const fraudTypes = await FraudReport.aggregate([
      {
        $group: {
          _id: '$fraudType',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);

    console.log('🎯 Top fraud types from database:');
    fraudTypes.forEach((type, i) => {
      console.log(`  ${i + 1}. ${type._id}: ${type.count} reports`);
    });

    console.log('\n🌐 Now testing API endpoint...');

    // Test the API endpoint
    const response = await fetch('http://localhost:3000/api/analytics/public');
    if (response.ok) {
      const data = await response.json();
      console.log('✅ API Response:');
      console.log('  Total Reports:', data.data.totalReports);
      console.log('  Fraud Types:', data.data.fraudTypes.length);
      console.log('  API Fraud Types:');
      data.data.fraudTypes.slice(0, 3).forEach((type, i) => {
        console.log(`    ${i + 1}. ${type.type}: ${type.count} reports`);
      });
    } else {
      console.log('❌ API failed:', response.status, response.statusText);
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

quickTest();
