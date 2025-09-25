// Quick database check for assignedTo field
import { connectToDatabase } from './src/lib/mongodb.js';

async function checkReports() {
  try {
    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    console.log('🔍 Checking reports status...');

    // Check total reports
    const total = await reportsCollection.countDocuments();
    console.log(`📊 Total reports: ${total}`);

    // Check reports without assignedTo field
    const noAssignedTo = await reportsCollection.countDocuments({
      assignedTo: { $exists: false },
    });
    console.log(`❌ Reports missing assignedTo field: ${noAssignedTo}`);

    // Check reports with assignedTo: null
    const nullAssigned = await reportsCollection.countDocuments({
      assignedTo: null,
    });
    console.log(`⚪ Reports with assignedTo: null: ${nullAssigned}`);

    // Check reports with actual assignments
    const assigned = await reportsCollection.countDocuments({
      assignedTo: { $ne: null, $exists: true },
    });
    console.log(`✅ Reports already assigned: ${assigned}`);

    // Update all reports without assignedTo field
    if (noAssignedTo > 0) {
      console.log('\n🔧 Fixing reports without assignedTo field...');
      const updateResult = await reportsCollection.updateMany(
        { assignedTo: { $exists: false } },
        { $set: { assignedTo: null, updatedAt: new Date() } }
      );
      console.log(`✅ Fixed ${updateResult.modifiedCount} reports`);
    }

    // Test the exact API query
    const availableReports = await reportsCollection.countDocuments({
      $or: [{ assignedTo: null }, { assignedTo: { $exists: false } }],
    });
    console.log(`\n🎯 Available for assignment: ${availableReports}`);

    // Show sample reports
    const samples = await reportsCollection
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
      })
      .toArray();

    console.log('\n📋 Sample available reports:');
    samples.forEach((report, i) => {
      console.log(`  ${i + 1}. ID: ${report._id}`);
      console.log(`     Type: ${report.fraudType}`);
      console.log(`     Reporter: ${report.reporterName || 'Anonymous'}`);
      console.log(`     Status: ${report.status}`);
      console.log(`     AssignedTo: ${report.assignedTo}`);
    });
  } catch (error) {
    console.error('❌ Error:', error);
  }
  process.exit(0);
}

checkReports();
