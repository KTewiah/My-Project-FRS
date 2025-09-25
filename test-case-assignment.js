// Quick test to check if case assignment will work
import { connectToDatabase } from './src/lib/mongodb.js';

async function testCaseAssignment() {
  try {
    console.log('🔍 Testing case assignment functionality...');

    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    // Check total reports
    const totalReports = await reportsCollection.countDocuments();
    console.log(`📊 Total reports in database: ${totalReports}`);

    // Check reports without assignedTo field
    const reportsWithoutAssigned = await reportsCollection.countDocuments({
      assignedTo: { $exists: false },
    });
    console.log(
      `📋 Reports without assignedTo field: ${reportsWithoutAssigned}`
    );

    // Check reports with assignedTo: null
    const unassignedReports = await reportsCollection.countDocuments({
      assignedTo: null,
    });
    console.log(`🔓 Reports with assignedTo: null: ${unassignedReports}`);

    // Check reports with any assignedTo value
    const assignedReports = await reportsCollection.countDocuments({
      assignedTo: { $ne: null, $exists: true },
    });
    console.log(`🔒 Reports already assigned: ${assignedReports}`);

    // Test the exact query used by the API
    const availableForAssignment = await reportsCollection.countDocuments({
      $or: [{ assignedTo: null }, { assignedTo: { $exists: false } }],
    });
    console.log(
      `✅ Reports available for assignment: ${availableForAssignment}`
    );

    // Show sample of available reports
    const sampleReports = await reportsCollection
      .find({
        $or: [{ assignedTo: null }, { assignedTo: { $exists: false } }],
      })
      .limit(3)
      .project({
        _id: 1,
        fraudType: 1,
        reporterName: 1,
        status: 1,
        assignedTo: 1,
        createdAt: 1,
      })
      .toArray();

    console.log('\n📝 Sample unassigned reports:');
    sampleReports.forEach((report, index) => {
      console.log(`  ${index + 1}. ID: ${report._id}`);
      console.log(`     Type: ${report.fraudType}`);
      console.log(`     Status: ${report.status}`);
      console.log(`     Assigned To: ${report.assignedTo}`);
      console.log('');
    });

    if (availableForAssignment > 0) {
      console.log('🎉 Case assignment should work! Reports are available.');
    } else {
      console.log(
        '⚠️  No reports available for assignment. Creating sample...'
      );

      // Create a sample report for testing
      const sampleReport = {
        fraudType: 'Online Fraud',
        reporterName: 'Test User',
        reporterEmail: 'test@example.com',
        region: 'Greater Accra',
        incidentDate: new Date(),
        description: 'Test fraud report for case assignment',
        status: 'pending',
        assignedTo: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const result = await reportsCollection.insertOne(sampleReport);
      console.log(`✅ Created sample report with ID: ${result.insertedId}`);
    }
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testCaseAssignment();
