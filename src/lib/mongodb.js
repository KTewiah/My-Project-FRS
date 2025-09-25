// STUDY NOTE: Database connection utility using MongoDB with enhanced error handling
// This will handle database connections, provide connection pooling, and graceful fallbacks

import { MongoClient } from 'mongodb';

// STUDY NOTE: MongoDB connection URIs with fallback options
const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_URI_BACKUP = process.env.MONGODB_URI_BACKUP;
const MONGODB_DB = process.env.MONGODB_DB || 'fraud_reporting';

console.log('MongoDB Configuration:');
console.log('- Primary URI configured:', !!MONGODB_URI);
console.log('- Backup URI configured:', !!MONGODB_URI_BACKUP);
console.log('- Database name:', MONGODB_DB);
console.log(
  '- URI type:',
  MONGODB_URI?.startsWith('mongodb+srv://') ? 'Atlas Cloud' : 'Local/Other'
);

if (!MONGODB_URI) {
  throw new Error('Please define the MONGODB_URI environment variable');
}

// STUDY NOTE: Global variable to cache the MongoDB client for reuse across requests
let cachedClient = null;
let cachedDb = null;
let connectionAttempts = 0;
const MAX_RETRY_ATTEMPTS = 3;

export async function connectToDatabase() {
  // STUDY NOTE: Return cached connection if it exists and is healthy
  if (cachedClient && cachedDb) {
    try {
      await cachedDb.admin().ping();
      console.log('✅ Using cached MongoDB connection');
      return { client: cachedClient, db: cachedDb };
    } catch (error) {
      console.log('⚠️ Cached connection failed, creating new connection...');
      cachedClient = null;
      cachedDb = null;
    }
  }

  const uris = [MONGODB_URI, MONGODB_URI_BACKUP].filter(Boolean);

  for (let i = 0; i < uris.length; i++) {
    const uri = uris[i];
    connectionAttempts++;

    try {
      console.log(
        `🔗 Attempting MongoDB connection ${i + 1}/${uris.length}...`
      );

      // STUDY NOTE: Create new MongoDB client connection with optimized settings
      const client = new MongoClient(uri, {
        maxPoolSize: 10, // Maintain up to 10 socket connections
        serverSelectionTimeoutMS: 15000, // Increased timeout for Atlas connection
        socketTimeoutMS: 30000, // Increased socket timeout for Atlas
        maxIdleTimeMS: 30000, // Close connections after 30 seconds of inactivity
        connectTimeoutMS: 15000, // Increased connection timeout for Atlas
        heartbeatFrequencyMS: 10000, // How often to check if connection is alive
        retryWrites: true, // Retry failed writes
        retryReads: true, // Retry failed reads
        maxConnecting: 2, // Limit concurrent connections
        compressors: ['zlib'], // Enable compression for better performance
      });

      console.log('Attempting to connect to MongoDB...');
      await client.connect();
      console.log('MongoDB connection established');

      const db = client.db(MONGODB_DB);

      // STUDY NOTE: Test the database connection
      await db.admin().ping();
      console.log('Database ping successful');

      // STUDY NOTE: Cache the connection for reuse
      cachedClient = client;
      cachedDb = db;

      console.log(`✅ Connected to MongoDB successfully (URI ${i + 1})`);
      return { client, db };
    } catch (error) {
      console.error(
        `❌ MongoDB connection failed (URI ${i + 1}):`,
        error.message
      );

      // If this isn't the last URI, continue to the next one
      if (i < uris.length - 1) {
        console.log(`🔄 Trying next connection URI...`);
        continue;
      }

      // If all URIs failed, reset cached connections and throw error
      cachedClient = null;
      cachedDb = null;

      // Provide more specific error message
      if (error.name === 'MongoServerSelectionError') {
        throw new Error(
          'Database server unreachable. Please check your internet connection and MongoDB Atlas configuration.'
        );
      } else if (error.name === 'MongoAuthenticationError') {
        throw new Error(
          'Database authentication failed. Please check your MongoDB credentials.'
        );
      } else {
        throw new Error(`Database connection failed: ${error.message}`);
      }
    }
  }

  // If we reach here, all connection attempts failed
  throw new Error('All MongoDB connection attempts failed');
}

// STUDY NOTE: Helper function to close database connection
export async function closeDatabaseConnection() {
  if (cachedClient) {
    await cachedClient.close();
    cachedClient = null;
    cachedDb = null;
    console.log('MongoDB connection closed');
  }
}
