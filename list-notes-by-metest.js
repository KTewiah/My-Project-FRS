// List all fraud reports with investigator notes added by metest@gmail.com
import { MongoClient, ObjectId } from 'mongodb';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/fraud_reporting_local';
const MONGODB_DB = process.env.MONGODB_DB || 'fraud_reporting_local';
const investigatorEmail = 'metest@gmail.com';

async function listNotesByInvestigator() {
  let client;
  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    const db = client.db(MONGODB_DB);
    const user = await db
      .collection('users')
      .findOne({ email: investigatorEmail });
    if (!user) {
      console.log('Investigator not found.');
      await client.close();
      return;
    }
    const reports = await db
      .collection('fraud_reports')
      .find({ assignedTo: user._id })
      .toArray();
    let foundNotes = false;
    reports.forEach((r) => {
      if (r.investigationNotes && r.investigationNotes.length > 0) {
        r.investigationNotes.forEach((n) => {
          if (
            n.addedBy === user.firstName ||
            n.addedBy === user.email ||
            n.addedBy === user._id?.toString()
          ) {
            foundNotes = true;
            console.log(
              `Report: ${r._id} | Note by ${n.addedBy}: ${n.note} at ${n.addedAt}`
            );
          }
        });
      }
    });
    if (!foundNotes) {
      console.log('No investigator notes found for metest@gmail.com.');
    }
    await client.close();
  } catch (error) {
    console.error('Error listing investigator notes:', error);
  }
}

listNotesByInvestigator();
