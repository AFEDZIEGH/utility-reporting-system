// Utility Reporting & Monitoring System - Main JavaScript

// Global Variables
let currentUser = null;
let socket = null;
let map = null;
let marker = null;
let reports = [];
let consumption = [];

// Initialize Application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

async function initializeApp() {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    if (token) {
        try {
            const response = await fetch('/api/auth/verify', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                currentUser = data.user;
                showMainApplication();
                initializeSocket();
                loadDashboardData();
            } else {
                localStorage.removeItem('token');
                showLoginSection();
            }
        } catch (error) {
            console.error('Token verification failed:', error);
            showLoginSection();
        }
    } else {
        showLoginSection();
    }

    // Initialize event listeners
    initializeEventListeners();
}

// Event Listeners
function initializeEventListeners() {
    // Auth tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const tabType = this.dataset.tab;
            switchTab(tabType);
        });
    });

    // Navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const section = this.dataset.section;
            showSection(section);
        });
    });

    // Auth forms
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('registerForm').addEventListener('submit', handleRegister);

    // Report form
    document.getElementById('reportForm').addEventListener('submit', handleReportSubmit);

    // Consumption forms
    document.getElementById('waterForm').addEventListener('submit', function(e) {
        handleConsumptionSubmit(e, 'water');
    });
    document.getElementById('electricityForm').addEventListener('submit', function(e) {
        handleConsumptionSubmit(e, 'electricity');
    });

    // Photo upload
    document.getElementById('photoInput').addEventListener('change', handlePhotoUpload);

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);

    // Filters
    document.getElementById('statusFilter').addEventListener('change', filterReports);
    document.getElementById('typeFilter').addEventListener('change', filterReports);

    // Tracking tabs
    document.querySelectorAll('.tracking-tabs .tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const tab = this.dataset.tab;
            switchTrackingTab(tab);
        });
    });

    // Provider tabs
    document.querySelectorAll('.provider-tabs .tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const tab = this.dataset.tab;
            switchProviderTab(tab);
        });
    });

    // Technician tabs
    document.querySelectorAll('.technician-tabs .tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const tab = this.dataset.tab;
            switchTechnicianTab(tab);
        });
    });

    // Role change handler for registration
    window.handleRoleChange = handleRoleChange;
}

// Authentication Functions
function switchTab(tabType) {
    // Update tab buttons
    document.querySelectorAll('.login-tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabType}"]`).classList.add('active');

    // Update forms
    document.querySelectorAll('.auth-form').forEach(form => {
        form.classList.remove('active');
    });
    document.getElementById(`${tabType}Form`).classList.add('active');
}

async function handleLogin(e) {
    e.preventDefault();
    showLoading();

    const formData = new FormData(e.target);
    const loginData = {
        email: formData.get('email'),
        password: formData.get('password')
    };

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(loginData)
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;

            // 👋 Personalized Welcome Message
            const userName = currentUser.name || "User";
            const welcomeMessage = `Welcome, ${userName}! Let's fix something today 👷🏽‍♂️`;
            
            // If there's an element to display it, show there
            const welcomeDiv = document.getElementById('welcomeMessage');
            if (welcomeDiv) {
                welcomeDiv.textContent = welcomeMessage;
            } else {
                // fallback alert (optional)
                showNotification(welcomeMessage, 'success');
            }

            showMainApplication();
            initializeSocket();
            loadDashboardData();
            showNotification('Login successful!', 'success');
        } else {
            showNotification(data.error || 'Login failed', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showNotification('Network error. Please try again.', 'error');
    } finally {
        hideLoading();
    }
}


async function handleRegister(e) {
    e.preventDefault();
    showLoading();

    const formData = new FormData(e.target);
    const registerData = {
        name: formData.get('name'),
        email: formData.get('email'),
        password: formData.get('password'),
        role: formData.get('role')
    };

    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(registerData)
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            showMainApplication();
            initializeSocket();
            loadDashboardData();
            showNotification('Registration successful!', 'success');
        } else {
            showNotification(data.error || 'Registration failed', 'error');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showNotification('Network error. Please try again.', 'error');
    } finally {
        hideLoading();
    }
}

function handleLogout() {
    localStorage.removeItem('token');
    currentUser = null;
    if (socket) {
        socket.disconnect();
    }
    showLoginSection();
    showNotification('Logged out successfully', 'success');
}

