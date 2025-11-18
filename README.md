# Utility Reporting and Monitoring System

A comprehensive web application for reporting and monitoring water and electricity utility issues with real-time updates and consumption tracking.

## 🌟 Features

### Core Functionality
- **Issue Reporting**: Instant reporting of water leaks, electricity outages, and maintenance needs
- **Real-time Updates**: Live status updates via WebSocket connections
- **Photo Documentation**: Upload photos to support issue reports
- **Location Tracking**: Interactive map integration for precise issue location
- **Consumption Monitoring**: Track utility usage and prepaid balances
- **Multi-user Support**: Separate interfaces for residents and utility providers

### Advanced Features
- **Smart Notifications**: Low balance alerts and status change notifications
- **Analytics Dashboard**: Comprehensive statistics and reporting
- **Status Tracking**: Monitor report progress from submission to resolution
- **Filtering & Search**: Advanced filtering for reports and consumption data
- **Responsive Design**: Mobile-friendly interface for on-the-go reporting

## 🚀 Quick Start

### Prerequisites
- Node.js 14+ installed
- Modern web browser with JavaScript enabled

### Installation

1. **Clone or download the project files**

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the server**
   ```bash
   npm start
   ```

4. **Access the application**
   - Open your browser and navigate to `http://localhost:3000`
   - Or use the provided public URL

### Default Access

The application includes two user roles:
- **Resident**: Can report issues and track their consumption
- **Utility Provider**: Can view all reports and manage resolutions

## 📖 User Guide

### For Residents

#### Registration & Login
1. Click on the application URL
2. Choose "Register" to create a new account
3. Fill in your details and select "Resident" as your role
4. Login with your email and password

#### Reporting an Issue
1. Navigate to "Report Issue" from the main menu
2. Select utility type (Water/Electricity)
3. Choose category (Leak/Outage/Maintenance/Other)
4. Provide location details and urgency level
5. Describe the issue in detail
6. Optionally add photos and mark location on map
7. Submit the report

#### Tracking Consumption
1. Go to "Consumption" section
2. Choose between Water or Electricity tracking
3. Enter meter reading and unit
4. Add prepaid balance if applicable
5. Record the reading
6. View consumption history and trends

#### Monitoring Reports
1. Visit "My Reports" section
2. View all your submitted reports
3. Filter by status or utility type
4. Track progress from pending to resolved
5. Mark issues as resolved when appropriate

### For Utility Providers

#### Dashboard Overview
- View total issues by utility type
- Monitor pending and in-progress reports
- Track resolution times
- Receive real-time notifications

#### Managing Reports
- Access all user reports in dashboard
- Filter by status, type, or urgency
- Update report status
- Add resolution notes
- Coordinate with field teams

#### Analytics
- Monitor trends in utility issues
- Track response times
- Identify problem areas
- Generate reports for management

## 🔧 Technical Architecture

### Backend Stack
- **Node.js**: Server runtime environment
- **Express.js**: Web framework for API endpoints
- **Socket.IO**: Real-time communication
- **JWT**: Authentication and authorization
- **Multer**: File upload handling
- **JSON Storage**: Data persistence (easily upgradeable to databases)

### Frontend Stack
- **HTML5/CSS3**: Modern responsive design
- **Vanilla JavaScript**: Application logic
- **Leaflet.js**: Interactive maps
- **Font Awesome**: Icon library
- **CSS Grid/Flexbox**: Responsive layouts

### API Endpoints

#### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login

#### Reports
- `GET /api/reports` - Get user reports
- `POST /api/reports` - Create new report
- `PUT /api/reports/:id` - Update report status

#### Consumption
- `GET /api/consumption/:userId` - Get consumption data
- `POST /api/consumption` - Record new reading

#### Analytics
- `GET /api/dashboard/stats` - Get dashboard statistics

### Real-time Events
- `newReport` - New issue reported
- `reportUpdated` - Report status changed
- `lowBalanceAlert` - Prepaid balance warning

## 🎨 UI/UX Design

### Design Principles
- **User-Centric**: Intuitive interface for all user types
- **Mobile-First**: Responsive design for all devices
- **Accessibility**: WCAG compliant design elements
- **Performance**: Optimized for fast loading
- **Visual Hierarchy**: Clear information architecture

