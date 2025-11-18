// --- Supabase Setup ---
const { createClient } = require('@supabase/supabase-js');

// Use your actual values from Supabase → Settings → API
const SUPABASE_URL = 'https://jgxkttffqhghlfkbutze.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpneGt0dGZmcWhnaGxma2J1dHplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE4NDIwNDgsImV4cCI6MjA3NzQxODA0OH0.nIjevA-v7frJOh2UooK8lgX9_XfFfq7zz29vqmYDVvE'; // keep this safe, use .env later

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'utility-app-secret-key';

// Middleware
app.use(cors());
app.use(express.json());

// Test route should go right here
app.get('/api/test-supabase', async (req, res) => {
  console.log('✅ /api/test-supabase hit');
  const { data, error } = await supabase.from('users').select('*').limit(1);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true, data });
});

// Static and uploads AFTER
app.use(express.static('public'));




// File storage setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ storage: storage });

// Data storage paths
const DB_PATH = path.join(__dirname, 'data');
const REPORTS_FILE = path.join(DB_PATH, 'reports.json');
const USERS_FILE = path.join(DB_PATH, 'users.json');
const CONSUMPTION_FILE = path.join(DB_PATH, 'consumption.json');

// Initialize data directories and files
async function initializeData() {
  try {
    await fs.mkdir(DB_PATH, { recursive: true });
    await fs.mkdir('uploads', { recursive: true });
    
    // Initialize files if they don't exist
    for (const file of [REPORTS_FILE, USERS_FILE, CONSUMPTION_FILE]) {
      try {
        await fs.access(file);
      } catch {
        await fs.writeFile(file, '[]');
      }
    }
  } catch (error) {
    console.error('Error initializing data:', error);
  }
}

// Helper functions
async function readData(filePath) {
  try {
    const data = await fs.readFile(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading data:', error);
    return [];
  }
}

async function writeData(filePath, data) {
  try {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Error writing data:', error);
  }
}

// Authentication middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
}

