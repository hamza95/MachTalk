// Configuration example for WhatsApp Web Translator with MongoDB
module.exports = {
  // MongoDB Configuration
  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb+srv://hamzaazmat619:1234ABCD@webtranslatorcluster.dxspjtq.mongodb.net/?retryWrites=true&w=majority&appName=WebTranslatorCluster',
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