### Color Scheme
- **Primary Blue**: #2563eb (actions, primary buttons)
- **Success Green**: #10b981 (completed actions)
- **Warning Amber**: #f59e0b (alerts, warnings)
- **Danger Red**: #ef4444 (errors, urgent issues)
- **Neutral Grays**: #f3f4f6 to #1f2937 (backgrounds, text)

## 📊 Data Models

### User Model
```javascript
{
  id: string,
  name: string,
  email: string,
  role: 'resident' | 'utility_provider',
  createdAt: string
}
```

### Report Model
```javascript
{
  id: string,
  userId: string,
  userName: string,
  type: 'water' | 'electricity',
  category: 'leak' | 'outage' | 'maintenance' | 'other',
  description: string,
  location: string,
  urgency: 'low' | 'medium' | 'high',
  coordinates: { lat: number, lng: number },
  photos: string[],
  status: 'pending' | 'in-progress' | 'resolved',
  createdAt: string,
  updatedAt: string,
  assignedTo: string,
  resolutionNotes: string
}
```

### Consumption Model
```javascript
{
  id: string,
  userId: string,
  type: 'water' | 'electricity',
  reading: number,
  unit: string,
  prepaidBalance: number,
  meterNumber: string,
  recordedAt: string
}
```

## 🔄 Workflow

### Issue Reporting Workflow
1. **Report Creation**: User submits issue with details and photos
2. **Notification**: Real-time alert to utility providers
3. **Assessment**: Provider evaluates issue severity
4. **Assignment**: Issue assigned to field team
5. **Resolution**: Problem addressed and documented
6. **Confirmation**: User notified of completion

### Consumption Monitoring Workflow
1. **Reading Entry**: User records utility meter reading
2. **Balance Check**: System checks prepaid balance
3. **Alert System**: Low balance warnings if applicable
4. **Trend Analysis**: Usage patterns analyzed
5. **Reporting**: Consumption reports generated

## 🛡️ Security Features

### Authentication & Authorization
- JWT-based authentication
- Role-based access control
- Secure password hashing (bcrypt)
- Session management
- Input validation and sanitization

### Data Protection
- File upload restrictions
- XSS prevention
- CSRF protection
- Secure file storage
- Rate limiting

## 📱 Mobile Features

### Responsive Design
- Touch-friendly interface
- Adaptive layouts for all screen sizes
- Optimized forms for mobile input
- Camera integration for photos
- GPS location support

### Mobile-Specific Features
- Quick issue reporting
- Push notifications
- Offline form caching
- Mobile-optimized dashboard

## 🔮 Future Enhancements

### Planned Features
- **AI-Powered Triage**: Automatic issue categorization
- **Predictive Maintenance**: ML-based outage prediction
- **Mobile Apps**: Native iOS and Android applications
- **Payment Integration**: Online utility payments
- **IoT Integration**: Smart meter connectivity
- **Advanced Analytics**: Machine learning insights

### Scalability Improvements
- **Database Migration**: PostgreSQL/MongoDB integration
- **Microservices Architecture**: Modular service design
- **Cloud Deployment**: AWS/Azure hosting
- **Load Balancing**: High availability setup
- **Caching Layer**: Redis integration

## 🤝 Contributing

### Development Setup
1. Fork the repository
2. Create feature branch
3. Make changes with tests
4. Submit pull request

### Code Standards
- ESLint configuration for code quality
- Prettier for code formatting
- JSDoc for documentation
- Git hooks for pre-commit checks

## 📞 Support

### Troubleshooting
- Check server logs for errors
- Verify Node.js version compatibility
- Ensure all dependencies are installed
- Check browser console for JavaScript errors
- Verify network connectivity

### Common Issues
- **Login Problems**: Clear browser cache and cookies
- **Upload Failures**: Check file size limits (max 5MB)
- **Map Issues**: Ensure stable internet connection
- **Notification Problems**: Enable browser notifications

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- OpenStreetMap for map integration
- Font Awesome for icons
- Socket.IO for real-time features
- Express.js community for framework support

---

**Contact**: For support or questions, please use the in-app feedback system or contact development team.