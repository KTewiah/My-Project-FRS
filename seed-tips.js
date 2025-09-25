// Script to seed initial safety tips data
// Run this script to populate the database with default tips

import { MongoClient } from 'mongodb';

const uri =
  process.env.MONGODB_URI ||
  'mongodb+srv://admin:andsowhat@cluster0.inq2kts.mongodb.net/fraud_reporting?retryWrites=true&w=majority&appName=Cluster0';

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
    tags: ['online', 'shopping', 'verification', 'security'],
    isActive: true,
    views: 0,
    likes: 0,
    author: {
      email: 'system@admin.com',
      name: 'System Admin',
      id: 'system_seed',
    },
    createdAt: new Date(),
    updatedAt: new Date(),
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
    tags: ['phone', 'calls', 'verification', 'personal-info'],
    isActive: true,
    views: 0,
    likes: 0,
    author: {
      email: 'system@admin.com',
      name: 'System Admin',
      id: 'system_seed',
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    title: 'Secure Banking Practices',
    description: 'Protect your financial information and banking details.',
    category: 'banking',
    details: [
      'Use official banking apps and websites only',
      'Enable two-factor authentication',
      'Monitor your accounts regularly',
      'Never share banking credentials',
      'Log out completely after online banking',
      'Report unauthorized transactions immediately',
    ],
    icon: 'fas fa-university',
    priority: 'high',
    tags: ['banking', 'financial', 'credentials', 'monitoring'],
    isActive: true,
    views: 0,
    likes: 0,
    author: {
      email: 'system@admin.com',
      name: 'System Admin',
      id: 'system_seed',
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    title: 'Email Security',
    description:
      'Identify and avoid phishing emails and malicious attachments.',
    category: 'email',
    details: [
      'Check sender email addresses carefully',
      'Do not click suspicious links',
      'Verify requests independently',
      'Report phishing attempts',
      'Be cautious of urgent payment requests',
      'Scan attachments before opening',
    ],
    icon: 'fas fa-envelope-open-text',
    priority: 'medium',
    tags: ['email', 'phishing', 'links', 'attachments'],
    isActive: true,
    views: 0,
    likes: 0,
    author: {
      email: 'system@admin.com',
      name: 'System Admin',
      id: 'system_seed',
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    title: 'Social Media Safety',
    description: 'Stay safe while using social media platforms.',
    category: 'social',
    details: [
      'Keep personal information private',
      'Be cautious of friend requests from strangers',
      'Do not share location in real-time',
      'Report suspicious accounts',
      'Use privacy settings effectively',
      'Verify identity before sharing sensitive information',
    ],
    icon: 'fas fa-users',
    priority: 'medium',
    tags: ['social-media', 'privacy', 'strangers', 'location'],
    isActive: true,
    views: 0,
    likes: 0,
    author: {
      email: 'system@admin.com',
      name: 'System Admin',
      id: 'system_seed',
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    title: 'Investment Fraud Prevention',
    description: 'Avoid investment scams and fraudulent schemes.',
    category: 'investment',
    details: [
      'Research investment opportunities thoroughly',
      'Be wary of guaranteed high returns',
      'Verify credentials of financial advisors',
      'Do not invest under pressure',
      'Check with regulatory authorities',
      'Understand the risks involved',
    ],
    icon: 'fas fa-chart-line',
    priority: 'high',
    tags: ['investment', 'returns', 'advisors', 'research'],
    isActive: true,
    views: 0,
    likes: 0,
    author: {
      email: 'system@admin.com',
      name: 'System Admin',
      id: 'system_seed',
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    title: 'Land Fraud Prevention',
    description: 'Protect yourself from land and property fraud schemes.',
    category: 'land',
    details: [
      'Verify land ownership documents at the Lands Commission',
      'Conduct proper due diligence before any land purchase',
      'Use certified surveyors for land verification',
      'Ensure all transactions are done through legal channels',
      'Beware of multiple sales of the same land',
      'Check for any existing litigation on the property',
    ],
    icon: 'fas fa-home',
    priority: 'high',
    tags: ['land', 'property', 'documents', 'verification'],
    isActive: true,
    views: 0,
    likes: 0,
    author: {
      email: 'system@admin.com',
      name: 'System Admin',
      id: 'system_seed',
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    title: 'Identity Theft Protection',
    description: 'Keep your personal identity safe from fraudsters.',
    category: 'identity',
    details: [
      'Keep important documents in a secure location',
      'Monitor your credit reports regularly',
      'Shred documents containing personal information',
      'Be cautious when sharing personal details online',
      'Use strong, unique passwords for all accounts',
      'Report identity theft immediately to authorities',
    ],
    icon: 'fas fa-id-card',
    priority: 'high',
    tags: ['identity', 'documents', 'credit', 'passwords'],
    isActive: true,
    views: 0,
    likes: 0,
    author: {
      email: 'system@admin.com',
      name: 'System Admin',
      id: 'system_seed',
    },
    createdAt: new Date(),
    updatedAt: new Date(),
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
    tags: ['mobile-money', 'PIN', 'transactions', 'agents'],
    isActive: true,
    views: 0,
    likes: 0,
    author: {
      email: 'system@admin.com',
      name: 'System Admin',
      id: 'system_seed',
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    title: 'Romance Scam Awareness',
    description: 'Recognize and avoid romance scams on dating platforms.',
    category: 'romance',
    details: [
      'Be suspicious of people who declare love quickly',
      "Never send money to someone you haven't met",
      'Video chat before getting emotionally involved',
      'Watch for inconsistencies in their stories',
      'Research their photos using reverse image search',
      'Trust your instincts if something feels wrong',
    ],
    icon: 'fas fa-heart',
    priority: 'medium',
    tags: ['romance', 'dating', 'money', 'video-chat'],
    isActive: true,
    views: 0,
    likes: 0,
    author: {
      email: 'system@admin.com',
      name: 'System Admin',
      id: 'system_seed',
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

async function seedTips() {
  let client;

  try {
    console.log('Connecting to MongoDB...');
    client = new MongoClient(uri);
    await client.connect();

    const db = client.db('fraud_reporting');
    const collection = db.collection('safety_tips');

    // Check if tips already exist
    const existingCount = await collection.countDocuments();
    if (existingCount > 0) {
      console.log(`Database already has ${existingCount} tips. Skipping seed.`);
      return;
    }

    console.log('Seeding safety tips...');
    const result = await collection.insertMany(initialTips);

    console.log(`Successfully seeded ${result.insertedCount} safety tips!`);

    // Create indexes for better performance
    await collection.createIndex({ category: 1 });
    await collection.createIndex({ priority: 1 });
    await collection.createIndex({ isActive: 1 });
    await collection.createIndex({
      title: 'text',
      description: 'text',
      details: 'text',
    });

    console.log('Created database indexes for tips collection.');
  } catch (error) {
    console.error('Error seeding tips:', error);
  } finally {
    if (client) {
      await client.close();
    }
  }
}

// Run the seed function
seedTips();

export { seedTips, initialTips };
