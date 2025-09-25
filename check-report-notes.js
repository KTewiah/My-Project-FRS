// Check notes for a specific report assigned to 'metest@gmail.com'
import { MongoClient, ObjectId } from 'mongodb';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/fraud_reporting_local';
const MONGODB_DB = process.env.MONGODB_DB || 'fraud_reporting_local';
const REPORT_ID = '688c2e154c7a25fed81452e8';

async function checkReportNotes() {
  let client;
  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    const db = client.db(MONGODB_DB);
    const report = await db
      .collection('reports')
      .findOne({ _id: new ObjectId(REPORT_ID) });
    if (!report) {
      console.log('Report not found.');
      await client.close();
      return;
    }
    console.log(`Report: ${report.reportNumber || REPORT_ID}`);
    if (report.investigationNotes && report.investigationNotes.length > 0) {
      report.investigationNotes.forEach((n) => {
        console.log(`  Note by ${n.addedBy}: ${n.note}`);
      });
    } else {
      console.log('  No notes');
    }
    await client.close();
  } catch (error) {
    console.error('Error checking report notes:', error);
  }
}

checkReportNotes();
