// MongoDB Local Database Management Utility
// Provides functions to manage local MongoDB database

import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/fraud_reporting_local';
const MONGODB_DB = process.env.MONGODB_DB || 'fraud_reporting_local';

class LocalDatabaseManager {
  constructor() {
    this.client = null;
    this.db = null;
  }

  async connect() {
    try {
      this.client = new MongoClient(MONGODB_URI);
      await this.client.connect();
      this.db = this.client.db(MONGODB_DB);
      console.log('✅ Connected to local MongoDB');
      return true;
    } catch (error) {
      console.error('❌ Failed to connect to local MongoDB:', error.message);
      return false;
    }
  }

  async disconnect() {
    if (this.client) {
      await this.client.close();
      console.log('📦 Disconnected from MongoDB');
    }
  }

  async getStats() {
    if (!this.db) {
      throw new Error('Not connected to database');
    }

    const stats = await this.db.stats();
    const collections = await this.db.listCollections().toArray();

    const collectionStats = {};
    for (const collection of collections) {
      const count = await this.db.collection(collection.name).countDocuments();
      collectionStats[collection.name] = count;
    }

    return {
      database: stats.db,
      collections: stats.collections,
      dataSize: Math.round((stats.dataSize / 1024 / 1024) * 100) / 100, // MB
      indexSize: Math.round((stats.indexSize / 1024 / 1024) * 100) / 100, // MB
      totalSize:
        Math.round(((stats.dataSize + stats.indexSize) / 1024 / 1024) * 100) /
        100, // MB
      collectionCounts: collectionStats,
      uri: MONGODB_URI,
    };
  }

  async testConnection() {
    try {
      await this.db.admin().ping();
      return { success: true, message: 'Database connection is healthy' };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }

  async clearDatabase() {
    if (!this.db) {
      throw new Error('Not connected to database');
    }

    const collections = await this.db.listCollections().toArray();
    console.log(`🗑️ Clearing ${collections.length} collections...`);

    for (const collection of collections) {
      await this.db.collection(collection.name).deleteMany({});
      console.log(`✅ Cleared collection: ${collection.name}`);
    }

    console.log('🎉 Database cleared successfully');
  }

  async backupDatabase(backupPath = './backup') {
    // This would require additional tools like mongodump
    console.log(
      '📦 Backup functionality requires mongodump/mongorestore tools'
    );
    console.log('Manual backup command:');
    console.log(
      `mongodump --host localhost:27017 --db ${MONGODB_DB} --out ${backupPath}`
    );
  }

  async createIndexes() {
    if (!this.db) {
      throw new Error('Not connected to database');
    }

    console.log('🔧 Creating database indexes...');

    // Reports indexes
    await this.db
      .collection('reports')
      .createIndex({ reportNumber: 1 }, { unique: true });
    await this.db.collection('reports').createIndex({ userId: 1 });
    await this.db.collection('reports').createIndex({ fraudType: 1 });
    await this.db.collection('reports').createIndex({ status: 1 });
    await this.db.collection('reports').createIndex({ createdAt: -1 });

    // Users indexes
    await this.db
      .collection('users')
      .createIndex({ email: 1 }, { unique: true });
    await this.db.collection('users').createIndex({ phone: 1 });

    // Admins indexes
    await this.db
      .collection('admins')
      .createIndex({ email: 1 }, { unique: true });
    await this.db.collection('admins').createIndex({ role: 1 });

    // Tips indexes
    await this.db.collection('tips').createIndex({ category: 1 });
    await this.db.collection('tips').createIndex({ isActive: 1 });

    // Evidence indexes
    await this.db.collection('evidence').createIndex({ reportId: 1 });
    await this.db
      .collection('evidence')
      .createIndex({ fileHash: 1 }, { unique: true });

    // Activities indexes
    await this.db.collection('activities').createIndex({ adminId: 1 });
    await this.db.collection('activities').createIndex({ timestamp: -1 });

    console.log('✅ All indexes created successfully');
  }
}

// CLI functionality
if (import.meta.url === `file://${process.argv[1]}`) {
  const command = process.argv[2];
  const manager = new LocalDatabaseManager();

  try {
    await manager.connect();

    switch (command) {
      case 'stats':
        const stats = await manager.getStats();
        console.log('\n📊 Database Statistics:');
        console.log(`Database: ${stats.database}`);
        console.log(`URI: ${stats.uri}`);
        console.log(`Collections: ${stats.collections}`);
        console.log(`Data Size: ${stats.dataSize} MB`);
        console.log(`Index Size: ${stats.indexSize} MB`);
        console.log(`Total Size: ${stats.totalSize} MB`);
        console.log('\n📋 Collection Counts:');
        Object.entries(stats.collectionCounts).forEach(([name, count]) => {
          console.log(`  ${name}: ${count} documents`);
        });
        break;

      case 'test':
        const result = await manager.testConnection();
        console.log(result.success ? '✅' : '❌', result.message);
        break;

      case 'clear':
        console.log('⚠️ This will delete all data. Type "yes" to continue:');
        // In a real CLI, you'd wait for user input
        // await manager.clearDatabase();
        console.log('Operation cancelled for safety');
        break;

      case 'indexes':
        await manager.createIndexes();
        break;

      case 'backup':
        await manager.backupDatabase();
        break;

      default:
        console.log('📝 Available commands:');
        console.log('  stats   - Show database statistics');
        console.log('  test    - Test database connection');
        console.log('  clear   - Clear all data (use with caution)');
        console.log('  indexes - Create/recreate indexes');
        console.log('  backup  - Show backup instructions');
        console.log('\nUsage: node local-db-manager.js [command]');
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await manager.disconnect();
  }
}

export default LocalDatabaseManager;