// UI Navigation Functions
function showLoginSection() {
    document.getElementById('loginSection').classList.add('active');
    document.querySelectorAll('.section:not(#loginSection)').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById('userName').textContent = 'Guest';
    document.getElementById('logoutBtn').style.display = 'none';
}

function showMainApplication() {
    document.getElementById('loginSection').classList.remove('active');
    document.getElementById('dashboard').classList.add('active');
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('logoutBtn').style.display = 'block';
    
    // Set role-based visibility
    document.body.className = `${currentUser.role}-role`;
    
    // Update navigation based on role
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    document.querySelector('[data-section="dashboard"]').classList.add('active');
    
    // Show/hide navigation items based on role
    if (currentUser.role === 'provider') {
        document.getElementById('reports').querySelector('.section-header h1').innerHTML = 
            '<i class="fas fa-list"></i> All Reports';
        document.getElementById('reports').querySelector('.section-header p').textContent = 
            'Monitor all utility reports and assignments';
    } else if (currentUser.role === 'technician') {
        document.getElementById('reports').querySelector('.section-header h1').innerHTML = 
            '<i class="fas fa-list"></i> My Job History';
        document.getElementById('reports').querySelector('.section-header p').textContent = 
            'View your completed and assigned jobs';
    } else {
        document.getElementById('reports').querySelector('.section-header h1').innerHTML = 
            '<i class="fas fa-list"></i> My Reports';
        document.getElementById('reports').querySelector('.section-header p').textContent = 
            'Track the status of your utility reports';
    }
}

function showSection(sectionName) {
    // Update navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

    // Update sections
    document.querySelectorAll('.section:not(#loginSection)').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionName).classList.add('active');

    // Load section-specific data
    switch(sectionName) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'reports':
            loadUserReports();
            break;
        case 'report':
            initializeMap();
            break;
        case 'tracking':
            loadConsumptionData();
            break;
        case 'provider':
            loadPendingReports();
            break;
        case 'technician':
            loadMyAssignments();
            break;
    }
}

// Socket.IO Functions
function initializeSocket() {
    socket = io();
    
    socket.on('connect', () => {
        console.log('Connected to server');
        socket.emit('joinUserRoom', currentUser.id);
    });

    socket.on('newReport', (report) => {
        if (currentUser.role === 'utility_provider' || report.userId === currentUser.id) {
            showNotification(`New ${report.type} report: ${report.category}`, 'info');
            if (document.getElementById('dashboard').classList.contains('active')) {
                loadDashboardData();
            }
        }
    });

    socket.on('reportUpdated', (report) => {
        if (report.userId === currentUser.id) {
            showNotification(`Report status updated: ${report.status}`, 'info');
            loadUserReports();
        }
    });

    socket.on('lowBalanceAlert', (alert) => {
        if (alert.userId === currentUser.id) {
            showNotification(alert.message, 'warning');
        }
    });
}

