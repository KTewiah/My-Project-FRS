// Add a sample investigation note to a fraud report for metest@gmail.com
import { MongoClient, ObjectId } from 'mongodb';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/fraud_reporting_local';
const MONGODB_DB = process.env.MONGODB_DB || 'fraud_reporting_local';
const caseId = '688c28b34c7a25fed81452e6';
const investigatorEmail = 'metest@gmail.com';

async function addInvestigatorNote() {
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
    const note = {
      id: Math.random().toString(36).slice(2),
      note: 'Sample note: Investigation started.',
      addedAt: new Date(),
      addedBy: user.firstName || investigatorEmail,
    };
    const result = await db
      .collection('fraud_reports')
      .updateOne(
        { _id: new ObjectId(caseId), assignedTo: user._id },
        { $push: { investigationNotes: note } }
      );
    if (result.modifiedCount > 0) {
      console.log('Investigation note added successfully.');
    } else {
      console.log('Failed to add note. Check caseId and assignedTo.');
    }
    await client.close();
  } catch (error) {
    console.error('Error adding investigator note:', error);
  }
}

addInvestigatorNote();
