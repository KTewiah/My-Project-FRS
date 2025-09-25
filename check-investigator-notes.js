// Check if investigator 'metest@gmail.com' has reports with investigation notes
import { MongoClient, ObjectId } from 'mongodb';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/fraud_reporting_local';
const MONGODB_DB = process.env.MONGODB_DB || 'fraud_reporting_local';

async function checkInvestigatorNotes() {
  let client;
  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    const db = client.db(MONGODB_DB);
    const user = await db
      .collection('users')
      .findOne({ email: 'metest@gmail.com' });
    if (!user) {
      console.log('Investigator not found.');
      await client.close();
      return;
    }
    const reports = await db
      .collection('reports')
      .find({ assignedTo: user._id })
      .toArray();
    if (reports.length === 0) {
      console.log('No reports assigned to this investigator.');
    } else {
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
    }
    await client.close();
  } catch (error) {
    console.error('Error checking investigator notes:', error);
  }
}

checkInvestigatorNotes();
