// Script to remove all users from MongoDB
const { MongoClient } = require('mongodb');

const MONGODB_URI = 'mongodb+srv://hamzaazmat619:1234ABCD@webtranslatorcluster.dxspjtq.mongodb.net/?retryWrites=true&w=majority&appName=WebTranslatorCluster';
const DATABASE_NAME = 'whatsapp_translator';
const COLLECTION_NAME = 'users';

async function clearAllUsers() {
  let client;
  
  try {
    console.log('🔗 Connecting to MongoDB Atlas...');
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    
    const db = client.db(DATABASE_NAME);
    const collection = db.collection(COLLECTION_NAME);
    
    console.log('✅ Connected to MongoDB successfully');
    
    // Count users before deletion
    const userCount = await collection.countDocuments();
    console.log(`\n📊 Found ${userCount} users in the collection`);
    
    if (userCount === 0) {
      console.log('ℹ️  No users to delete. Collection is already empty.');
      return;
    }
    
    // List all users before deletion
    console.log('\n👥 Users to be deleted:');
    const allUsers = await collection.find({}).toArray();
    allUsers.forEach((user, index) => {
      console.log(`${index + 1}. ${user.email} (${user.displayName}) - Created: ${new Date(user.createdAt).toLocaleDateString()}`);
    });
    
    // Confirm deletion
    console.log('\n⚠️  WARNING: This will permanently delete ALL users from the database!');
    console.log('Press Ctrl+C to cancel, or wait 5 seconds to proceed...');
    
    // Wait 5 seconds for confirmation
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Delete all users
    console.log('\n🗑️  Deleting all users...');
    const deleteResult = await collection.deleteMany({});
    
    console.log(`✅ Successfully deleted ${deleteResult.deletedCount} users`);
    
    // Verify deletion
    const remainingCount = await collection.countDocuments();
    console.log(`\n📊 Remaining users: ${remainingCount}`);
    
    if (remainingCount === 0) {
      console.log('🎉 All users have been successfully removed from MongoDB!');
    } else {
      console.log('⚠️  Some users may still remain. Please check manually.');
    }
    
  } catch (error) {
    console.error('❌ Error clearing users:', error);
    process.exit(1);
  } finally {
    if (client) {
      await client.close();
      console.log('🔌 MongoDB connection closed');
    }
  }
}

// Run the script
clearAllUsers().catch(console.error);
