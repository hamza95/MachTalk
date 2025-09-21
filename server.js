const express = require('express');
const { MongoClient } = require('mongodb');
const bcrypt = require('bcrypt');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://hamzaazmat619:1234ABCD@webtranslatorcluster.dxspjtq.mongodb.net/?retryWrites=true&w=majority&appName=WebTranslatorCluster';
const DATABASE_NAME = 'whatsapp_translator';
const COLLECTION_NAME = 'users';

// Middleware
app.use(cors({
  origin: true, // Allow all origins for development
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
app.use(express.json());

// Handle preflight requests
app.options('*', cors());

let client;
let db;
let usersCollection;

// Connect to MongoDB
async function connectToMongoDB() {
  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    db = client.db(DATABASE_NAME);
    usersCollection = db.collection(COLLECTION_NAME);
    
    // Create indexes
    await usersCollection.createIndex({ email: 1 }, { unique: true });
    await usersCollection.createIndex({ isActive: 1 });
    
    console.log('Connected to MongoDB successfully');
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error);
    process.exit(1);
  }
}

// User registration endpoint
app.post('/api/auth/signup', async (req, res) => {
  try {
    console.log('=== SIGNUP REQUEST RECEIVED ===');
    console.log('Headers:', req.headers);
    console.log('Body:', req.body);
    console.log('================================');
    
    const { email, password, displayName, confirmPassword } = req.body;

    // Validation
    if (!email || !password) {
      console.log('Validation failed: Missing email or password');
      return res.status(400).json({ error: 'Email and password are required' });
    }

    if (password !== confirmPassword) {
      console.log('Validation failed: Passwords do not match');
      return res.status(400).json({ error: 'Passwords do not match' });
    }

    // Check if user already exists
    const existingUser = await usersCollection.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ error: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);
    const now = Date.now();

    // Create user
    const user = {
      email,
      password: hashedPassword,
      displayName: displayName || email,
      createdAt: now,
      updatedAt: now,
      isActive: true
    };

    // Set all other users as inactive
    await usersCollection.updateMany({}, { $set: { isActive: false } });

    const result = await usersCollection.insertOne(user);
    
    res.status(201).json({
      success: true,
      message: 'User created and signed in successfully',
      user: {
        email: user.email,
        displayName: user.displayName,
        createdAt: user.createdAt
      },
      userId: result.insertedId
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// User login endpoint
app.post('/api/auth/signin', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user
    const user = await usersCollection.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Set user as active
    await usersCollection.updateMany({}, { $set: { isActive: false } });
    await usersCollection.updateOne(
      { email },
      { $set: { isActive: true, updatedAt: Date.now() } }
    );

    res.json({
      success: true,
      message: 'Login successful',
      user: {
        email: user.email,
        displayName: user.displayName,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Signin error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get active user endpoint
app.get('/api/auth/active', async (req, res) => {
  try {
    const activeUser = await usersCollection.findOne({ isActive: true });
    
    if (!activeUser) {
      return res.status(404).json({ error: 'No active user' });
    }

    res.json({
      success: true,
      user: {
        email: activeUser.email,
        displayName: activeUser.displayName,
        createdAt: activeUser.createdAt
      }
    });
  } catch (error) {
    console.error('Get active user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Logout endpoint
app.post('/api/auth/logout', async (req, res) => {
  try {
    await usersCollection.updateMany({}, { $set: { isActive: false } });
    
    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({ 
    message: 'WhatsApp Web Translator API Server',
    status: 'Running',
    timestamp: new Date().toISOString(),
    endpoints: {
      health: '/api/health',
      signup: '/api/auth/signup',
      signin: '/api/auth/signin',
      active: '/api/auth/active',
      logout: '/api/auth/logout'
    }
  });
});

// Test endpoint for browser extensions
app.get('/api/test', (req, res) => {
  res.json({ 
    message: 'API is accessible from browser extension',
    timestamp: new Date().toISOString(),
    origin: req.headers.origin || 'unknown'
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Start server
async function startServer() {
  await connectToMongoDB();
  
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`MongoDB URI: ${MONGODB_URI}`);
  });
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down server...');
  if (client) {
    await client.close();
  }
  process.exit(0);
});

startServer().catch(console.error);
