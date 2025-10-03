# MongoDB Setup for WhatsApp Web Translator

This document explains how to set up MongoDB authentication for the WhatsApp Web Translator extension.

## Prerequisites

1. **MongoDB**: Install MongoDB locally or use MongoDB Atlas
2. **Node.js**: Version 16 or higher
3. **npm**: Package manager

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start MongoDB (if running locally):
```bash
# On macOS with Homebrew
brew services start mongodb-community

# On Ubuntu/Debian
sudo systemctl start mongod

# On Windows
net start MongoDB
```

3. Start the API server:
```bash
npm start
```

The server will start on `http://localhost:3000` by default.

## Configuration

### Environment Variables

You can configure the following environment variables:

- `MONGODB_URI`: MongoDB connection string (default: `mongodb://localhost:27017`)
- `PORT`: Server port (default: `3000`)
- `API_BASE_URL`: API base URL for the extension (default: `http://localhost:3000/api`)

### Example with MongoDB Atlas

```bash
MONGODB_URI="mongodb+srv://username:password@cluster.mongodb.net/whatsapp_translator" npm start
```

## Database Schema

The extension uses the following MongoDB collections:

### Users Collection (`users`)

```javascript
{
  _id: ObjectId,
  email: String (unique, indexed),
  password: String (bcrypt hashed),
  displayName: String,
  createdAt: Number (timestamp),
  updatedAt: Number (timestamp),
  isActive: Boolean (indexed)
}
```

## API Endpoints

The server provides the following REST API endpoints:

### Authentication

- `POST /api/auth/signup` - User registration
- `POST /api/auth/signin` - User login
- `GET /api/auth/active` - Get active user
- `POST /api/auth/logout` - User logout

### Health Check

- `GET /api/health` - Server health status

## Security Features

1. **Password Hashing**: Uses bcrypt with salt rounds of 12
2. **Input Validation**: Email and password validation
3. **Unique Constraints**: Email addresses are unique
4. **CORS**: Cross-origin requests are handled
5. **Error Handling**: Comprehensive error handling and logging

## Usage in Extension

The extension automatically uses the API-based authentication when the MongoDB setup is active. Users can:

1. **Sign Up**: Create new accounts with email and password
2. **Sign In**: Login with existing credentials
3. **Auto-login**: The extension remembers the active session
4. **Logout**: Clear the active session

## Development

### Running Tests

```bash
npm test
```

### Debugging

Enable debug logging by setting the log level in the browser console:

```javascript
localStorage.setItem('wat_debug', 'true');
```

## Troubleshooting

### Common Issues

1. **MongoDB Connection Failed**
   - Ensure MongoDB is running
   - Check the connection string
   - Verify network connectivity

2. **API Server Not Starting**
   - Check if port 3000 is available
   - Verify all dependencies are installed
   - Check for syntax errors in server.js

3. **Extension Not Connecting to API**
   - Ensure the API server is running
   - Check the API_BASE_URL configuration
   - Verify CORS settings

### Logs

Check the browser console and server logs for detailed error information.

## Production Deployment

For production deployment:

1. Use a production MongoDB instance (MongoDB Atlas recommended)
2. Set up proper environment variables
3. Configure HTTPS for the API server
4. Set up proper logging and monitoring
5. Implement rate limiting and additional security measures

## Migration from Local Storage

The extension automatically migrates from local storage to MongoDB when the API server is available. No manual migration is required.
