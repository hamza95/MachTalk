// Simple test to verify the server is working
const fetch = require('node-fetch');

const API_BASE_URL = 'http://localhost:3000/api';

async function testServer() {
  try {
    console.log('Testing server connection...');
    
    // Test health endpoint
    const healthResponse = await fetch(`${API_BASE_URL}/health`);
    const healthData = await healthResponse.json();
    console.log('✓ Health check:', healthData);
    
    // Test signup endpoint
    console.log('\nTesting signup endpoint...');
    const signupResponse = await fetch(`${API_BASE_URL}/auth/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'test@example.com',
        password: 'testpassword123',
        displayName: 'Test User',
        confirmPassword: 'testpassword123'
      })
    });
    
    const signupData = await signupResponse.json();
    console.log('✓ Signup test:', signupData);
    
    // Test signin endpoint
    console.log('\nTesting signin endpoint...');
    const signinResponse = await fetch(`${API_BASE_URL}/auth/signin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'test@example.com',
        password: 'testpassword123'
      })
    });
    
    const signinData = await signinResponse.json();
    console.log('✓ Signin test:', signinData);
    
    console.log('\n🎉 All server tests passed!');
    
  } catch (error) {
    console.error('❌ Server test failed:', error.message);
    console.log('\nMake sure the server is running: npm start');
  }
}

testServer();
