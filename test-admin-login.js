// Test admin login functionality
const testCredentials = {
  email: 'larteylx8@gmail.com',
  password: 'andsowhat?',
};

// Test the admin API endpoint directly
fetch('http://localhost:3001/api/admin/login', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(testCredentials),
})
  .then((response) => response.json())
  .then((data) => {
    console.log('API Response:', data);

    if (data.success && ['admin', 'superadmin'].includes(data.user.role)) {
      console.log(
        '✅ Authentication successful - Admin/SuperAdmin role confirmed'
      );
      console.log('User:', data.user);
      console.log('Token:', data.token ? 'Present' : 'Missing');
    } else if (
      data.success &&
      !['admin', 'superadmin'].includes(data.user.role)
    ) {
      console.log(
        '❌ Authentication successful but not admin/superadmin role:',
        data.user.role
      );
    } else {
      console.log('❌ Authentication failed:', data.message);
    }
  })
  .catch((error) => {
    console.error('❌ Request failed:', error);
  });