// Dashboard Functions
async function loadDashboardData() {
    try {
        const response = await fetch('/api/dashboard/stats', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

       const stats = await response.json();

// Update stats
document.getElementById('waterReports').textContent = stats.waterReports;
document.getElementById('electricityReports').textContent = stats.electricityReports;

const pendingText = stats.pendingReports > 0
  ? `${stats.pendingReports} Pending Reports`
  : "You're all set — no issues pending 🎉";

const pendingEl = document.getElementById('pendingReports');
pendingEl.textContent = pendingText;

// Optional: change color dynamically
if (stats.pendingReports === 0) {
  pendingEl.style.color = '#16a34a'; // green when all clear
} else {
  pendingEl.style.color = '#2c3e50'; // default dark
}

document.getElementById('resolvedReports').textContent = stats.resolvedReports;

// Load recent reports
loadRecentReports(stats.recentReports);

    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
}

function loadRecentReports(recentReports) {
    const container = document.getElementById('recentReportsList');
    
    if (recentReports.length === 0) {
        container.innerHTML = '<p class="text-center">No reports yet</p>';
        return;
    }

    container.innerHTML = recentReports.map(report => `
        <div class="report-item">
            <div class="report-info">
                <h4>${report.category.charAt(0).toUpperCase() + report.category.slice(1)} - ${report.type}</h4>
                <div class="report-meta">
                    <span><i class="fas fa-map-marker-alt"></i> ${report.location}</span>
                    <span><i class="fas fa-clock"></i> ${formatDate(report.createdAt)}</span>
                </div>
            </div>
            <span class="status-badge ${report.status.replace('_', '-')}">${report.status}</span>
        </div>
    `).join('');
}

// Report Functions
async function handleReportSubmit(e) {
    e.preventDefault();
    showLoading();

    const formData = new FormData(e.target);
    
    const reportData = {
        type: formData.get('type'),
        category: formData.get('category'),
        description: formData.get('description'),
        location: formData.get('location'),
        urgency: formData.get('urgency'),
        coordinates: document.getElementById('coordinatesInput').value
    };

    try {
        const response = await fetch('/api/reports', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: formData
        });

        const data = await response.json();

        if (response.ok) {
            showNotification('Report submitted successfully!', 'success');
            e.target.reset();
            document.getElementById('photoPreview').innerHTML = `
                <div class="photo-placeholder">
                    <i class="fas fa-camera"></i>
                    <p>Click to add photos</p>
                </div>
            `;
            if (marker) {
                map.removeLayer(marker);
                marker = null;
            }
            showSection('reports');
        } else {
            showNotification(data.error || 'Failed to submit report', 'error');
        }
    } catch (error) {
        console.error('Report submission error:', error);
        showNotification('Network error. Please try again.', 'error');
    } finally {
        hideLoading();
    }
}

function handlePhotoUpload(e) {
    const files = Array.from(e.target.files);
    const preview = document.getElementById('photoPreview');
    
    if (files.length === 0) {
        preview.innerHTML = `
            <div class="photo-placeholder">
                <i class="fas fa-camera"></i>
                <p>Click to add photos</p>
            </div>
        `;
        return;
    }

    preview.innerHTML = files.map(file => {
        const url = URL.createObjectURL(file);
        return `
            <div class="photo-preview-item">
                <img src="${url}" alt="${file.name}" class="report-photo">
            </div>
        `;
    }).join('');
}

// Map Functions
function initializeMap() {
    if (map) {
        map.remove();
    }

    // Center on Ghana (Accra coordinates)
    map = L.map('mapContainer').setView([5.6037, -0.1870], 11);

    // Use OpenStreetMap tiles (free and reliable)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
    }).addTo(map);

    // Add Ghana-specific location markers for major cities
    const ghanaCities = [
        { name: 'Accra', coords: [5.6037, -0.1870], popup: 'Accra - Capital City' },
        { name: 'Kumasi', coords: [6.6885, -1.6244], popup: 'Kumasi' },
        { name: 'Takoradi', coords: [4.8794, -1.7578], popup: 'Takoradi' },
        { name: 'Tamale', coords: [9.4009, -0.8393], popup: 'Tamale' }
    ];

    // Add markers for major Ghanaian cities
    ghanaCities.forEach(city => {
        const cityMarker = L.marker(city.coords).addTo(map);
        cityMarker.bindPopup(city.popup);
    });

    // Map click event for issue location
    map.on('click', function(e) {
        if (marker) {
            map.removeLayer(marker);
        }

        marker = L.marker([e.latlng.lat, e.latlng.lng]).addTo(map);
        
        // Create a more informative popup
        const popupContent = `
            <div style="text-align: center;">
                <strong>Issue Location</strong><br>
                Lat: ${e.latlng.lat.toFixed(6)}<br>
                Lng: ${e.latlng.lng.toFixed(6)}<br>
                <small>Click to confirm location</small>
            </div>
        `;
        marker.bindPopup(popupContent).openPopup();
        
        document.getElementById('coordinatesInput').value = 
            JSON.stringify({ lat: e.latlng.lat, lng: e.latlng.lng });
    });

    // Add location search functionality
    addLocationSearch();
}

// Add location search for Ghana
function addLocationSearch() {
    // Create a simple search box for Ghanaian locations
    const searchContainer = document.createElement('div');
    searchContainer.style.cssText = `
        position: absolute;
        top: 10px;
        right: 10px;
        z-index: 1000;
        background: white;
        padding: 10px;
        border-radius: 5px;
        box-shadow: 0 2px 5px rgba(0,0,0,0.3);
    `;
    
    searchContainer.innerHTML = `
        <input type="text" id="locationSearch" placeholder="Search Ghana location..." 
               style="width: 200px; padding: 5px; border: 1px solid #ccc; border-radius: 3px;">
        <button onclick="searchLocation()" style="margin-left: 5px; padding: 5px 10px; background: #2563eb; color: white; border: none; border-radius: 3px; cursor: pointer;">Search</button>
    `;
    
    // Insert search box into map container
    const mapContainer = document.getElementById('mapContainer');
    mapContainer.appendChild(searchContainer);
    
    // Add enter key support for search
    document.getElementById('locationSearch').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            searchLocation();
        }
    });
}

