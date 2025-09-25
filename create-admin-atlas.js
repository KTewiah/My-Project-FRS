import { MongoClient } from 'mongodb';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

// Use the same Atlas connection as the app
const MONGODB_URI =
  'mongodb+srv://admin:andsowhat@cluster0.inq2kts.mongodb.net/fraud_reporting?retryWrites=true&w=majority&appName=Cluster0&maxPoolSize=10&serverSelectionTimeoutMS=5000&socketTimeoutMS=10000&connectTimeoutMS=5000';
const DB_NAME = 'fraud_reporting';

async function checkDatabase() {
  let client;

  try {
    console.log('🔍 CHECKING DATABASE CONTENTS...');
    console.log('🔌 Connecting to MongoDB Atlas...');

    client = new MongoClient(MONGODB_URI);
    await client.connect();
    console.log('✅ Connected to MongoDB Atlas');

    const db = client.db(DB_NAME);

    // List all collections
    const collections = await db.listCollections().toArray();
    console.log(
      '📁 Available collections:',
      collections.map((c) => c.name)
    );

    const adminsCollection = db.collection('admins');

    // Count total admins
    const totalAdmins = await adminsCollection.countDocuments({});
    console.log(`👥 Total admins in collection: ${totalAdmins}`);

    if (totalAdmins > 0) {
      console.log('📋 All admin users:');
      const allAdmins = await adminsCollection.find({}).toArray();
      allAdmins.forEach((admin, index) => {
        console.log(`  ${index + 1}. Email: ${admin.email}`);
        console.log(`     Role: ${admin.role}`);
        console.log(`     Active: ${admin.isActive}`);
        console.log(`     Created: ${admin.createdAt}`);
        console.log(`     ID: ${admin._id}`);
        console.log('     ---');
      });
    } else {
      console.log('❌ No admin users found in the database');
    }
  } catch (error) {
    console.error('❌ Database check error:', error.message);
  } finally {
    if (client) {
      await client.close();
    }
  }
}

