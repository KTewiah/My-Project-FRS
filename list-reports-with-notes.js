// List all reports with investigation notes
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/fraud_reporting_local';
const MONGODB_DB = process.env.MONGODB_DB || 'fraud_reporting_local';

async function listReportsWithNotes() {
  let client;
  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    const db = client.db(MONGODB_DB);
    const reports = await db
      .collection('reports')
      .find({ investigationNotes: { $exists: true, $ne: [] } })
      .toArray();
    reports.forEach((r) => {
      console.log(`Report: ${r.reportNumber}`);
      if (r.investigationNotes && r.investigationNotes.length > 0) {
        r.investigationNotes.forEach((n) => {
          console.log(`  Note by ${n.addedBy}: ${n.note}`);
        });
      } else {
        console.log('  No notes');
      }
    });
  } catch (error) {
    console.error('Error listing reports:', error);
  } finally {
    if (client) {
      await client.close();
      console.log('Database connection closed');
    }
  }
}

listReportsWithNotes();