// Search for Ghanaian locations
function searchLocation() {
    const searchTerm = document.getElementById('locationSearch').value.toLowerCase();
    
    // Ghana location database
    const ghanaLocations = {
        'accra': [5.6037, -0.1870],
        'kumasi': [6.6885, -1.6244],
        'takoradi': [4.8794, -1.7578],
        'tamale': [9.4009, -0.8393],
        'cape coast': [5.1055, -1.2466],
        'tema': [5.6678, -0.0165],
        'ashaiman': [5.7075, -0.0300],
        'madina': [5.6586, -0.1492],
        'labone': [5.5700, -0.1900],
        'osu': [5.5500, -0.1800],
        'teshie': [5.5700, -0.1400],
        'legon': [5.6500, -0.1800],
        'dansoman': [5.5500, -0.2400],
        'kaneshie': [5.5800, -0.2400],
        'aburi': [5.8800, -0.0800],
        'nsawam': [5.8000, -0.3500],
        'koforidua': [6.0833, -0.2500],
        'ho': [6.6000, 0.4667],
        'sunyani': [7.3333, -2.3333],
        'bolgatanga': [10.7833, -0.8500],
        'wa': [10.0667, -2.5000]
    };
    
    if (ghanaLocations[searchTerm]) {
        const coords = ghanaLocations[searchTerm];
        map.setView(coords, 13);
        
        if (marker) {
            map.removeLayer(marker);
        }
        
        marker = L.marker(coords).addTo(map);
        marker.bindPopup(`<strong>${searchTerm.charAt(0).toUpperCase() + searchTerm.slice(1)}</strong><br>Issue Location`).openPopup();
        
        document.getElementById('coordinatesInput').value = 
            JSON.stringify({ lat: coords[0], lng: coords[1] });
            
        document.getElementById('locationSearch').value = '';
    } else {
        // Show a notification for locations not found
        showNotification('Location not found. Try: Accra, Kumasi, Takoradi, Tamale, etc.', 'warning');
    }
}

// Consumption Tracking Functions
async function handleConsumptionSubmit(e, type) {
    e.preventDefault();
    showLoading();

    const formData = new FormData(e.target);
    const consumptionData = {
        userId: currentUser.id,
        type: type,
        reading: parseFloat(formData.get('reading')),
        unit: formData.get('unit'),
        prepaidBalance: parseFloat(formData.get('prepaidBalance')) || null,
        meterNumber: formData.get('meterNumber')
    };

    try {
        const response = await fetch('/api/consumption', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(consumptionData)
        });

        const data = await response.json();

        if (response.ok) {
            showNotification(`${type.charAt(0).toUpperCase() + type.slice(1)} reading recorded!`, 'success');
            e.target.reset();
            loadConsumptionData();
        } else {
            showNotification(data.error || 'Failed to record reading', 'error');
        }
    } catch (error) {
        console.error('Consumption recording error:', error);
        showNotification('Network error. Please try again.', 'error');
    } finally {
        hideLoading();
    }
}

