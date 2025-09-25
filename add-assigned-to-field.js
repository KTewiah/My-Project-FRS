// STUDY NOTE: Database migration script to add assignedTo field to existing reports
// Run this once to ensure all existing reports have the assignedTo field

import { connectToDatabase } from './src/lib/mongodb.js';

async function addAssignedToField() {
  try {
    console.log(
      '🔄 Starting migration to add assignedTo field to existing reports...'
    );

    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    // Find reports without assignedTo field
    const reportsWithoutAssignedTo = await reportsCollection.countDocuments({
      assignedTo: { $exists: false },
    });

    console.log(
      `📊 Found ${reportsWithoutAssignedTo} reports without assignedTo field`
    );

    if (reportsWithoutAssignedTo > 0) {
      // Update all reports without assignedTo field to have assignedTo: null
      const updateResult = await reportsCollection.updateMany(
        { assignedTo: { $exists: false } },
        {
          $set: {
            assignedTo: null,
            updatedAt: new Date(),
          },
        }
      );

      console.log(
        `✅ Updated ${updateResult.modifiedCount} reports with assignedTo: null`
      );
    } else {
      console.log('✅ All reports already have assignedTo field');
    }

    // Check total reports now available for assignment
    const unassignedReports = await reportsCollection.countDocuments({
      $or: [{ assignedTo: null }, { assignedTo: { $exists: false } }],
    });

    console.log(
      `📝 Total unassigned reports available for assignment: ${unassignedReports}`
    );

    // Show sample of unassigned reports
    const sampleReports = await reportsCollection
      .find({
        $or: [{ assignedTo: null }, { assignedTo: { $exists: false } }],
      })
      .limit(5)
      .project({
        _id: 1,
        fraudType: 1,
        reporterName: 1,
        region: 1,
        status: 1,
        assignedTo: 1,
        createdAt: 1,
      })
      .toArray();

    console.log('📋 Sample unassigned reports:');
    sampleReports.forEach((report, index) => {
      console.log(`  ${index + 1}. ID: ${report._id}`);
      console.log(`     Type: ${report.fraudType}`);
      console.log(`     Reporter: ${report.reporterName || 'Anonymous'}`);
      console.log(`     Region: ${report.region}`);
      console.log(`     Status: ${report.status}`);
      console.log(`     Assigned To: ${report.assignedTo}`);
      console.log(`     Created: ${report.createdAt?.toLocaleDateString()}`);
      console.log('');
    });

    console.log('🎉 Migration completed successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error);
  }
}

// Run the migration
addAssignedToField();
