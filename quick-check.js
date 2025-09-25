// Quick check of database reports for case assignment
import { connectToDatabase } from './src/lib/mongodb.js';

async function quickCheck() {
  try {
    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    // Count different types of reports
    const totalReports = await reportsCollection.countDocuments();
    const unassignedCount = await reportsCollection.countDocuments({
      $or: [{ assignedTo: null }, { assignedTo: { $exists: false } }],
    });

    console.log(`Total reports: ${totalReports}`);
    console.log(`Unassigned reports: ${unassignedCount}`);

    if (unassignedCount === 0 && totalReports > 0) {
      // Quick fix: set existing reports to unassigned
      const result = await reportsCollection.updateMany(
        { assignedTo: { $exists: false } },
        { $set: { assignedTo: null } }
      );
      console.log(`Fixed ${result.modifiedCount} reports for assignment`);
    }

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

quickCheck();