async function loadConsumptionData() {
    try {
        const response = await fetch(`/api/consumption/${currentUser.id}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        const data = await response.json();
        consumption = data;

        // Update charts (placeholder for now)
        updateConsumptionCharts();

    } catch (error) {
        console.error('Error loading consumption data:', error);
    }
}

function updateConsumptionCharts() {
    const waterData = consumption.filter(c => c.type === 'water');
    const electricityData = consumption.filter(c => c.type === 'electricity');

    // Update water chart placeholder
    if (waterData.length > 0) {
        document.getElementById('waterChart').innerHTML = `
            <div class="chart-summary">
                <h4>Recent Water Usage</h4>
                <p>Total readings: ${waterData.length}</p>
                <p>Latest reading: ${waterData[waterData.length - 1].reading} ${waterData[waterData.length - 1].unit}</p>
                ${waterData[waterData.length - 1].prepaidBalance ? 
                    `<p>Balance: $${waterData[waterData.length - 1].prepaidBalance}</p>` : ''}
            </div>
        `;
    }

    // Update electricity chart placeholder
    if (electricityData.length > 0) {
        document.getElementById('electricityChart').innerHTML = `
            <div class="chart-summary">
                <h4>Recent Electricity Usage</h4>
                <p>Total readings: ${electricityData.length}</p>
                <p>Latest reading: ${electricityData[electricityData.length - 1].reading} ${electricityData[electricityData.length - 1].unit}</p>
                ${electricityData[electricityData.length - 1].prepaidBalance ? 
                    `<p>Balance: $${electricityData[electricityData.length - 1].prepaidBalance}</p>` : ''}
            </div>
        `;
    }
}

// Reports Management Functions
async function loadUserReports() {
    try {
        const response = await fetch('/api/reports', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        const data = await response.json();
        reports = data;
        displayReports(reports);

    } catch (error) {
        console.error('Error loading reports:', error);
    }
}

function displayReports(reportsToDisplay) {
    const container = document.getElementById('userReportsList');
    
    if (reportsToDisplay.length === 0) {
        container.innerHTML = '<p class="text-center">No reports found</p>';
        return;
    }

    container.innerHTML = reportsToDisplay.map(report => `
        <div class="report-card fade-in">
            <div class="report-header">
                <div>
                    <div class="report-title">
                        ${report.category.charAt(0).toUpperCase() + report.category.slice(1)} - ${report.type}
                    </div>
                    <span class="status-badge ${report.status.replace('_', '-')}">${report.status}</span>
                </div>
                <div style="text-align: right;">
                    <small style="color: #6b7280;">${formatDate(report.createdAt)}</small>
                </div>
            </div>

            <div class="report-details">
                <div class="detail-item">
                    <span class="detail-label">Location</span>
                    <span class="detail-value">${report.location}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Urgency</span>
                    <span class="detail-value">${report.urgency.charAt(0).toUpperCase() + report.urgency.slice(1)}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Report ID</span>
                    <span class="detail-value">#${report.id.substring(0, 8)}</span>
                </div>
            </div>

            <div class="report-description">
                ${report.description}
            </div>

            ${report.photos && report.photos.length > 0 ? `
                <div class="report-photos">
                    ${report.photos.map(photo => `
                        <img src="${photo}" alt="Report photo" class="report-photo" 
                             onclick="window.open('${photo}', '_blank')">
                    `).join('')}
                </div>
            ` : ''}

            ${report.status !== 'resolved' ? `
                <div class="form-actions">
                    <button class="btn btn-secondary" onclick="updateReportStatus('${report.id}', 'resolved')">
                        <i class="fas fa-check"></i> Mark as Resolved
                    </button>
                </div>
            ` : ''}
        </div>
    `).join('');
}

function filterReports() {
    const statusFilter = document.getElementById('statusFilter').value;
    const typeFilter = document.getElementById('typeFilter').value;

    let filteredReports = reports;

    if (statusFilter) {
        filteredReports = filteredReports.filter(r => r.status === statusFilter);
    }

    if (typeFilter) {
        filteredReports = filteredReports.filter(r => r.type === typeFilter);
    }

    displayReports(filteredReports);
}

async function updateReportStatus(reportId, newStatus) {
    try {
        const response = await fetch(`/api/reports/${reportId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: newStatus })
        });

        const data = await response.json();

        if (response.ok) {
            showNotification('Report status updated!', 'success');
            loadUserReports();
        } else {
            showNotification(data.error || 'Failed to update status', 'error');
        }
    } catch (error) {
        console.error('Status update error:', error);
        showNotification('Network error. Please try again.', 'error');
    }
}

// Utility Functions
function showNotification(message, type = 'success') {
    const toast = document.getElementById('notificationToast');
    const toastMessage = document.getElementById('toastMessage');
    
    toast.className = `notification-toast ${type}`;
    toastMessage.textContent = message;
    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function showLoading() {
    document.getElementById('loadingOverlay').classList.add('active');
}

function hideLoading() {
    document.getElementById('loadingOverlay').classList.remove('active');
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
        const hours = Math.floor(diffTime / (1000 * 60 * 60));
        if (hours === 0) {
            const minutes = Math.floor(diffTime / (1000 * 60));
            return minutes <= 1 ? 'Just now' : `${minutes} minutes ago`;
        }
        return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
    } else if (diffDays === 1) {
        return 'Yesterday';
    } else if (diffDays < 7) {
        return `${diffDays} days ago`;
    } else {
        return date.toLocaleDateString();
    }
}

function quickReport(type, category) {
    showSection('report');
    
    // Pre-fill the form
    setTimeout(() => {
        document.querySelector('select[name="type"]').value = type;
        document.querySelector('select[name="category"]').value = category;
        document.querySelector('textarea[name="description"]').focus();
    }, 100);
}

