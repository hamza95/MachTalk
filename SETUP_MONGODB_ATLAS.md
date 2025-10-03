# MongoDB Atlas Setup for WhatsApp Web Translator

## 🔐 **IMPORTANT: Replace the Database Password**

You need to replace `<db_password>` in the connection string with your actual MongoDB Atlas password.

### Step 1: Get Your Database Password

1. Go to [MongoDB Atlas](https://cloud.mongodb.com/)
2. Sign in to your account
3. Navigate to your cluster: **WebTranslatorCluster**
4. Click on **"Database Access"** in the left sidebar
5. Find your user: **hamzaazmat619**
6. Click **"Edit"** to view or reset the password
7. Copy the password (or create a new one if needed)

### Step 2: Update Connection String

Replace `<db_password>` in the connection string with your actual password:

**Current connection string:**
```
mongodb+srv://hamzaazmat619:<db_password>@webtranslatorcluster.dxspjtq.mongodb.net/?retryWrites=true&w=majority&appName=WebTranslatorCluster
```

**Updated connection string (replace YOUR_ACTUAL_PASSWORD):**
```
mongodb+srv://hamzaazmat619:YOUR_ACTUAL_PASSWORD@webtranslatorcluster.dxspjtq.mongodb.net/?retryWrites=true&w=majority&appName=WebTranslatorCluster
```

### Step 3: Set Environment Variable (Recommended)

For security, set the connection string as an environment variable:

**Option A: Create a .env file (recommended)**
```bash
# Create .env file in your project root
echo "MONGODB_URI=mongodb+srv://hamzaazmat619:YOUR_ACTUAL_PASSWORD@webtranslatorcluster.dxspjtq.mongodb.net/?retryWrites=true&w=majority&appName=WebTranslatorCluster" > .env
```

**Option B: Set environment variable directly**
```bash
# macOS/Linux
export MONGODB_URI="mongodb+srv://hamzaazmat619:YOUR_ACTUAL_PASSWORD@webtranslatorcluster.dxspjtq.mongodb.net/?retryWrites=true&w=majority&appName=WebTranslatorCluster"

# Windows
set MONGODB_URI=mongodb+srv://hamzaazmat619:YOUR_ACTUAL_PASSWORD@webtranslatorcluster.dxspjtq.mongodb.net/?retryWrites=true&w=majority&appName=WebTranslatorCluster
```

### Step 4: Configure Network Access

1. In MongoDB Atlas, go to **"Network Access"**
2. Click **"Add IP Address"**
3. Add your current IP address or use **"0.0.0.0/0"** for development (not recommended for production)

### Step 5: Test the Connection

```bash
# Install dependencies
npm install

# Test MongoDB connection
npm run test:mongodb

# Start the server
npm start
```

## 🚀 **Quick Start Commands**

```bash
# 1. Install dependencies
npm install

# 2. Set your MongoDB password (replace YOUR_PASSWORD)
export MONGODB_URI="mongodb+srv://hamzaazmat619:YOUR_PASSWORD@webtranslatorcluster.dxspjtq.mongodb.net/?retryWrites=true&w=majority&appName=WebTranslatorCluster"

# 3. Test connection
npm run test:mongodb

# 4. Start server
npm start
```

## 🔒 **Security Best Practices**

1. **Never commit passwords to version control**
2. **Use environment variables for sensitive data**
3. **Restrict network access to specific IP addresses in production**
4. **Use strong, unique passwords**
5. **Enable MongoDB Atlas security features**

## 📊 **Database Information**

- **Cluster**: WebTranslatorCluster
- **Database**: whatsapp_translator
- **Collection**: users
- **Username**: hamzaazmat619

## 🛠 **Troubleshooting**

### Connection Issues
- Verify your password is correct
- Check network access settings in MongoDB Atlas
- Ensure your IP address is whitelisted

### Authentication Errors
- Double-check the username and password
- Verify the database user has read/write permissions

### Network Timeouts
- Check your internet connection
- Verify MongoDB Atlas cluster is running
- Check firewall settings

## 📝 **Next Steps**

1. Replace `<db_password>` with your actual password
2. Test the connection with `npm run test:mongodb`
3. Start the server with `npm start`
4. Test user registration and login through the extension

Your WhatsApp Web Translator will now store all user data securely in your MongoDB Atlas cluster!
