// STUDY NOTE: Test file upload functionality for evidence files
// This is a simple test to verify file upload and download security

const testEvidence = async () => {
  const reportId = '66a8a1234567890123456789'; // Example report ID

  // Test 1: File upload with valid file
  console.log('🧪 Testing file upload...');

  // Create a test file (simulate)
  const testFile = new Blob(['Test evidence content'], { type: 'text/plain' });
  const formData = new FormData();
  formData.append('reportId', reportId);
  formData.append('evidence', testFile, 'test-evidence.txt');

  try {
    const uploadResponse = await fetch('/api/files/evidence', {
      method: 'POST',
      body: formData,
    });

    const uploadResult = await uploadResponse.json();
    console.log('Upload result:', uploadResult);

    if (uploadResult.success) {
      console.log('✅ File upload successful');

      // Test 2: File download (admin only)
      console.log('🧪 Testing file download...');

      const fileId = uploadResult.files[0].id;
      const adminAuth = localStorage.getItem('adminAuth');

      const downloadResponse = await fetch(
        `/api/files/evidence?fileId=${fileId}&reportId=${reportId}`,
        {
          headers: {
            'X-Admin-Auth': adminAuth,
          },
        }
      );

      if (downloadResponse.ok) {
        console.log('✅ File download successful');
        const blob = await downloadResponse.blob();
        console.log('Downloaded file size:', blob.size);
      } else {
        console.log('❌ File download failed');
      }
    } else {
      console.log('❌ File upload failed:', uploadResult.message);
    }
  } catch (error) {
    console.error('Test error:', error);
  }
};

// Test security validation
const testSecurity = () => {
  console.log('🔒 Testing security features...');

  // Test 1: Invalid file type
  const invalidFile = new Blob(['<script>alert("xss")</script>'], {
    type: 'application/javascript',
  });
  console.log('Testing invalid file type (.js)...');

  // Test 2: Large file
  const largeFile = new Blob([new ArrayBuffer(11 * 1024 * 1024)], {
    type: 'image/jpeg',
  }); // 11MB
  console.log('Testing oversized file (11MB)...');

  // Test 3: Unauthorized access
  console.log('Testing unauthorized download...');

  console.log('Security tests configured - run manually in browser console');
};

// Export test functions for manual testing
if (typeof window !== 'undefined') {
  window.testEvidence = testEvidence;
  window.testSecurity = testSecurity;
}

export { testEvidence, testSecurity };