function resetForm() {
    document.getElementById('reportForm').reset();
    document.getElementById('photoPreview').innerHTML = `
        <div class="photo-placeholder">
            <i class="fas fa-camera"></i>
            <p>Click to add photos</p>
        </div>
    `;
    if (marker) {
        map.removeLayer(marker);
        marker = null;
    }
    document.getElementById('coordinatesInput').value = '';
}

function switchTrackingTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tracking-tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update content
    document.querySelectorAll('.tracking-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(tabName).classList.add('active');
}

function switchProviderTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.provider-tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update content
    document.querySelectorAll('.provider-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(tabName).classList.add('active');

    // Load tab-specific data
    switch(tabName) {
        case 'pending-reports':
            loadPendingReports();
            break;
        case 'technicians':
            loadTechnicians();
            break;
        case 'all-reports':
            loadAllReports();
            break;
    }
}

function switchTechnicianTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.technician-tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update content
    document.querySelectorAll('.technician-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(tabName).classList.add('active');

    // Load tab-specific data
    switch(tabName) {
        case 'my-assignments':
            loadMyAssignments();
            break;
        case 'completed-jobs':
            loadCompletedJobs();
            break;
    }
}

function handleRoleChange() {
    const roleSelect = document.getElementById('roleSelect');
    const phoneGroup = document.getElementById('phoneGroup');
    const specializationGroup = document.getElementById('specializationGroup');
    
    if (roleSelect.value === 'technician') {
        phoneGroup.style.display = 'block';
        specializationGroup.style.display = 'block';
        document.querySelector('input[name="phone"]').required = true;
        document.querySelector('select[name="specialization"]').required = true;
    } else if (roleSelect.value === 'provider') {
        phoneGroup.style.display = 'block';
        specializationGroup.style.display = 'none';
        document.querySelector('input[name="phone"]').required = true;
        document.querySelector('select[name="specialization"]').required = false;
    } else {
        phoneGroup.style.display = 'none';
        specializationGroup.style.display = 'none';
        document.querySelector('input[name="phone"]').required = false;
        document.querySelector('select[name="specialization"]').required = false;
    }
}

// Provider Management Functions
async function loadPendingReports() {
    try {
        const response = await fetch('/api/reports', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        const data = await response.json();
        const pendingReports = data.filter(r => r.status === 'pending');
        displayPendingReports(pendingReports);
    } catch (error) {
        console.error('Error loading pending reports:', error);
    }
}

async function loadTechnicians() {
    try {
        const response = await fetch('/api/technicians', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        const technicians = await response.json();
        displayTechnicians(technicians);
    } catch (error) {
        console.error('Error loading technicians:', error);
    }
}

async function loadAllReports() {
    try {
        const response = await fetch('/api/reports', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        const reports = await response.json();
        displayAllProviderReports(reports);
    } catch (error) {
        console.error('Error loading all reports:', error);
    }
}

async function assignReportToTechnician(reportId, technicianId) {
    try {
        const response = await fetch(`/api/reports/${reportId}/assign`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                technicianId: technicianId,
                notes: 'Assigned by provider'
            })
        });

        const data = await response.json();

        if (response.ok) {
            showNotification('Report assigned successfully!', 'success');
            loadPendingReports();
            loadAllReports();
        } else {
            showNotification(data.error || 'Failed to assign report', 'error');
        }
    } catch (error) {
        console.error('Assignment error:', error);
        showNotification('Network error. Please try again.', 'error');
    }
}

// Technician Functions
async function loadMyAssignments() {
    try {
        const response = await fetch('/api/reports', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        const data = await response.json();
        const activeJobs = data.filter(r => ['assigned', 'in-progress'].includes(r.status));
        displayMyAssignments(activeJobs);
    } catch (error) {
        console.error('Error loading assignments:', error);
    }
}

async function loadCompletedJobs() {
    try {
        const response = await fetch('/api/reports', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        const data = await response.json();
        const completedJobs = data.filter(r => ['completed', 'resolved'].includes(r.status));
        displayCompletedJobs(completedJobs);
    } catch (error) {
        console.error('Error loading completed jobs:', error);
    }
}

async function acceptAssignment(reportId, notes) {
    try {
        const response = await fetch(`/api/reports/${reportId}/accept`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ notes: notes })
        });

        const data = await response.json();

        if (response.ok) {
            showNotification('Assignment accepted!', 'success');
            loadMyAssignments();
        } else {
            showNotification(data.error || 'Failed to accept assignment', 'error');
        }
    } catch (error) {
        console.error('Accept error:', error);
        showNotification('Network error. Please try again.', 'error');
    }
}