// User Authentication
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role = 'resident', phone, specialization } = req.body;
    const users = await readData(USERS_FILE);
    
    // Check if user already exists
    if (users.find(u => u.email === email)) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: uuidv4(),
      name,
      email,
      password: hashedPassword,
      role,
      phone: phone || null,
      specialization: specialization || null,
      isAvailable: role === 'technician' ? true : null,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    await writeData(USERS_FILE, users);

    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, role: newUser.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'User created successfully',
      user: { id: newUser.id, name, email, role, phone, specialization, isAvailable },
      token
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const users = await readData(USERS_FILE);
    const user = users.find(u => u.email === email);

    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Login successful',
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      token
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Report Management
app.get('/api/reports', authenticateToken, async (req, res) => {
  try {
    const reports = await readData(REPORTS_FILE);
    const userRole = req.user.role;
    const userId = req.user.id;
    
    let filteredReports = reports;
    
    if (userRole === 'resident') {
      filteredReports = reports.filter(r => r.userId === userId);
    } else if (userRole === 'technician') {
      filteredReports = reports.filter(r => r.assignedTo === userId);
    }
    // Providers see all reports (no filtering)

    res.json(filteredReports);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/reports', authenticateToken, upload.array('photos', 5), async (req, res) => {
  try {
    const { 
      type, // 'water' or 'electricity'
      category, // 'leak', 'outage', 'maintenance', 'other'
      description, 
      location, 
      urgency = 'medium',
      coordinates 
    } = req.body;

    const reports = await readData(REPORTS_FILE);
    
    const newReport = {
      id: uuidv4(),
      userId: req.user.id,
      userName: req.user.name,
      type,
      category,
      description,
      location,
      urgency,
      coordinates: coordinates ? JSON.parse(coordinates) : null,
      photos: req.files ? req.files.map(f => `/uploads/${f.filename}`) : [],
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      assignedTo: null,
      assignedToName: null,
      assignedBy: null,
      assignedAt: null,
      technicianNotes: null,
      workCompleted: null,
      completionNotes: null,
      estimatedResolution: null,
      actualResolution: null,
      resolutionNotes: null
    };

    reports.push(newReport);
    await writeData(REPORTS_FILE, reports);

    // Emit real-time notification
    io.emit('newReport', newReport);

    res.status(201).json({
      message: 'Report submitted successfully',
      report: newReport
    });
  } catch (error) {
    console.error('Error creating report:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/reports/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const reports = await readData(REPORTS_FILE);
    
    const reportIndex = reports.findIndex(r => r.id === id);
    if (reportIndex === -1) {
      return res.status(404).json({ error: 'Report not found' });
    }

    // Check permissions
    const report = reports[reportIndex];
    if (req.user.role === 'resident' && report.userId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Update report
    reports[reportIndex] = {
      ...report,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    await writeData(REPORTS_FILE, reports);

    // Emit real-time update
    io.emit('reportUpdated', reports[reportIndex]);

    res.json({
      message: 'Report updated successfully',
      report: reports[reportIndex]
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get technicians for assignment
app.get('/api/technicians', authenticateToken, async (req, res) => {
  try {
    const users = await readData(USERS_FILE);
    
    // Filter for technicians only
    const technicians = users.filter(u => u.role === 'technician');
    
    // Remove sensitive information
    const technicianList = technicians.map(t => ({
      id: t.id,
      name: t.name,
      email: t.email,
      phone: t.phone,
      specialization: t.specialization,
      isAvailable: t.isAvailable
    }));

    res.json(technicianList);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Assign report to technician
app.post('/api/reports/:id/assign', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { technicianId, notes } = req.body;
    
    // Only providers can assign reports
    if (req.user.role !== 'provider') {
      return res.status(403).json({ error: 'Only providers can assign reports' });
    }

    const reports = await readData(REPORTS_FILE);
    const reportIndex = reports.findIndex(r => r.id === id);
    
    if (reportIndex === -1) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const users = await readData(USERS_FILE);
    const technician = users.find(u => u.id === technicianId && u.role === 'technician');
    
    if (!technician) {
      return res.status(404).json({ error: 'Technician not found' });
    }

    // Update report with assignment
    reports[reportIndex] = {
      ...reports[reportIndex],
      status: 'assigned',
      assignedTo: technicianId,
      assignedToName: technician.name,
      assignedBy: req.user.id,
      assignedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await writeData(REPORTS_FILE, reports);

    // Emit real-time updates
    io.emit('reportAssigned', reports[reportIndex]);
    io.to(`user_${technicianId}`).emit('newAssignment', reports[reportIndex]);

    res.json({
      message: 'Report assigned successfully',
      report: reports[reportIndex]
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Technician accepts assignment
app.post('/api/reports/:id/accept', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;
    
    // Only technicians can accept assignments
    if (req.user.role !== 'technician') {
      return res.status(403).json({ error: 'Only technicians can accept assignments' });
    }

    const reports = await readData(REPORTS_FILE);
    const reportIndex = reports.findIndex(r => r.id === id);
    
    if (reportIndex === -1) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const report = reports[reportIndex];
    
    if (report.assignedTo !== req.user.id) {
      return res.status(403).json({ error: 'This report is not assigned to you' });
    }

    // Update report status
    reports[reportIndex] = {
      ...report,
      status: 'in-progress',
      technicianNotes: notes,
      updatedAt: new Date().toISOString()
    };

    await writeData(REPORTS_FILE, reports);

    // Emit real-time updates
    io.emit('reportUpdated', reports[reportIndex]);
    io.to(`user_${report.userId}`).emit('reportStatusUpdate', reports[reportIndex]);

    res.json({
      message: 'Assignment accepted successfully',
      report: reports[reportIndex]
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Technician completes work
app.post('/api/reports/:id/complete', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { completionNotes, workCompleted } = req.body;
    
    // Only technicians can complete work
    if (req.user.role !== 'technician') {
      return res.status(403).json({ error: 'Only technicians can complete work' });
    }

    const reports = await readData(REPORTS_FILE);
    const reportIndex = reports.findIndex(r => r.id === id);
    
    if (reportIndex === -1) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const report = reports[reportIndex];
    
    if (report.assignedTo !== req.user.id) {
      return res.status(403).json({ error: 'This report is not assigned to you' });
    }

    // Update report completion
    reports[reportIndex] = {
      ...report,
      status: 'completed',
      workCompleted: workCompleted || 'Issue has been resolved',
      completionNotes: completionNotes,
      actualResolution: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await writeData(REPORTS_FILE, reports);

    // Emit real-time updates
    io.emit('reportUpdated', reports[reportIndex]);
    io.to(`user_${report.userId}`).emit('reportCompleted', reports[reportIndex]);

    res.json({
      message: 'Work completed successfully',
      report: reports[reportIndex]
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Provider verifies completion
app.post('/api/reports/:id/verify', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { verificationNotes, rating } = req.body;
    
    // Only providers can verify completion
    if (req.user.role !== 'provider') {
      return res.status(403).json({ error: 'Only providers can verify completion' });
    }

    const reports = await readData(REPORTS_FILE);
    const reportIndex = reports.findIndex(r => r.id === id);
    
    if (reportIndex === -1) {
      return res.status(404).json({ error: 'Report not found' });
    }

    // Update report to resolved
    reports[reportIndex] = {
      ...reports[reportIndex],
      status: 'resolved',
      resolutionNotes: verificationNotes,
      rating: rating,
      verifiedBy: req.user.id,
      verifiedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await writeData(REPORTS_FILE, reports);

    // Emit real-time updates
    io.emit('reportUpdated', reports[reportIndex]);
    io.to(`user_${reports[reportIndex].userId}`).emit('reportResolved', reports[reportIndex]);

    res.json({
      message: 'Report verified and resolved successfully',
      report: reports[reportIndex]
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Consumption Tracking
app.get('/api/consumption/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Check permissions
    if (req.user.role === 'resident' && req.user.id !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const consumption = await readData(CONSUMPTION_FILE);
    const userConsumption = consumption.filter(c => c.userId === userId);
    
    res.json(userConsumption);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/consumption', authenticateToken, async (req, res) => {
  try {
    const { 
      userId,
      type, // 'water' or 'electricity'
      reading,
      unit,
      prepaidBalance,
      meterNumber
    } = req.body;

    // Check permissions
    if (req.user.role === 'resident' && req.user.id !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const consumption = await readData(CONSUMPTION_FILE);
    
    const newReading = {
      id: uuidv4(),
      userId,
      type,
      reading,
      unit,
      prepaidBalance,
      meterNumber,
      recordedBy: req.user.name,
      recordedAt: new Date().toISOString()
    };

    consumption.push(newReading);
    await writeData(CONSUMPTION_FILE, consumption);

    // Check for low balance alerts
    if (prepaidBalance && prepaidBalance < 50) {
      io.emit('lowBalanceAlert', {
        userId,
        type,
        balance: prepaidBalance,
        message: `Low ${type} balance: $${prepaidBalance}`
      });
    }

    res.status(201).json({
      message: 'Consumption recorded successfully',
      reading: newReading
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Dashboard Analytics
app.get('/api/dashboard/stats', authenticateToken, async (req, res) => {
  try {
    const reports = await readData(REPORTS_FILE);
    const users = await readData(USERS_FILE);
    const consumption = await readData(CONSUMPTION_FILE);
    
    const userRole = req.user.role;
    const userId = req.user.id;
    let filteredReports = reports;
    
    if (userRole === 'resident') {
      filteredReports = reports.filter(r => r.userId === userId);
    } else if (userRole === 'technician') {
      filteredReports = reports.filter(r => r.assignedTo === userId);
    }
    // Providers see all reports

    const stats = {
      totalReports: filteredReports.length,
      pendingReports: filteredReports.filter(r => r.status === 'pending').length,
      assignedReports: filteredReports.filter(r => r.status === 'assigned').length,
      inProgressReports: filteredReports.filter(r => r.status === 'in-progress').length,
      completedReports: filteredReports.filter(r => r.status === 'completed').length,
      resolvedReports: filteredReports.filter(r => r.status === 'resolved').length,
      waterReports: filteredReports.filter(r => r.type === 'water').length,
      electricityReports: filteredReports.filter(r => r.type === 'electricity').length,
      urgentReports: filteredReports.filter(r => r.urgency === 'high').length,
      recentReports: filteredReports.slice(-10).reverse(),
      averageResolutionTime: calculateAverageResolutionTime(filteredReports)
    };

    // Add role-specific stats
    if (userRole === 'provider') {
      stats.availableTechnicians = users.filter(u => u.role === 'technician' && u.isAvailable).length;
      stats.totalTechnicians = users.filter(u => u.role === 'technician').length;
      stats.unassignedReports = reports.filter(r => r.status === 'pending').length;
    } else if (userRole === 'technician') {
      stats.myPendingAssignments = reports.filter(r => r.assignedTo === userId && r.status === 'assigned').length;
      stats.myActiveJobs = reports.filter(r => r.assignedTo === userId && ['assigned', 'in-progress'].includes(r.status)).length;
    }

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

function calculateAverageResolutionTime(reports) {
  const resolvedReports = reports.filter(r => 
    r.status === 'resolved' && r.actualResolution && r.createdAt
  );
  
  if (resolvedReports.length === 0) return 0;
  
  const totalTime = resolvedReports.reduce((sum, report) => {
    const created = new Date(report.createdAt);
    const resolved = new Date(report.actualResolution);
    return sum + (resolved - created);
  }, 0);
  
  return Math.round(totalTime / resolvedReports.length / (1000 * 60 * 60)); // hours
}

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('joinUserRoom', (userId) => {
    socket.join(`user_${userId}`);
    console.log(`User ${userId} joined their room`);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Serve the main application
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
initializeData().then(() => {
  server.listen(PORT, () => {
    console.log(`Utility Reporting App running on port ${PORT}`);
    console.log(`Open http://localhost:${PORT} to access the application`);
  });
});

module.exports = { app, server, io };