// Local Database Sample Data Seeder
// This script adds sample fraud reports to test the analytics functionality

import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/fraud_reporting_local';
const MONGODB_DB = process.env.MONGODB_DB || 'fraud_reporting_local';

console.log('🌱 Seeding local database with sample data...');

async function seedSampleData() {
  let client;

  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    console.log('✅ Connected to MongoDB');

    const db = client.db(MONGODB_DB);
    const reportsCollection = db.collection('reports');

    // Create sample reports for analytics testing
    const sampleReports = [
      {
        reportNumber: 'FR000001',
        userId: 'test-user-1',
        fraudType: 'mobile_money',
        title: 'Mobile Money Fraud - Unauthorized Transaction',
        description:
          'Someone made unauthorized mobile money transfer from my account',
        status: 'pending',
        priority: 'high',
        incidentDate: new Date('2025-01-15'),
        location: {
          region: 'Greater Accra',
          district: 'Accra Metropolitan',
          specificLocation: 'Osu',
        },
        estimatedLoss: 500,
        reporterInfo: {
          name: 'John Doe',
          email: 'john@test.com',
          phone: '0244123456',
        },
        evidence: [],
        createdAt: new Date('2025-01-15'),
        updatedAt: new Date('2025-01-15'),
        investigationNotes: [
          {
            id: 'note-1',
            note: 'Initial review completed. Awaiting further evidence.',
            addedAt: new Date('2025-01-16'),
            addedBy: 'John Doe',
          },
          {
            id: 'note-2',
            note: 'Contacted victim for more details.',
            addedAt: new Date('2025-01-17'),
            addedBy: 'John Doe',
          },
        ],
      },
      {
        reportNumber: 'FR000002',
        userId: 'test-user-2',
        fraudType: 'online_shopping',
        title: 'Fake Online Store Scam',
        description:
          'Paid for items that were never delivered from fake online store',
        status: 'investigating',
        priority: 'medium',
        incidentDate: new Date('2025-01-20'),
        location: {
          region: 'Ashanti',
          district: 'Kumasi Metropolitan',
          specificLocation: 'Adum',
        },
        estimatedLoss: 300,
        reporterInfo: {
          name: 'Jane Smith',
          email: 'jane@test.com',
          phone: '0244654321',
        },
        evidence: [],
        createdAt: new Date('2025-01-20'),
        updatedAt: new Date('2025-01-22'),
        investigationNotes: [
          {
            id: 'note-3',
            note: 'Verified online store is fraudulent.',
            addedAt: new Date('2025-01-21'),
            addedBy: 'Jane Smith',
          },
        ],
      },
      {
        reportNumber: 'FR000003',
        userId: 'test-user-3',
        fraudType: 'social_media',
        title: 'Investment Scam on Facebook',
        description:
          'Was promised high returns on investment through Facebook ad',
        status: 'resolved',
        priority: 'high',
        incidentDate: new Date('2025-01-10'),
        location: {
          region: 'Western',
          district: 'Sekondi-Takoradi Metropolitan',
          specificLocation: 'Takoradi',
        },
        estimatedLoss: 1000,
        reporterInfo: {
          name: 'Michael Johnson',
          email: 'michael@test.com',
          phone: '0244987654',
        },
        evidence: [],
        createdAt: new Date('2025-01-10'),
        updatedAt: new Date('2025-01-25'),
        investigationNotes: [
          {
            id: 'note-4',
            note: 'Case resolved. Funds recovered.',
            addedAt: new Date('2025-01-25'),
            addedBy: 'Michael Johnson',
          },
        ],
      },
      {
        reportNumber: 'FR000004',
        userId: 'test-user-4',
        fraudType: 'banking',
        title: 'ATM Card Cloning',
        description:
          'My ATM card was cloned and money withdrawn without my knowledge',
        status: 'pending',
        priority: 'high',
        incidentDate: new Date('2025-02-01'),
        location: {
          region: 'Greater Accra',
          district: 'Tema Metropolitan',
          specificLocation: 'Community 1',
        },
        estimatedLoss: 800,
        reporterInfo: {
          name: 'Sarah Wilson',
          email: 'sarah@test.com',
          phone: '0244111222',
        },
        evidence: [],
        createdAt: new Date('2025-02-01'),
        updatedAt: new Date('2025-02-01'),
      },
      {
        reportNumber: 'FR000005',
        userId: 'test-user-5',
        fraudType: 'job_scholarship',
        title: 'Fake Job Interview Scam',
        description: 'Asked to pay processing fee for fake job opportunity',
        status: 'investigating',
        priority: 'medium',
        incidentDate: new Date('2025-01-25'),
        location: {
          region: 'Northern',
          district: 'Tamale Metropolitan',
          specificLocation: 'Tamale Central',
        },
        estimatedLoss: 200,
        reporterInfo: {
          name: 'David Brown',
          email: 'david@test.com',
          phone: '0244333444',
        },
        evidence: [],
        createdAt: new Date('2025-01-25'),
        updatedAt: new Date('2025-01-26'),
      },
      {
        reportNumber: 'FR000006',
        userId: 'test-user-6',
        fraudType: 'lottery_promo',
        title: 'Fake Lottery Win Notification',
        description:
          'Received fake lottery win message asking for processing fee',
        status: 'pending',
        priority: 'low',
        incidentDate: new Date('2025-02-03'),
        location: {
          region: 'Central',
          district: 'Cape Coast Metropolitan',
          specificLocation: 'Cape Coast',
        },
        estimatedLoss: 150,
        reporterInfo: {
          name: 'Emily Davis',
          email: 'emily@test.com',
          phone: '0244555666',
        },
        evidence: [],
        createdAt: new Date('2025-02-03'),
        updatedAt: new Date('2025-02-03'),
      },
    ];

    // Check if reports already exist
    const existingReports = await reportsCollection.countDocuments();

    if (existingReports === 0) {
      const result = await reportsCollection.insertMany(sampleReports);
      console.log(`✅ Inserted ${result.insertedCount} sample reports`);

      // Create sample users collection
      const usersCollection = db.collection('users');
      const sampleUsers = [
        {
          email: 'john@test.com',
          name: 'John Doe',
          phone: '0244123456',
          region: 'Greater Accra',
          createdAt: new Date('2025-01-14'),
        },
        {
          email: 'jane@test.com',
          name: 'Jane Smith',
          phone: '0244654321',
          region: 'Ashanti',
          createdAt: new Date('2025-01-19'),
        },
        {
          email: 'michael@test.com',
          name: 'Michael Johnson',
          phone: '0244987654',
          region: 'Western',
          createdAt: new Date('2025-01-09'),
        },
        {
          email: 'sarah@test.com',
          name: 'Sarah Wilson',
          phone: '0244111222',
          region: 'Greater Accra',
          createdAt: new Date('2025-01-31'),
        },
        {
          email: 'david@test.com',
          name: 'David Brown',
          phone: '0244333444',
          region: 'Northern',
          createdAt: new Date('2025-01-24'),
        },
        {
          email: 'emily@test.com',
          name: 'Emily Davis',
          phone: '0244555666',
          region: 'Central',
          createdAt: new Date('2025-02-02'),
        },
      ];

      const userResult = await usersCollection.insertMany(sampleUsers);
      console.log(`✅ Inserted ${userResult.insertedCount} sample users`);

      console.log('\n📊 Sample Data Summary:');
      console.log('- Mobile Money Fraud: 1 report');
      console.log('- Online Shopping Scam: 1 report');
      console.log('- Social Media Fraud: 1 report');
      console.log('- Banking Fraud: 1 report');
      console.log('- Job/Scholarship Scam: 1 report');
      console.log('- Lottery/Promo Scam: 1 report');
      console.log('\n📍 Regional Distribution:');
      console.log('- Greater Accra: 2 reports');
      console.log('- Ashanti: 1 report');
      console.log('- Western: 1 report');
      console.log('- Northern: 1 report');
      console.log('- Central: 1 report');
      console.log('\n💰 Total Estimated Losses: GHS 2,950');
    } else {
      console.log(
        `⚠️ Database already contains ${existingReports} reports. Skipping seeding.`
      );
    }

    // Display final statistics
    const finalStats = await reportsCollection
      .aggregate([
        {
          $group: {
            _id: null,
            totalReports: { $sum: 1 },
            totalLoss: { $sum: '$estimatedLoss' },
            pendingReports: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
            },
            investigatingReports: {
              $sum: { $cond: [{ $eq: ['$status', 'investigating'] }, 1, 0] },
            },
            resolvedReports: {
              $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] },
            },
          },
        },
      ])
      .toArray();

    if (finalStats.length > 0) {
      const stats = finalStats[0];
      console.log('\n📈 Current Database Statistics:');
      console.log(`Total Reports: ${stats.totalReports}`);
      console.log(`Total Estimated Loss: GHS ${stats.totalLoss}`);
      console.log(`Pending: ${stats.pendingReports}`);
      console.log(`Investigating: ${stats.investigatingReports}`);
      console.log(`Resolved: ${stats.resolvedReports}`);
    }

    console.log('\n🎉 Sample data seeding completed!');
    console.log('🔗 Your analytics dashboard should now display data');
    console.log('📱 Visit: http://localhost:3002/admin/analytics');
  } catch (error) {
    console.error('❌ Error seeding data:', error);
  } finally {
    if (client) {
      await client.close();
      console.log('📦 Database connection closed');
    }
  }
}

seedSampleData();
