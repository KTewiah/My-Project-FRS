// Quick test to check reporter fields in existing reports
// Since MongoDB is already connected in the Next.js app, let's make a direct API call

import fetch from 'node-fetch';

async function checkReporterFields() {
  console.log('🔍 Checking reporter fields in fraud reports...\n');

  try {
    // Make a request to the running Next.js API
    const response = await fetch('http://localhost:3003/api/reports');

    if (!response.ok) {
      throw new Error(
        `API request failed: ${response.status} ${response.statusText}`
      );
    }

    const reports = await response.json();
    console.log(`📊 Found ${reports.length} reports in database\n`);

    if (reports.length === 0) {
      console.log('❌ No reports found in database');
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
      console.log(`     - reporterName: "${report.reporterName || 'MISSING'}"`);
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
          `     - reporterInfo.name: "${report.reporterInfo.name || 'MISSING'}"`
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
      console.log('   Solution: Need to flatten the reporterInfo structure');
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
  } catch (error) {
    console.error('❌ Error checking reporter fields:', error.message);

    if (error.message.includes('ECONNREFUSED')) {
      console.log('\n💡 The Next.js server might not be running on port 3003');
      console.log(
        '   Please ensure the development server is started with "npm run dev"'
      );
    }
  }
}

// Install node-fetch if not available
async function ensureFetch() {
  try {
    // Try to use fetch (available in Node 18+)
    if (typeof fetch !== 'undefined') {
      return true;
    }
    console.log('📦 Installing node-fetch for API requests...');
    const { execSync } = await import('child_process');
    try {
      execSync.execSync('npm install node-fetch', { stdio: 'inherit' });
      return true;
    } catch (installError) {
      console.log(
        '⚠️  Could not install node-fetch, using alternative method...'
      );
      return false;
    }
  } catch (e) {
    console.log('⚠️  Fetch not available, trying to install...');
    return false;
  }
}

async function main() {
  const hasFetch = await ensureFetch();
  if (hasFetch) {
    await checkReporterFields();
  } else {
    console.log(
      '❌ Cannot make API request without fetch. Please install node-fetch manually:'
    );
    console.log('   npm install node-fetch');
  }
}

main().catch(console.error);
