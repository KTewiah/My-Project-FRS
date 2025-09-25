// Simple script to check reporter fields using built-in Node.js http module
import http from 'http';

async function checkReporterFields() {
  console.log('🔍 Checking reporter fields in fraud reports...\n');

  return new Promise((resolve, reject) => {
    const req = http.get('http://localhost:3003/api/reports', (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          if (res.statusCode !== 200) {
            throw new Error(
              `API request failed: ${res.statusCode} ${res.statusMessage}`
            );
          }

          const response = JSON.parse(data);
          const reports = response.data || response; // Handle nested response
          console.log(`📊 Found ${reports.length} reports in database\n`);

          if (reports.length === 0) {
            console.log('❌ No reports found in database');
            resolve();
            return;
          }

          // Check the first few reports for their structure
          reports.slice(0, 3).forEach((report, index) => {
            console.log(`📋 Report ${index + 1}:`);
            console.log(`   ID: ${report._id || report.id || 'N/A'}`);
            console.log(`   Type: ${report.incidentType || 'N/A'}`);
            console.log(`   Amount: ${report.amount || 'N/A'}`);
            console.log(`   Region: ${report.region || 'N/A'}`);
            console.log(`   Date: ${report.createdAt || report.date || 'N/A'}`);
            console.log('   Reporter Info:');
            console.log(
              `     - reporterName: "${report.reporterName || 'MISSING'}"`
            );
            console.log(
              `     - reporterEmail: "${report.reporterEmail || 'MISSING'}"`
            );
            console.log(
              `     - reporterPhone: "${report.reporterPhone || 'MISSING'}"`
            );

            // Check if data is in nested format
            if (report.reporterInfo) {
              console.log('   Alternative Reporter Info (nested):');
              console.log(
                `     - reporterInfo.name: "${
                  report.reporterInfo.name || 'MISSING'
                }"`
              );
              console.log(
                `     - reporterInfo.email: "${
                  report.reporterInfo.email || 'MISSING'
                }"`
              );
              console.log(
                `     - reporterInfo.phone: "${
                  report.reporterInfo.phone || 'MISSING'
                }"`
              );
            }

            console.log(`   All fields: ${Object.keys(report).join(', ')}\n`);
          });

          // Summary statistics
          const reporterNameCount = reports.filter(
            (r) => r.reporterName && r.reporterName.trim()
          ).length;
          const reporterEmailCount = reports.filter(
            (r) => r.reporterEmail && r.reporterEmail.trim()
          ).length;
          const reporterPhoneCount = reports.filter(
            (r) => r.reporterPhone && r.reporterPhone.trim()
          ).length;
          const nestedReporterCount = reports.filter(
            (r) => r.reporterInfo && r.reporterInfo.name
          ).length;

          console.log('📈 Summary:');
          console.log(
            `   Reports with reporterName: ${reporterNameCount}/${reports.length}`
          );
          console.log(
            `   Reports with reporterEmail: ${reporterEmailCount}/${reports.length}`
          );
          console.log(
            `   Reports with reporterPhone: ${reporterPhoneCount}/${reports.length}`
          );
          console.log(
            `   Reports with nested reporterInfo: ${nestedReporterCount}/${reports.length}`
          );

          if (reporterNameCount === 0 && nestedReporterCount > 0) {
            console.log(
              '\n🔧 Issue identified: Data is in nested format but API expects flat format'
            );
            console.log(
              '   Solution: Need to flatten the reporterInfo structure'
            );
          } else if (reporterNameCount === 0 && nestedReporterCount === 0) {
            console.log(
              '\n❌ Issue identified: No reporter information found in any format'
            );
            console.log(
              '   Solution: Reporter data is completely missing from database'
            );
          } else if (reporterNameCount > 0) {
            console.log('\n✅ Reporter data found in correct flat format');
            console.log('   Issue may be in frontend display logic');
          }

          resolve();
        } catch (error) {
          console.error('❌ Error parsing API response:', error.message);
          console.log('Raw response:', data);
          reject(error);
        }
      });
    });

    req.on('error', (error) => {
      console.error('❌ Error making API request:', error.message);

      if (error.code === 'ECONNREFUSED') {
        console.log(
          '\n💡 The Next.js server might not be running on port 3003'
        );
        console.log(
          '   Please ensure the development server is started with "npm run dev"'
        );
      }
      reject(error);
    });

    req.setTimeout(10000, () => {
      console.log('❌ Request timeout - API took too long to respond');
      req.destroy();
      reject(new Error('Request timeout'));
    });
  });
}

async function main() {
  try {
    await checkReporterFields();
  } catch (error) {
    console.error('Script failed:', error.message);
    process.exit(1);
  }
}

main();
