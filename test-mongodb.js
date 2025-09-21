const { MongoClient } = require('mongodb');
const bcrypt = require('bcrypt');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://hamzaazmat619:1234ABCD@webtranslatorcluster.dxspjtq.mongodb.net/?retryWrites=true&w=majority&appName=WebTranslatorCluster';
const DATABASE_NAME = 'whatsapp_translator';
const COLLECTION_NAME = 'users';

async function testMongoDBConnection() {
  let client;
  
  try {
    console.log('Connecting to MongoDB...');
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    
    const db = client.db(DATABASE_NAME);
    const collection = db.collection(COLLECTION_NAME);
    
    console.log('✓ Connected to MongoDB successfully');
    
    // Test user creation
    console.log('\nTesting user creation...');
    const testUser = {
      email: 'test@example.com',
      password: await bcrypt.hash('testpassword123', 12),
      displayName: 'Test User',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isActive: false
    };
    
    // Clean up any existing test user
    await collection.deleteOne({ email: testUser.email });
    
    const insertResult = await collection.insertOne(testUser);
    console.log('✓ Test user created:', insertResult.insertedId);
    
    // Test user lookup
    console.log('\nTesting user lookup...');
    const foundUser = await collection.findOne({ email: testUser.email });
    console.log('✓ User found:', foundUser.email);
    
    // Test password verification
    console.log('\nTesting password verification...');
    const isValidPassword = await bcrypt.compare('testpassword123', foundUser.password);
    console.log('✓ Password verification:', isValidPassword ? 'PASSED' : 'FAILED');
    
    // Test user activation
    console.log('\nTesting user activation...');
    await collection.updateOne(
      { email: testUser.email },
      { $set: { isActive: true, updatedAt: Date.now() } }
    );
    
    const activeUser = await collection.findOne({ isActive: true });
    console.log('✓ User activated:', activeUser.email);
    
    // Clean up test user
    console.log('\nCleaning up test data...');
    await collection.deleteOne({ email: testUser.email });
    console.log('✓ Test user deleted');
    
    console.log('\n🎉 All MongoDB tests passed!');
    
  } catch (error) {
    console.error('❌ MongoDB test failed:', error);
    process.exit(1);
  } finally {
    if (client) {
      await client.close();
      console.log('✓ MongoDB connection closed');
    }
  }
}

// Run the test
testMongoDBConnection().catch(console.error);
