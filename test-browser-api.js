// Test script to simulate browser extension API calls
const fetch = require('node-fetch');

async function testBrowserAPI() {
  console.log('Testing browser extension API calls...');
  
  try {
    // Test 1: Health check
    console.log('\n1. Testing health endpoint...');
    const healthResponse = await fetch('http://localhost:3000/api/health');
    const healthData = await healthResponse.json();
    console.log('Health check:', healthData);
    
    // Test 2: Active user
    console.log('\n2. Testing active user endpoint...');
    const activeResponse = await fetch('http://localhost:3000/api/auth/active');
    const activeData = await activeResponse.json();
    console.log('Active user:', activeData);
    
    // Test 3: Signup
    console.log('\n3. Testing signup endpoint...');
    const signupResponse = await fetch('http://localhost:3000/api/auth/signup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'browser-test@example.com',
        password: 'testpass123',
        displayName: 'Browser Test User',
        confirmPassword: 'testpass123'
      })
    });
    const signupData = await signupResponse.json();
    console.log('Signup result:', signupData);
    
    // Test 4: Signin
    console.log('\n4. Testing signin endpoint...');
    const signinResponse = await fetch('http://localhost:3000/api/auth/signin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'browser-test@example.com',
        password: 'testpass123'
      })
    });
    const signinData = await signinResponse.json();
    console.log('Signin result:', signinData);
    
    // Test 5: Active user after signin
    console.log('\n5. Testing active user after signin...');
    const activeAfterResponse = await fetch('http://localhost:3000/api/auth/active');
    const activeAfterData = await activeAfterResponse.json();
    console.log('Active user after signin:', activeAfterData);
    
    console.log('\n✅ All API tests completed successfully!');
    
  } catch (error) {
    console.error('❌ API test failed:', error);
  }
}

testBrowserAPI();
