// Dump all fraud_reports with investigationNotes for inspection
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/fraud_reporting_local';
const MONGODB_DB = process.env.MONGODB_DB || 'fraud_reporting_local';

async function dumpAllInvestigationNotes() {
  let client;
  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    const db = client.db(MONGODB_DB);
    const reports = await db
      .collection('fraud_reports')
      .find({ investigationNotes: { $exists: true, $ne: [] } })
      .toArray();
    if (reports.length === 0) {
      console.log('No fraud reports with investigation notes found.');
    } else {
      reports.forEach((r) => {
        console.log(`Report: ${r._id}`);
        console.log(JSON.stringify(r.investigationNotes, null, 2));
      });
    }
    await client.close();
  } catch (error) {
    console.error('Error dumping investigation notes:', error);
  }
}

dumpAllInvestigationNotes();
