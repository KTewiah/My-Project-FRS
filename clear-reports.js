// Clear all fraud reports from the database
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/fraud_reporting_local';
const MONGODB_DB = process.env.MONGODB_DB || 'fraud_reporting_local';

async function clearReports() {
  let client;
  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    const db = client.db(MONGODB_DB);
    const reportsCollection = db.collection('reports');
    const result = await reportsCollection.deleteMany({});
    console.log(`Deleted ${result.deletedCount} reports.`);
  } catch (error) {
    console.error('Error clearing reports:', error);
  } finally {
    if (client) {
      await client.close();
      console.log('Database connection closed');
    }
  }
}

clearReports();