async function completeWork(reportId, completionNotes, workCompleted) {
    try {
        const response = await fetch(`/api/reports/${reportId}/complete`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                completionNotes: completionNotes,
                workCompleted: workCompleted
            })
        });

        const data = await response.json();

        if (response.ok) {
            showNotification('Work completed successfully!', 'success');
            loadMyAssignments();
            loadCompletedJobs();
        } else {
            showNotification(data.error || 'Failed to complete work', 'error');
        }
    } catch (error) {
        console.error('Complete error:', error);
        showNotification('Network error. Please try again.', 'error');
    }
}

// Provider verification function
async function verifyCompletion(reportId, verificationNotes, rating) {
    try {
        const response = await fetch(`/api/reports/${reportId}/verify`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                verificationNotes: verificationNotes,
                rating: rating
            })
        });

        const data = await response.json();

        if (response.ok) {
            showNotification('Report verified and resolved!', 'success');
            loadAllReports();
        } else {
            showNotification(data.error || 'Failed to verify completion', 'error');
        }
    } catch (error) {
        console.error('Verification error:', error);
        showNotification('Network error. Please try again.', 'error');
    }
}

// Display Functions
function displayPendingReports(reports) {
    const container = document.getElementById('pendingReportsList');
    
    if (reports.length === 0) {
        container.innerHTML = '<p class="text-center">No pending reports</p>';
        return;
    }

    container.innerHTML = reports.map(report => `
        <div class="job-card">
            <div class="job-header">
                <div class="job-title">
                    ${report.category.charAt(0).toUpperCase() + report.category.slice(1)} - ${report.type}
                </div>
                <span class="job-priority ${report.urgency}">${report.urgency}</span>
            </div>
            <div class="report-details">
                <div class="detail-item">
                    <span class="detail-label">Location</span>
                    <span class="detail-value">${report.location}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Reported by</span>
                    <span class="detail-value">${report.userName}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Reported on</span>
                    <span class="detail-value">${formatDate(report.createdAt)}</span>
                </div>
            </div>
            <div class="report-description">${report.description}</div>
            <div class="job-actions">
                <button class="btn btn-primary" onclick="showAssignmentModal('${report.id}')">
                    <i class="fas fa-user-plus"></i> Assign Technician
                </button>
            </div>
        </div>
    `).join('');
}

function displayTechnicians(technicians) {
    const container = document.getElementById('techniciansList');
    
    if (technicians.length === 0) {
        container.innerHTML = '<p class="text-center">No technicians available</p>';
        return;
    }

    container.innerHTML = technicians.map(tech => `
        <div class="technician-card">
            <div class="technician-header">
                <div class="technician-name">${tech.name}</div>
                <span class="technician-status ${tech.isAvailable ? 'available' : 'busy'}">
                    ${tech.isAvailable ? 'Available' : 'Busy'}
                </span>
            </div>
            <div class="technician-details">
                <div class="technician-detail">
                    <i class="fas fa-envelope"></i> ${tech.email}
                </div>
                <div class="technician-detail">
                    <i class="fas fa-phone"></i> ${tech.phone || 'Not provided'}
                </div>
                <div class="technician-detail">
                    <i class="fas fa-tools"></i> ${tech.specialization || 'General'}
                </div>
            </div>
            <div class="technician-actions">
                <button class="assign-btn" ${!tech.isAvailable ? 'disabled' : ''}>
                    ${tech.isAvailable ? 'Assign Job' : 'Currently Busy'}
                </button>
            </div>
        </div>
    `).join('');
}

