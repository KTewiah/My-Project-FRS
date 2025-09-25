// STUDY NOTE: Database initialization script
// Run this once to set up your database with indexes and default data

import dotenv from 'dotenv';
import dbHelpers from './src/lib/database.js';

// Load environment variables from .env.local
dotenv.config({ path: '.env.local' });

async function initializeApp() {
  try {
    console.log('🚀 Starting database initialization...');
    console.log('📡 MongoDB URI:', process.env.MONGODB_URI);
    console.log('🔍 Environment check:', process.env.NODE_ENV);
    
    // Initialize database with indexes and default data
    await dbHelpers.initialize();
    
    // Get database statistics
    const stats = await dbHelpers.getStats();
    console.log('📊 Database Statistics:', stats);
    
    console.log('✅ Database initialization completed successfully!');
    console.log('🎉 Your fraud reporting system is ready to use!');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
}

// Run initialization
initializeApp();
