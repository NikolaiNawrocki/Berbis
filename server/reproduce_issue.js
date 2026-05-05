// const fetch = require('node-fetch'); // Removed dependency

const BASE_URL = 'http://localhost:5000/api';

async function testAuth() {
    const timestamp = Date.now();
    const email = `testuser_${timestamp}@example.com`;
    const password = 'Password123!';

    console.log(`--- Testing with email: ${email} ---`);

    // 1. Register
    console.log('1. Attempting Registration...');
    try {
        const regRes = await fetch(`${BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (!regRes.ok) {
            const err = await regRes.text();
            throw new Error(`Registration failed: ${regRes.status} ${err}`);
        }
        const regData = await regRes.json();
        console.log('   Registration SUCCESS. User ID:', regData.user.id);
    } catch (err) {
        console.error('   Registration ERROR:', err.message);
        return;
    }

    // 2. Login (Exact match)
    console.log('2. Attempting Login (Exact Match)...');
    try {
        const loginRes = await fetch(`${BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (!loginRes.ok) {
            const err = await loginRes.text();
            console.error(`   Login (Exact) FAILED: ${loginRes.status} ${err}`);
        } else {
            console.log('   Login (Exact) SUCCESS');
        }
    } catch (err) {
        console.error('   Login (Exact) ERROR:', err.message);
    }

    // 3. Login (Case mismatch - Uppercase Email)
    const upperEmail = email.toUpperCase();
    console.log(`3. Attempting Login (Case Mismatch: ${upperEmail})...`);
    try {
        const loginRes = await fetch(`${BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: upperEmail, password })
        });

        if (!loginRes.ok) {
            const err = await loginRes.text();
            console.error(`   Login (Case Mismatch) FAILED: ${loginRes.status} ${err}`);
        } else {
            console.log('   Login (Case Mismatch) SUCCESS');
        }
    } catch (err) {
        console.error('   Login (Case Mismatch) ERROR:', err.message);
    }

    // 4. Login (Whitespace mismatch)
    const spacedEmail = ` ${email} `;
    console.log(`4. Attempting Login (Whitespace: '${spacedEmail}')...`);
    try {
        const loginRes = await fetch(`${BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: spacedEmail, password })
        });

        if (!loginRes.ok) {
            const err = await loginRes.text();
            console.error(`   Login (Whitespace) FAILED: ${loginRes.status} ${err}`);
        } else {
            console.log('   Login (Whitespace) SUCCESS');
        }
    } catch (err) {
        console.error('   Login (Whitespace) ERROR:', err.message);
    }
}

// Check if node-fetch is needed or if global fetch exists
if (!globalThis.fetch) {
    try {
        globalThis.fetch = require('node-fetch');
    } catch (e) {
        console.error("Please install node-fetch or use a Node version with built-in fetch (v18+)");
    }
}

testAuth();
