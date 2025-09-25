import { connectToDatabase } from './src/lib/mongodb.js';

async function checkIncidentDates() {
  try {
    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    console.log('Checking incident dates in reports...');

    // Get reports with incident dates by year
    const reportsByYear = await reportsCollection
      .aggregate([
        {
          $match: {
            incidentDate: { $exists: true, $ne: null },
          },
        },
        {
          $group: {
            _id: { $year: '$incidentDate' },
            count: { $sum: 1 },
            sampleDates: { $push: '$incidentDate' },
          },
        },
        {
          $sort: { _id: 1 },
        },
      ])
      .toArray();

    console.log('\nReports by incident year:');
    reportsByYear.forEach((year) => {
      console.log(`${year._id}: ${year.count} reports`);
      console.log(
        `  Sample dates: ${year.sampleDates
          .slice(0, 3)
          .map((d) => new Date(d).toDateString())}`
      );
    });

    // Check total reports
    const totalReports = await reportsCollection.countDocuments({});
    console.log(`\nTotal reports in database: ${totalReports}`);

    // Check reports without incident dates
    const reportsWithoutIncidentDate = await reportsCollection.countDocuments({
      $or: [{ incidentDate: { $exists: false } }, { incidentDate: null }],
    });
    console.log(`Reports without incident date: ${reportsWithoutIncidentDate}`);

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkIncidentDates();
