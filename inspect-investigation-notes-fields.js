// List all fraud reports and print investigationNotes field structure for inspection
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/fraud_reporting_local';
const MONGODB_DB = process.env.MONGODB_DB || 'fraud_reporting_local';

async function inspectInvestigationNotesFields() {
  let client;
  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    const db = client.db(MONGODB_DB);
    const reports = await db.collection('fraud_reports').find({}).toArray();
    let found = false;
    reports.forEach((r) => {
      if (r.investigationNotes && r.investigationNotes.length > 0) {
        found = true;
        console.log(`Report: ${r._id}`);
        r.investigationNotes.forEach((n, idx) => {
          console.log(`  Note ${idx + 1}:`);
          Object.keys(n).forEach((k) => {
            console.log(`    ${k}: ${JSON.stringify(n[k])}`);
          });
        });
      }
    });
    if (!found) {
      console.log('No investigation notes found in any fraud report.');
    }
    await client.close();
  } catch (error) {
    console.error('Error inspecting investigation notes fields:', error);
  }
}

inspectInvestigationNotesFields();
