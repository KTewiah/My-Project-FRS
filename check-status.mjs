import { connectToDatabase } from './src/lib/mongodb.js';

async function checkReportStatuses() {
  try {
    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    console.log('Checking all report statuses...');
    const statuses = await reportsCollection
      .aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ])
      .toArray();

    console.log('Report statuses in database:');
    statuses.forEach((status) => {
      console.log(`- ${status._id}: ${status.count} reports`);
    });

    // Get total count
    const total = await reportsCollection.countDocuments({});
    console.log(`\nTotal reports: ${total}`);

    // Check how many have verified/closed status
    const verifiedClosed = await reportsCollection.countDocuments({
      status: { $in: ['verified', 'closed'] },
    });
    console.log(`Reports with verified/closed status: ${verifiedClosed}`);

    // Check sample reports to see what dates they have
    const sampleReports = await reportsCollection.find({}).limit(3).toArray();
    console.log('\nSample reports:');
    sampleReports.forEach((report, index) => {
      console.log(
        `${index + 1}. Status: ${report.status}, Date: ${
          report.incidentDate || report.dateReported || 'No date'
        }`
      );
    });

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkReportStatuses();
