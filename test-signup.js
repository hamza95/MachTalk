// Test script to verify user signup and MongoDB storage
const { MongoClient } = require('mongodb');

const MONGODB_URI = 'mongodb+srv://hamzaazmat619:1234ABCD@webtranslatorcluster.dxspjtq.mongodb.net/?retryWrites=true&w=majority&appName=WebTranslatorCluster';
const DATABASE_NAME = 'whatsapp_translator';
const COLLECTION_NAME = 'users';

async function testSignupAndStorage() {
  let client;
  
  try {
    console.log('🔗 Connecting to MongoDB Atlas...');
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    
    const db = client.db(DATABASE_NAME);
    const collection = db.collection(COLLECTION_NAME);
    
    console.log('✅ Connected to MongoDB successfully');
    
    // Test user data
    const testUser = {
      email: 'testuser@example.com',
      password: 'testpassword123',
      displayName: 'Test User',
      confirmPassword: 'testpassword123'
    };
    
    console.log('\n📝 Testing user signup...');
    console.log('User data:', { 
      email: testUser.email, 
      displayName: testUser.displayName,
      passwordLength: testUser.password.length 
    });
    
    // Clean up any existing test user
    await collection.deleteOne({ email: testUser.email });
    console.log('🧹 Cleaned up existing test user');
    
    // Simulate the signup process
    const bcrypt = require('bcrypt');
    const hashedPassword = await bcrypt.hash(testUser.password, 12);
    const now = Date.now();
    
    const userDocument = {
      email: testUser.email,
      password: hashedPassword,
      displayName: testUser.displayName,
      createdAt: now,
      updatedAt: now,
      isActive: false
    };
    
    // Insert user into MongoDB
    const result = await collection.insertOne(userDocument);
    console.log('✅ User created in MongoDB:', result.insertedId);
    
    // Verify user was stored correctly
    const storedUser = await collection.findOne({ email: testUser.email });
    console.log('\n📊 User stored in MongoDB:');
    console.log('- Email:', storedUser.email);
    console.log('- Display Name:', storedUser.displayName);
    console.log('- Created At:', new Date(storedUser.createdAt).toISOString());
    console.log('- Password Hash Length:', storedUser.password.length);
    console.log('- Is Active:', storedUser.isActive);
    
    // Test password verification
    const isValidPassword = await bcrypt.compare(testUser.password, storedUser.password);
    console.log('\n🔐 Password verification:', isValidPassword ? '✅ PASSED' : '❌ FAILED');
    
    // List all users in the collection
    const allUsers = await collection.find({}).toArray();
    console.log('\n👥 All users in collection:', allUsers.length);
    allUsers.forEach((user, index) => {
      console.log(`${index + 1}. ${user.email} (${user.displayName}) - Created: ${new Date(user.createdAt).toLocaleDateString()}`);
    });
    
    // Clean up test user
    await collection.deleteOne({ email: testUser.email });
    console.log('\n🧹 Test user cleaned up');
    
    console.log('\n🎉 Signup and MongoDB storage test completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  } finally {
    if (client) {
      await client.close();
      console.log('🔌 MongoDB connection closed');
    }
  }
}

// Run the test
testSignupAndStorage().catch(console.error);
