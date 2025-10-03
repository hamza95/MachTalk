// server.js
require('dotenv').config();
const express = require('express');
const { MongoClient, ServerApiVersion } = require('mongodb');
const bcrypt = require('bcrypt');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// .env example:
// MONGODB_URI="mongodb+srv://<user>:<pass>@cluster0.gjubylu.mongodb.net/whatsapp_translator?retryWrites=true&w=majority&appName=MachTalk"
const MONGODB_URI = process.env.MONGODB_URI;
const DATABASE_NAME = 'whatsapp_translator';
const COLLECTION_NAME = 'users';

// Middleware
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
app.use(express.json());
app.options('*', cors());

let client;
let db;
let usersCollection;

// MongoDB connection
async function connectToMongoDB() {
  if (db) return db;

  if (!MONGODB_URI) {
    throw new Error('Missing MONGODB_URI in .env');
  }

  client = new MongoClient(MONGODB_URI, {
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    },
    maxPoolSize: 10,
  });

  await client.connect();
  db = client.db(DATABASE_NAME);
  await db.command({ ping: 1 });

  usersCollection = db.collection(COLLECTION_NAME);
  await usersCollection.createIndex({ email: 1 }, { unique: true });
  await usersCollection.createIndex({ isActive: 1 });

  console.log('✅ Connected to MongoDB Atlas and collection initialized');
  return db;
}

// User registration
app.post('/api/auth/signup', async (req, res) => {
  try {
    if (!usersCollection) return res.status(503).json({ error: 'Database not initialized' });

    const { email, password, displayName, confirmPassword } = req.body;
    if (!email || !password) {
      console.log('Validation failed: Missing email or password');
      return res.status(400).json({ error: 'Email and password are required' });
    }

    if (password !== confirmPassword) {
      console.log('Validation failed: Passwords do not match');
      return res.status(400).json({ error: 'Passwords do not match' });
    }

    const existingUser = await usersCollection.findOne({ email });
    if (existingUser) {
      console.log('User already exists');
      return res.status(409).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const now = Date.now();

    await usersCollection.updateMany({}, { $set: { isActive: false } });

    const user = {
      email,
      password: hashedPassword,
      displayName: displayName || email,
      createdAt: now,
      updatedAt: now,
      isActive: true,
    };

    const result = await usersCollection.insertOne(user);

    console.log('User created and signed in successfully');
    res.status(201).json({
      success: true,
      message: 'User created and signed in successfully',
      user: {
        email: user.email,
        displayName: user.displayName,
        createdAt: user.createdAt,
      },
      userId: result.insertedId,
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// User login
app.post('/api/auth/signin', async (req, res) => {
  try {
    if (!usersCollection) return res.status(503).json({ error: 'Database not initialized' });

    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await usersCollection.findOne({ email });
    if (!user) {
      console.log('Invalid credentials: user not found');
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      console.log('Invalid credentials: wrong password');
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    await usersCollection.updateMany({}, { $set: { isActive: false } });
    await usersCollection.updateOne(
      { email },
      { $set: { isActive: true, updatedAt: Date.now() } }
    );

    console.log('Login successful');
    res.json({
      success: true,
      message: 'Login successful',
      user: {
        email: user.email,
        displayName: user.displayName,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Signin error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get active user
app.get('/api/auth/active', async (req, res) => {
  try {
    if (!usersCollection) return res.status(503).json({ error: 'Database not initialized' });

    const activeUser = await usersCollection.findOne({ isActive: true });
    if (!activeUser) {
      console.log('No active user found');
      return res.status(404).json({ error: 'No active user' });
    }

    res.json({
      success: true,
      user: {
        email: activeUser.email,
        displayName: activeUser.displayName,
        createdAt: activeUser.createdAt,
      },
    });
  } catch (error) {
    console.error('Get active user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Logout
app.post('/api/auth/logout', async (req, res) => {
  try {
    if (!usersCollection) return res.status(503).json({ error: 'Database not initialized' });

    await usersCollection.updateMany({}, { $set: { isActive: false } });

    console.log('Logged out successfully');
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Root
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
      logout: '/api/auth/logout',
    },
  });
});

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({
    message: 'API is accessible from browser extension',
    timestamp: new Date().toISOString(),
    origin: req.headers.origin || 'unknown',
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Start server
async function startServer() {
  try {
    await connectToMongoDB();
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down server...');
  if (client) await client.close();
  process.exit(0);
});

startServer();
