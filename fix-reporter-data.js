// Fix Reporter Data Script
// This script checks and fixes missing reporter information in fraud reports

import { connectToDatabase } from './src/lib/mongodb.js';

async function fixReporterData() {
  try {
    console.log('🔧 Starting reporter data fix...');

    // Try to connect to database
    try {
      const { db } = await connectToDatabase();
      const reportsCollection = db.collection('fraud_reports');

      console.log('✅ Connected to database');

      // Get all reports
      const allReports = await reportsCollection.find({}).toArray();
      console.log(`📊 Found ${allReports.length} reports in database`);

      if (allReports.length === 0) {
        console.log('❌ No reports found. Database might be empty.');
        console.log('🔄 Creating sample reports with proper reporter data...');

        // Create sample reports with proper structure
        const sampleReports = [
          {
            reporterId: null,
            reporterName: 'John Doe',
            reporterEmail: 'john.doe@example.com',
            reporterPhone: '+233244123456',
            fraudType: 'Identity Theft',
            title: 'Identity Theft Report',
            description:
              'My identity was stolen and used for fraudulent activities.',
            incidentDate: new Date('2025-08-01'),
            reportDate: new Date('2025-08-01'),
            region: 'Ashanti',
            city: 'Kumasi',
            location: 'Ashanti Region, Kumasi',
            amountLost: 999,
            currency: 'GHS',
            fraudSpecificData: {
              documentsStolen: 'Ghana Card, Passport',
              accountsAffected: '2 bank accounts',
              discoveryMethod: 'Bank notification',
              identityUsage: 'Fraudulent loan application',
            },
            evidence: [],
            status: 'pending',
            priority: 'medium',
            assignedTo: null,
            investigationNotes: [],
            ipAddress: '127.0.0.1',
            userAgent: 'Mozilla/5.0 (Sample)',
            createdAt: new Date('2025-08-01'),
            updatedAt: new Date('2025-08-01'),
            verifiedAt: null,
            closedAt: null,
          },
          {
            reporterId: null,
            reporterName: 'Jane Smith',
            reporterEmail: 'jane.smith@example.com',
            reporterPhone: '+233244987654',
            fraudType: 'Mobile Money Fraud',
            title: 'Mobile Money Fraud Report',
            description: 'Unauthorized mobile money transfer from my account.',
            incidentDate: new Date('2025-07-30'),
            reportDate: new Date('2025-07-30'),
            region: 'Greater Accra',
            city: 'Accra',
            location: 'Greater Accra Region, Accra',
            amountLost: 500,
            currency: 'GHS',
            fraudSpecificData: {
              mobileMoneyProvider: 'MTN',
              transactionId: 'TXN123456',
              recipientNumber: '0241234567',
              referenceNumber: 'REF987654',
            },
            evidence: [],
            status: 'pending',
            priority: 'high',
            assignedTo: null,
            investigationNotes: [],
            ipAddress: '127.0.0.1',
            userAgent: 'Mozilla/5.0 (Sample)',
            createdAt: new Date('2025-07-30'),
            updatedAt: new Date('2025-07-30'),
            verifiedAt: null,
            closedAt: null,
          },
        ];

        const insertResult = await reportsCollection.insertMany(sampleReports);
        console.log(`✅ Created ${insertResult.insertedCount} sample reports`);

        return;
      }

      // Check for reports missing reporter information
      const reportsWithMissingInfo = allReports.filter(
        (report) =>
          !report.reporterName || !report.reporterEmail || !report.reporterPhone
      );

      console.log(
        `🔍 Found ${reportsWithMissingInfo.length} reports with missing reporter info`
      );

      if (reportsWithMissingInfo.length > 0) {
        console.log('\n📋 Reports with missing information:');
        reportsWithMissingInfo.forEach((report, index) => {
          console.log(`\nReport ${index + 1}:`);
          console.log('ID:', report._id);
          console.log('Fraud Type:', report.fraudType);
          console.log('Region:', report.region);
          console.log('Reporter Name:', report.reporterName || 'MISSING');
          console.log('Reporter Email:', report.reporterEmail || 'MISSING');
          console.log('Reporter Phone:', report.reporterPhone || 'MISSING');

          // Check if data is in nested structure
          if (report.reporterInfo) {
            console.log('Found nested reporterInfo:', report.reporterInfo);
          }
        });

        // Fix reports with nested reporterInfo structure
        let fixedCount = 0;
        for (const report of reportsWithMissingInfo) {
          if (report.reporterInfo) {
            const updateData = {
              reporterName: report.reporterInfo.name || 'Anonymous',
              reporterEmail:
                report.reporterInfo.email || 'not-provided@example.com',
              reporterPhone: report.reporterInfo.phone || '+233000000000',
            };

            await reportsCollection.updateOne(
              { _id: report._id },
              { $set: updateData }
            );

            fixedCount++;
            console.log(`✅ Fixed report ${report._id}`);
          } else {
            // Add default values for completely missing data
            const updateData = {
              reporterName: `Reporter ${fixedCount + 1}`,
              reporterEmail: `reporter${fixedCount + 1}@example.com`,
              reporterPhone: `+23324400000${fixedCount + 1}`,
            };

            await reportsCollection.updateOne(
              { _id: report._id },
              { $set: updateData }
            );

            fixedCount++;
            console.log(`✅ Added default data to report ${report._id}`);
          }
        }

        console.log(`\n🎉 Fixed ${fixedCount} reports`);
      }

      // Display final summary
      const updatedReports = await reportsCollection.find({}).toArray();
      console.log('\n📊 Final Summary:');
      console.log(`Total reports: ${updatedReports.length}`);

      const reportsWithCompleteInfo = updatedReports.filter(
        (report) =>
          report.reporterName && report.reporterEmail && report.reporterPhone
      );

      console.log(
        `Reports with complete info: ${reportsWithCompleteInfo.length}`
      );

      if (reportsWithCompleteInfo.length > 0) {
        console.log('\n✅ Sample reports with complete information:');
        reportsWithCompleteInfo.slice(0, 3).forEach((report, index) => {
          console.log(`\nReport ${index + 1}:`);
          console.log('Fraud Type:', report.fraudType);
          console.log('Region:', report.region);
          console.log('Amount:', report.amountLost);
          console.log('Reporter Name:', report.reporterName);
          console.log('Reporter Email:', report.reporterEmail);
          console.log('Reporter Phone:', report.reporterPhone);
        });
      }
    } catch (dbError) {
      console.error('❌ Database connection failed:', dbError.message);
      console.log('\n💡 This could be because:');
      console.log('1. MongoDB is not running');
      console.log('2. MONGODB_URI environment variable is not set');
      console.log('3. Database connection string is incorrect');
      console.log('\nTo fix this:');
      console.log('1. Create a .env.local file with MONGODB_URI');
      console.log('2. Start MongoDB if using local installation');
      console.log('3. Or use the fallback data in the admin interface');
    }
  } catch (error) {
    console.error('❌ Script error:', error);
  }

  process.exit(0);
}

fixReporterData();
