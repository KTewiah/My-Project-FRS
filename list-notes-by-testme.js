// List all fraud reports with investigator notes for metest@gmail.com, matching by name 'Test Me'
import { MongoClient, ObjectId } from 'mongodb';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/fraud_reporting_local';
const MONGODB_DB = process.env.MONGODB_DB || 'fraud_reporting_local';
const investigatorName = 'Test Me';

async function listNotesByInvestigatorName() {
  let client;
  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    const db = client.db(MONGODB_DB);
    const reports = await db
      .collection('fraud_reports')
      .find({ 'investigationNotes.addedBy': investigatorName })
      .toArray();
    let foundNotes = false;
    reports.forEach((r) => {
      if (r.investigationNotes && r.investigationNotes.length > 0) {
        r.investigationNotes.forEach((n) => {
          if (n.addedBy === investigatorName) {
            foundNotes = true;
            console.log(
              `Report: ${r._id} | Note by ${n.addedBy}: ${n.note} at ${n.addedAt}`
            );
          }
        });
      }
    });
    if (!foundNotes) {
      console.log('No investigator notes found for Test Me.');
    }
    await client.close();
  } catch (error) {
    console.error('Error listing investigator notes:', error);
  }
}

listNotesByInvestigatorName();
