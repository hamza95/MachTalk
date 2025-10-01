// Configuration example for WhatsApp Web Translator with MongoDB
module.exports = {
  // MongoDB Configuration
  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb+srv://hamzaazmat619_db_user:EHbTxnXhKVZG0Pnx@cluster0.gjubylu.mongodb.net/',
    database: 'whatsapp_translator',
    collection: 'users'
  },
  
  // Server Configuration
  server: {
    port: process.env.PORT || 3000,
    host: process.env.HOST || 'localhost'
  },
  
  // API Configuration
  api: {
    baseUrl: process.env.API_BASE_URL || 'http://localhost:3000/api'
  },
  
  // Security Configuration
  security: {
    bcryptRounds: 12,
    corsOrigin: process.env.CORS_ORIGIN || '*'
  }
};
