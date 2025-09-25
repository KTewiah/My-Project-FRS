import dotenv from 'dotenv';
import { connectToDatabase } from './src/lib/mongodb.js';

dotenv.config({ path: '.env.local' });

async function checkInvestigators() {
  try {
    console.log('🔍 Checking investigators in database...');

    const { db } = await connectToDatabase();

    // Check users collection for investigators
    const userInvestigators = await db
      .collection('users')
      .find({ role: 'investigator' })
      .toArray();
    console.log('\n=== INVESTIGATORS IN USERS COLLECTION ===');
    console.log('Total count:', userInvestigators.length);
    userInvestigators.forEach((inv, index) => {
      console.log(
        `${index + 1}. Email: ${inv.email}, Name: ${inv.firstName} ${
          inv.lastName
        }, Created: ${inv.createdAt}, Active: ${inv.isActive}`
      );
    });

    // Check admins collection for investigators
    const adminInvestigators = await db
      .collection('admins')
      .find({ role: 'investigator' })
      .toArray();
    console.log('\n=== INVESTIGATORS IN ADMINS COLLECTION ===');
    console.log('Total count:', adminInvestigators.length);
    adminInvestigators.forEach((inv, index) => {
      console.log(
        `${index + 1}. Email: ${inv.email}, Name: ${inv.name}, Created: ${
          inv.createdAt
        }, Active: ${inv.isActive}`
      );
    });

    console.log(
      `\n📊 TOTAL INVESTIGATORS: ${
        userInvestigators.length + adminInvestigators.length
      }`
    );
  } catch (error) {
    console.error('❌ Error checking investigators:', error);
  }
}

checkInvestigators();
