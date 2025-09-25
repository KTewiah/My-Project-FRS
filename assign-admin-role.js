// STUDY NOTE: Utility to assign admin role to existing users
// Run this script to make any user an admin who can access the admin dashboard

const { connectToDatabase } = require('./src/lib/mongodb');
const { ObjectId } = require('mongodb');

async function assignAdminRole(userEmail, role = 'admin') {
  try {
    console.log(`🔧 Assigning ${role} role to user: ${userEmail}`);

    const { db } = await connectToDatabase();
    const usersCollection = db.collection('users');

    // Find the user
    const user = await usersCollection.findOne({
      email: userEmail.toLowerCase(),
    });

    if (!user) {
      console.log('❌ User not found:', userEmail);
      console.log(
        '💡 Make sure the user has registered first through the normal registration process'
      );
      return false;
    }

    console.log('✅ User found:', user.email);
    console.log('📋 Current role:', user.role);

    // Update the user role
    const result = await usersCollection.updateOne(
      { _id: user._id },
      {
        $set: {
          role: role,
          updatedAt: new Date(),
        },
      }
    );

    if (result.modifiedCount > 0) {
      console.log(`🎉 Success! User ${userEmail} now has ${role} role`);
      console.log(
        '🔑 They can now login to the admin dashboard using their regular email and password'
      );

      // Log the activity
      const activitiesCollection = db.collection('admin_activities');
      await activitiesCollection.insertOne({
        adminId: new ObjectId('000000000000000000000000'), // System action
        action: 'role_assignment_script',
        details: {
          targetUserEmail: userEmail,
          newRole: role,
          previousRole: user.role,
        },
        timestamp: new Date(),
        ipAddress: 'system',
      });

      return true;
    } else {
      console.log('❌ Failed to update user role');
      return false;
    }
  } catch (error) {
    console.error('❌ Error assigning admin role:', error);
    return false;
  }
}

async function listUsers() {
  try {
    console.log('📋 Listing all users...');

    const { db } = await connectToDatabase();
    const usersCollection = db.collection('users');

    const users = await usersCollection
      .find(
        {},
        {
          projection: {
            password: 0, // Don't show passwords
          },
        }
      )
      .sort({ createdAt: -1 })
      .toArray();

    console.log(`\n👥 Found ${users.length} users:\n`);

    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.firstName} ${user.lastName}`);
      console.log(`   📧 Email: ${user.email}`);
      console.log(`   👤 Role: ${user.role}`);
      console.log(`   📅 Registered: ${user.createdAt.toLocaleDateString()}`);
      console.log(`   ✅ Active: ${user.isActive ? 'Yes' : 'No'}`);
      console.log('');
    });
  } catch (error) {
    console.error('❌ Error listing users:', error);
  }
}

// Main execution
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log('🛠️  Admin Role Assignment Utility');
    console.log('=====================================');
    console.log('');
    console.log('Usage:');
    console.log(
      '  node assign-admin-role.js list                    # List all users'
    );
    console.log(
      '  node assign-admin-role.js <email> admin          # Make user an admin'
    );
    console.log(
      '  node assign-admin-role.js <email> superadmin     # Make user a superadmin'
    );
    console.log(
      '  node assign-admin-role.js <email> user           # Remove admin rights'
    );
    console.log('');
    console.log('Examples:');
    console.log('  node assign-admin-role.js john@example.com admin');
    console.log('  node assign-admin-role.js jane@company.com superadmin');
    console.log('');
    return;
  }

  if (args[0] === 'list') {
    await listUsers();
    return;
  }

  const email = args[0];
  const role = args[1] || 'admin';

  const allowedRoles = ['user', 'admin', 'superadmin', 'investigator'];
  if (!allowedRoles.includes(role)) {
    console.log(`❌ Invalid role: ${role}`);
    console.log(`✅ Allowed roles: ${allowedRoles.join(', ')}`);
    return;
  }

  await assignAdminRole(email, role);
}

// Handle script execution
if (require.main === module) {
  main()
    .then(() => {
      console.log('✨ Script completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Script failed:', error);
      process.exit(1);
    });
}

module.exports = { assignAdminRole, listUsers };