function displayMyAssignments(jobs) {
    const container = document.getElementById('myAssignmentsList');
    
    if (jobs.length === 0) {
        container.innerHTML = '<p class="text-center">No active assignments</p>';
        return;
    }

    container.innerHTML = jobs.map(job => `
        <div class="job-card">
            <div class="job-header">
                <div class="job-title">
                    ${job.category.charAt(0).toUpperCase() + job.category.slice(1)} - ${job.type}
                </div>
                <span class="job-priority ${job.urgency}">${job.urgency}</span>
            </div>
            <div class="report-details">
                <div class="detail-item">
                    <span class="detail-label">Location</span>
                    <span class="detail-value">${job.location}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Reported by</span>
                    <span class="detail-value">${job.userName}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Assigned on</span>
                    <span class="detail-value">${formatDate(job.assignedAt)}</span>
                </div>
            </div>
            <div class="report-description">${job.description}</div>
            ${job.photos && job.photos.length > 0 ? `
                <div class="report-photos">
                    ${job.photos.map(photo => `
                        <img src="${photo}" alt="Job photo" class="report-photo" 
                             onclick="window.open('${photo}', '_blank')">
                    `).join('')}
                </div>
            ` : ''}
            <div class="job-actions">
                ${job.status === 'assigned' ? `
                    <button class="btn btn-primary" onclick="acceptJob('${job.id}')">
                        <i class="fas fa-check"></i> Accept Job
                    </button>
                ` : ''}
                <button class="btn btn-success" onclick="completeJob('${job.id}')">
                    <i class="fas fa-wrench"></i> Complete Work
                </button>
            </div>
        </div>
    `).join('');
}

function displayCompletedJobs(jobs) {
    const container = document.getElementById('completedJobsList');
    
    if (jobs.length === 0) {
        container.innerHTML = '<p class="text-center">No completed jobs</p>';
        return;
    }

    container.innerHTML = jobs.map(job => `
        <div class="job-card">
            <div class="job-header">
                <div class="job-title">
                    ${job.category.charAt(0).toUpperCase() + job.category.slice(1)} - ${job.type}
                </div>
                <span class="status-badge ${job.status.replace('_', '-')}">${job.status}</span>
            </div>
            <div class="report-details">
                <div class="detail-item">
                    <span class="detail-label">Location</span>
                    <span class="detail-value">${job.location}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Completed on</span>
                    <span class="detail-value">${formatDate(job.actualResolution)}</span>
                </div>
            </div>
            ${job.completionNotes ? `
                <div class="report-description">
                    <strong>Completion Notes:</strong> ${job.completionNotes}
                </div>
            ` : ''}
            ${job.workCompleted ? `
                <div class="report-description">
                    <strong>Work Performed:</strong> ${job.workCompleted}
                </div>
            ` : ''}
        </div>
    `).join('');
}

// Modal and action functions
function showAssignmentModal(reportId) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
        <div class="modal-content">
            <h3>Assign Technician</h3>
            <div id="technicianSelect"></div>
            <div class="modal-actions">
                <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                <button class="btn btn-primary" onclick="confirmAssignment('${reportId}')">Assign</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    
    // Load technicians for selection
    loadTechniciansForSelection(reportId);
}

async function loadTechniciansForSelection(reportId) {
    try {
        const response = await fetch('/api/technicians', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        const technicians = await response.json();
        const selectContainer = document.getElementById('technicianSelect');
        
        selectContainer.innerHTML = `
            <select id="technicianDropdown" class="form-control">
                <option value="">Select a technician</option>
                ${technicians.filter(t => t.isAvailable).map(tech => `
                    <option value="${tech.id}">${tech.name} - ${tech.specialization || 'General'}</option>
                `).join('')}
            </select>
        `;
    } catch (error) {
        console.error('Error loading technicians:', error);
    }
}

function confirmAssignment(reportId) {
    const technicianId = document.getElementById('technicianDropdown').value;
    if (technicianId) {
        assignReportToTechnician(reportId, technicianId);
        closeModal();
    } else {
        showNotification('Please select a technician', 'warning');
    }
}

function acceptJob(reportId) {
    const notes = prompt('Add any notes about this job (optional):');
    acceptAssignment(reportId, notes || '');
}

function completeJob(reportId) {
    const workCompleted = prompt('What work was completed?');
    if (workCompleted) {
        const notes = prompt('Add any additional notes (optional):');
        completeWork(reportId, notes || '', workCompleted);
    }
}

function closeModal() {
    const modal = document.querySelector('.modal-overlay');
    if (modal) {
        modal.remove();
    }
}

// Make functions available globally
window.assignReportToTechnician = assignReportToTechnician;
window.acceptAssignment = acceptAssignment;
window.completeWork = completeWork;
window.verifyCompletion = verifyCompletion;
window.showAssignmentModal = showAssignmentModal;
window.closeModal = closeModal;
window.confirmAssignment = confirmAssignment;
window.acceptJob = acceptJob;
window.completeJob = completeJob;

// Make map click handler available globally
window.quickReport = quickReport;
window.resetForm = resetForm;
window.updateReportStatus = updateReportStatus;
window.searchLocation = searchLocation;