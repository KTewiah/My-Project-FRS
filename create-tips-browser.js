// Browser console script to add initial tips via API
// Open browser console on admin/tips page and run this script

const initialTips = [
  {
    title: 'Verify Online Sellers',
    description:
      'Always verify the legitimacy of online sellers before making purchases.',
    category: 'online',
    details: [
      'Check seller reviews and ratings',
      'Verify contact information and physical address',
      'Use secure payment methods',
      'Be wary of deals that seem too good to be true',
      'Research the company online',
      'Look for SSL certificates on websites',
    ],
    icon: 'fas fa-shield-alt',
    priority: 'high',
    tags: 'online,shopping,verification,security',
  },
  {
    title: 'Phone Scam Protection',
    description:
      'Learn how to identify and avoid phone scams and fraudulent calls.',
    category: 'phone',
    details: [
      'Never give personal information over unsolicited calls',
      'Verify caller identity independently',
      'Hang up on suspicious calls immediately',
      'Report scam numbers to authorities',
      'Be cautious of urgent or threatening language',
      'Do not provide banking details over the phone',
    ],
    icon: 'fas fa-phone-slash',
    priority: 'high',
    tags: 'phone,calls,verification,personal-info',
  },
  {
    title: 'Mobile Money Security',
    description: 'Safe practices for mobile money transactions.',
    category: 'mobile',
    details: [
      'Use official mobile money apps only',
      'Never share your mobile money PIN',
      'Verify recipient details before sending money',
      'Keep transaction records',
      'Report unauthorized transactions immediately',
      'Use trusted agents for cash transactions',
    ],
    icon: 'fas fa-mobile-alt',
    priority: 'high',
    tags: 'mobile-money,PIN,transactions,agents',
  },
];

async function createTipsViaAPI() {
  const adminAuth = localStorage.getItem('adminAuth');

  if (!adminAuth) {
    console.error(
      'No admin authentication found. Please login as admin first.'
    );
    return;
  }

  console.log('Creating tips via API...');

  for (let i = 0; i < initialTips.length; i++) {
    const tip = initialTips[i];

    try {
      const response = await fetch('/api/tips', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Auth': adminAuth,
        },
        body: JSON.stringify(tip),
      });

      const result = await response.json();

      if (response.ok) {
        console.log(`✅ Created tip ${i + 1}: "${tip.title}"`);
      } else {
        console.error(`❌ Failed to create tip ${i + 1}: ${result.message}`);
      }
    } catch (error) {
      console.error(`❌ Error creating tip ${i + 1}: ${error.message}`);
    }
  }

  console.log('✅ Finished creating tips. Refresh the page to see them.');
}

// Instructions
console.log(`
📝 Instructions:
1. Make sure you're logged in as admin
2. Run: createTipsViaAPI()
3. Wait for the tips to be created
4. Refresh the page to see the new tips

Run this command: createTipsViaAPI()
`);

// Make function available globally
window.createTipsViaAPI = createTipsViaAPI;