async function createAdminUser() {
  let client;

  try {
    console.log('🚀 CREATING/UPDATING ADMIN USER...');
    console.log('🔌 Connecting to MongoDB Atlas...');
    console.log('🌐 URI:', MONGODB_URI.substring(0, 50) + '...');
    console.log('🗄️ Database:', DB_NAME);

    client = new MongoClient(MONGODB_URI);
    await client.connect();
    console.log('✅ Connected to MongoDB Atlas');

    // Verify connection and database
    await client.db('admin').command({ ping: 1 });
    console.log('🏓 Database ping successful');

    const db = client.db(DB_NAME);

    // Verify we're connected to the right database
    const dbStats = await db.stats();
    console.log(
      `📊 Database '${dbStats.db}' stats - Collections: ${dbStats.collections}, Objects: ${dbStats.objects}`
    );

    // First, let's see what's in the database
    const allCollections = await db.listCollections().toArray();
    console.log(
      '📁 All collections:',
      allCollections.map((c) => c.name)
    );

    const adminsCollection = db.collection('admins');

    // Ensure the admins collection exists and has proper indexes
    console.log('🔧 Ensuring admins collection and indexes...');
    try {
      await adminsCollection.createIndex(
        { email: 1 },
        { unique: true, background: true }
      );
      console.log('📋 Email index created/verified');
    } catch (indexError) {
      console.log(
        '📋 Email index already exists or error:',
        indexError.message
      );
    }

    // Check existing admins with more detail
    console.log('🔍 Checking existing admins...');
    const existingAdmins = await adminsCollection.find({}).toArray();
    console.log(`👤 Found ${existingAdmins.length} existing admins:`);
    existingAdmins.forEach((admin, index) => {
      console.log(
        `  ${index + 1}. Email: ${admin.email}, Role: ${admin.role}, Active: ${
          admin.isActive
        }, ID: ${admin._id}`
      );
    });

    // Admin credentials
    const adminEmail = 'larteylx8@gmail.com';
    const adminPassword = 'admin123!';

    console.log(`🔍 Checking for specific admin: ${adminEmail}`);
    console.log('🔍 Using exact query:', { email: adminEmail });

    const existingAdmin = await adminsCollection.findOne({ email: adminEmail });
    console.log('🔍 Query result:', existingAdmin ? 'FOUND' : 'NOT FOUND');

    if (existingAdmin) {
      console.log('✅ Admin user already exists');
      console.log('📝 Existing admin details:', {
        _id: existingAdmin._id,
        email: existingAdmin.email,
        role: existingAdmin.role,
        isActive: existingAdmin.isActive,
      });
      console.log('🔄 Updating password to ensure it works...');

      const hashedPassword = await bcrypt.hash(adminPassword, 12);
      const updateResult = await adminsCollection.updateOne(
        { email: adminEmail },
        {
          $set: {
            password: hashedPassword,
            isActive: true,
            updatedAt: new Date(),
          },
        }
      );
      console.log('📊 Update result:', updateResult);
      console.log('✅ Admin password updated');
    } else {
      console.log('🆕 Creating new admin user...');

      const hashedPassword = await bcrypt.hash(adminPassword, 12);
      const adminUser = {
        email: adminEmail,
        password: hashedPassword,
        name: 'System Administrator',
        role: 'superadmin',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      console.log('📝 Admin user object to insert:', {
        ...adminUser,
        password: '[HIDDEN]',
      });

      const result = await adminsCollection.insertOne(adminUser);
      console.log('📊 Insert result:', result);
      console.log(
        '✅ Admin user created successfully with ID:',
        result.insertedId
      );
    }

    // Verify the admin was created/updated with multiple queries
    console.log('\n🔍 Verifying admin user with multiple approaches...');

    // Query 1: By email
    const verifyAdmin1 = await adminsCollection.findOne({ email: adminEmail });
    console.log(
      '🔍 Query by email result:',
      verifyAdmin1 ? 'FOUND' : 'NOT FOUND'
    );

    // Query 2: Find all and filter
    const allAdmins = await adminsCollection.find({}).toArray();
    const verifyAdmin2 = allAdmins.find((admin) => admin.email === adminEmail);
    console.log(
      '🔍 Query all and filter result:',
      verifyAdmin2 ? 'FOUND' : 'NOT FOUND'
    );

    // Query 3: Count matching documents
    const adminCount = await adminsCollection.countDocuments({
      email: adminEmail,
    });
    console.log('🔍 Count matching documents:', adminCount);

    if (verifyAdmin1) {
      console.log('✅ Admin found in database:', verifyAdmin1.email);
      console.log('👤 Admin details:', {
        _id: verifyAdmin1._id,
        email: verifyAdmin1.email,
        role: verifyAdmin1.role,
        isActive: verifyAdmin1.isActive,
        createdAt: verifyAdmin1.createdAt,
      });

      // Test password verification
      console.log('\n🧪 Testing password verification...');
      const isValid = await bcrypt.compare(
        adminPassword,
        verifyAdmin1.password
      );
      console.log(
        'Password verification test:',
        isValid ? '✅ PASS' : '❌ FAIL'
      );

      if (!isValid) {
        console.log(
          '🔧 Password hash in database:',
          verifyAdmin1.password.substring(0, 20) + '...'
        );
        console.log('🔧 Testing password to hash:', adminPassword);
      }
    } else {
      console.log('❌ Admin not found after creation!');
      console.log('🔍 Final collection contents:');
      const finalAdmins = await adminsCollection.find({}).toArray();
      finalAdmins.forEach((admin, index) => {
        console.log(
          `  ${index + 1}. ${admin.email} - ${admin.role} - Active: ${
            admin.isActive
          }`
        );
      });
    }

    console.log('\n📋 Login credentials:');
    console.log(`Email: ${adminEmail}`);
    console.log(`Password: ${adminPassword}`);
    console.log(`Database: ${DB_NAME}`);
    console.log(`Collection: admins`);
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('❌ Full error:', error);
  } finally {
    if (client) {
      console.log('🔌 Closing MongoDB connection...');
      await client.close();
      console.log('✅ MongoDB connection closed');
    }
  }
}

console.log('🚀 Starting admin management script...');
console.log('==================================================');

// First check what's in the database
await checkDatabase();

console.log('\n==================================================');

// Then create/update admin user
await createAdminUser();
