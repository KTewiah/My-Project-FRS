const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');

async function createInvestigator() {
  const client = new MongoClient('mongodb://localhost:27017');
  
  try {
    await client.connect();
    console.log('Connected to MongoDB');
    
    const db = client.db('fraud_reporting');
    const usersCollection = db.collection('users');

    // Check if investigator already exists
    const existingInvestigator = await usersCollection.findOne({
      email: 'investigator@fraudreporting.com'
    });

    if (existingInvestigator) {
      console.log('Investigator already exists:', existingInvestigator.email);
      return;
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash('InvestigatorPass123!', 10);

    // Create investigator user
    const investigatorData = {
      _id: new ObjectId(),
      firstName: 'John',
      lastName: 'Investigator',
      email: 'investigator@fraudreporting.com',
      phoneNumber: '+1234567890',
      password: hashedPassword,
      role: 'investigator',
      region: 'Central',
      city: 'Investigation Hub',
      emailVerified: true,
      isActive: true,
      employeeId: 'INV001',
      department: 'Fraud Investigation Unit',
      createdAt: new Date(),
      lastLogin: null,
      passwordChangedAt: new Date()
    };

    const result = await usersCollection.insertOne(investigatorData);
    
    console.log('✅ Investigator created successfully!');
    console.log('📧 Email: investigator@fraudreporting.com');
    console.log('🔑 Password: InvestigatorPass123!');
    console.log('👤 Role: investigator');
    console.log('🆔 ID:', result.insertedId);
    
  } catch (error) {
    console.error('❌ Error creating investigator:', error);
  } finally {
    await client.close();
  }
}

createInvestigator();
