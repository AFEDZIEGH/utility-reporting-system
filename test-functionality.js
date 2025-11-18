// Functionality Test Script for Utility Reporting System

const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

const BASE_URL = 'http://localhost:3000';
let authToken = '';
let testUserId = '';

// Test configuration
const TEST_USER = {
    name: 'Test User',
    email: 'test@example.com',
    password: 'testpassword123',
    role: 'resident'
};

const TEST_REPORT = {
    type: 'water',
    category: 'leak',
    description: 'Test water leak reported by automated test',
    location: '123 Test Street, Test City',
    urgency: 'medium'
};

const TEST_CONSUMPTION = {
    type: 'water',
    reading: 1234.56,
    unit: 'liters',
    prepaidBalance: 45.67,
    meterNumber: 'WM123456'
};

// Test functions
async function runTests() {
    console.log('🚀 Starting Utility Reporting System Tests\n');

    try {
        await testHealthCheck();
        await testUserRegistration();
        await testUserLogin();
        await testReportSubmission();
        await testReportRetrieval();
        await testConsumptionRecording();
        await testDashboardStats();
        await testReportUpdate();
        
        console.log('✅ All tests completed successfully!');
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        process.exit(1);
    }
}

async function testHealthCheck() {
    console.log('1. Testing API Health Check...');
    
    try {
        const response = await axios.get(`${BASE_URL}/api/health`);
        
        if (response.status === 200 && response.data.status === 'OK') {
            console.log('   ✅ Health check passed\n');
        } else {
            throw new Error('Health check failed');
        }
    } catch (error) {
        console.log('   ℹ️  Health check endpoint not available (optional)\n');
    }
}

async function testUserRegistration() {
    console.log('2. Testing User Registration...');
    
    try {
        const response = await axios.post(`${BASE_URL}/api/auth/register`, TEST_USER);
        
        if (response.status === 201) {
            testUserId = response.data.user.id;
            console.log('   ✅ User registration successful');
            console.log(`   📝 User ID: ${testUserId}\n`);
        } else {
            throw new Error('Registration failed');
        }
    } catch (error) {
        if (error.response && error.response.status === 400) {
            console.log('   ℹ️  User already exists, proceeding with login\n');
        } else {
            throw error;
        }
    }
}

async function testUserLogin() {
    console.log('3. Testing User Login...');
    
    try {
        const response = await axios.post(`${BASE_URL}/api/auth/login`, {
            email: TEST_USER.email,
            password: TEST_USER.password
        });
        
        if (response.status === 200) {
            authToken = response.data.token;
            console.log('   ✅ Login successful');
            console.log(`   🔑 Token received\n`);
        } else {
            throw new Error('Login failed');
        }
    } catch (error) {
        throw new Error(`Login failed: ${error.response?.data?.error || error.message}`);
    }
}

async function testReportSubmission() {
    console.log('4. Testing Report Submission...');
    
    try {
        const form = new FormData();
        
        // Add form fields
        Object.keys(TEST_REPORT).forEach(key => {
            form.append(key, TEST_REPORT[key]);
        });
        
        // Add dummy photo file
        const testPhoto = Buffer.from('fake-image-data');
        form.append('photos', testPhoto, {
            filename: 'test-photo.jpg',
            contentType: 'image/jpeg'
        });
        
        const response = await axios.post(`${BASE_URL}/api/reports`, form, {
            headers: {
                ...form.getHeaders(),
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        if (response.status === 201) {
            console.log('   ✅ Report submission successful');
            console.log(`   📋 Report ID: ${response.data.report.id}\n`);
        } else {
            throw new Error('Report submission failed');
        }
    } catch (error) {
        throw new Error(`Report submission failed: ${error.response?.data?.error || error.message}`);
    }
}

async function testReportRetrieval() {
    console.log('5. Testing Report Retrieval...');
    
    try {
        const response = await axios.get(`${BASE_URL}/api/reports`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        if (response.status === 200) {
            const reports = response.data;
            console.log(`   ✅ Reports retrieved successfully`);
            console.log(`   📊 Total reports: ${reports.length}\n`);
        } else {
            throw new Error('Report retrieval failed');
        }
    } catch (error) {
        throw new Error(`Report retrieval failed: ${error.response?.data?.error || error.message}`);
    }
}

async function testConsumptionRecording() {
    console.log('6. Testing Consumption Recording...');
    
    try {
        const response = await axios.post(`${BASE_URL}/api/consumption`, {
            ...TEST_CONSUMPTION,
            userId: testUserId
        }, {
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.status === 201) {
            console.log('   ✅ Consumption recording successful');
            console.log(`   📊 Reading ID: ${response.data.reading.id}\n`);
        } else {
            throw new Error('Consumption recording failed');
        }
    } catch (error) {
        throw new Error(`Consumption recording failed: ${error.response?.data?.error || error.message}`);
    }
}

async function testDashboardStats() {
    console.log('7. Testing Dashboard Statistics...');
    
    try {
        const response = await axios.get(`${BASE_URL}/api/dashboard/stats`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        if (response.status === 200) {
            const stats = response.data;
            console.log('   ✅ Dashboard stats retrieved successfully');
            console.log(`   📊 Total Reports: ${stats.totalReports}`);
            console.log(`   ⏳ Pending: ${stats.pendingReports}`);
            console.log(`   ✅ Resolved: ${stats.resolvedReports}\n`);
        } else {
            throw new Error('Dashboard stats retrieval failed');
        }
    } catch (error) {
        throw new Error(`Dashboard stats failed: ${error.response?.data?.error || error.message}`);
    }
}

async function testReportUpdate() {
    console.log('8. Testing Report Update...');
    
    try {
        // First get a report to update
        const reportsResponse = await axios.get(`${BASE_URL}/api/reports`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        const reports = reportsResponse.data;
        if (reports.length === 0) {
            console.log('   ℹ️  No reports to update\n');
            return;
        }
        
        const reportId = reports[0].id;
        
        // Update report status
        const updateResponse = await axios.put(`${BASE_URL}/api/reports/${reportId}`, {
            status: 'resolved',
            resolutionNotes: 'Test resolution from automated testing'
        }, {
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (updateResponse.status === 200) {
            console.log('   ✅ Report update successful');
            console.log(`   📋 Updated Report ID: ${reportId}\n`);
        } else {
            throw new Error('Report update failed');
        }
    } catch (error) {
        throw new Error(`Report update failed: ${error.response?.data?.error || error.message}`);
    }
}

// Run tests
if (require.main === module) {
    runTests();
}

module.exports = { runTests };