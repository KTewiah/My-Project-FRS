// Script to inspect fraud_reports for investigator notes
import { MongoClient, ObjectId } from 'mongodb';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/fraud_reporting_local';
const MONGODB_DB = process.env.MONGODB_DB || 'fraud_reporting_local';

// Set these to the investigator's userId and caseId you want to check
const investigatorId = 'REPLACE_WITH_INVESTIGATOR_USERID';
const caseId = 'REPLACE_WITH_CASEID';

async function checkInvestigatorNotes() {
  let client;
  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    const db = client.db(MONGODB_DB);
    const caseDoc = await db
      .collection('fraud_reports')
      .findOne({
        _id: new ObjectId(caseId),
        assignedTo: new ObjectId(investigatorId),
      });
    if (!caseDoc) {
      console.log('No case found for this investigator and caseId.');
      await client.close();
      return;
    }
    console.log(`Case: ${caseDoc._id}`);
    if (caseDoc.investigationNotes && caseDoc.investigationNotes.length > 0) {
      caseDoc.investigationNotes.forEach((n) => {
        console.log(`  Note by ${n.addedBy}: ${n.note} at ${n.addedAt}`);
      });
    } else {
      console.log('  No investigator notes found for this case.');
    }
    await client.close();
  } catch (error) {
    console.error('Error checking investigator notes:', error);
  }
}

checkInvestigatorNotes();
