import fetch from 'node-fetch';

async function testInvestigatorsAPI() {
  try {
    // Create superadmin auth header
    const superAdminAuth = {
      user: {
        userId: '68933c5929f4cb7c1a5da2fd',
        email: 'larteylx8@gmail.com',
        role: 'superadmin',
        name: 'System Administrator',
      },
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    };

    console.log('🔍 Testing investigators API endpoint...');

    const response = await fetch(
      'http://localhost:3004/api/admin/users?role=investigator&status=active&limit=50',
      {
        method: 'GET',
        headers: {
          'x-admin-auth': JSON.stringify(superAdminAuth),
          'Content-Type': 'application/json',
        },
      }
    );

    console.log('📊 Response Status:', response.status);
    const data = await response.json();

    if (data.success) {
      console.log('✅ API Success!');
      console.log('📋 Total investigators returned:', data.data.users.length);
      console.log(
        '📈 Stats from API:',
        JSON.stringify(data.data.stats, null, 2)
      );
      console.log('\n👥 Investigators returned by API:');
      data.data.users.forEach((user, index) => {
        console.log(
          `${index + 1}. ${user.firstName} ${user.lastName} (${user.email})`
        );
        console.log(`   - Role: ${user.role}`);
        console.log(`   - Active: ${user.isActive}`);
        console.log(`   - Created: ${user.createdAt}`);
        console.log('   ---');
      });
    } else {
      console.log('❌ API Error:', data.message);
    }
  } catch (error) {
    console.error('❌ Request failed:', error.message);
  }
}

testInvestigatorsAPI();
