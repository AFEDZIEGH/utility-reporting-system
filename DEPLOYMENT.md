# Deployment Guide for Utility Reporting System

## 🚀 Production Deployment

### Environment Setup

#### System Requirements
- **Node.js**: 14.x or higher
- **RAM**: Minimum 2GB, Recommended 4GB+
- **Storage**: Minimum 10GB, Additional for file uploads
- **Network**: Stable internet connection for real-time features

#### Environment Variables
Create a `.env` file in the project root:

```bash
# Server Configuration
NODE_ENV=production
PORT=3000

# Security
JWT_SECRET=your-secure-jwt-secret-key-here
SESSION_SECRET=your-session-secret-here

# Database (if migrating from JSON storage)
DATABASE_URL=mongodb://localhost:27017/utility-reporting
# or
DATABASE_URL=postgresql://user:password@localhost:5432/utility-reporting

# File Upload
UPLOAD_LIMIT=10485760  # 10MB
UPLOAD_PATH=/var/www/uploads

# Email (for notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# External Services
MAP_API_KEY=your-map-api-key  # Optional, for premium map features
```

### Database Setup (Optional - for production)

#### MongoDB Setup
```bash
# Install MongoDB
sudo apt-get install mongodb

# Create database
use utility-reporting

# Create user
db.createUser({
  user: "utilityapp",
  pwd: "secure-password",
  roles: ["readWrite"]
})
```

#### PostgreSQL Setup
```bash
# Install PostgreSQL
sudo apt-get install postgresql postgresql-contrib

# Create database
sudo -u postgres createdb utility-reporting

# Create user
sudo -u postgres psql
CREATE USER utilityapp WITH PASSWORD 'secure-password';
GRANT ALL PRIVILEGES ON DATABASE utility-reporting TO utilityapp;
```

### SSL/HTTPS Setup

#### Using Nginx as Reverse Proxy
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl;
    server_name yourdomain.com;

    ssl_certificate /path/to/your/certificate.crt;
    ssl_certificate_key /path/to/your/private.key;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    location /socket.io/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### Process Management

#### Using PM2
```bash
# Install PM2
npm install -g pm2

# Create PM2 ecosystem file
cat > ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: 'utility-reporting-app',
    script: 'server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development'
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
};
EOF

# Start application
pm2 start ecosystem.config.js --env production

# Save PM2 configuration
pm2 save

# Setup PM2 startup
pm2 startup
```

#### Using Systemd
```bash
# Create service file
sudo nano /etc/systemd/system/utility-reporting.service
```

```ini
[Unit]
Description=Utility Reporting System
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/utility-reporting
ExecStart=/usr/bin/node server.js
Restart=on-failure
RestartSec=10
StandardOutput=syslog
StandardError=syslog
SyslogIdentifier=utility-reporting
Environment=NODE_ENV=production
Environment=PORT=3000

[Install]
WantedBy=multi-user.target
```

```bash
# Enable and start service
sudo systemctl enable utility-reporting
sudo systemctl start utility-reporting
sudo systemctl status utility-reporting
```

### Docker Deployment

#### Dockerfile
```dockerfile
FROM node:16-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application code
COPY . .

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001

# Create necessary directories
RUN mkdir -p uploads data logs
RUN chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

# Start application
CMD ["node", "server.js"]
```

#### Docker Compose
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=mongodb://mongo:27017/utility-reporting
    depends_on:
      - mongo
    volumes:
      - ./uploads:/app/uploads
      - ./data:/app/data
      - ./logs:/app/logs
    restart: unless-stopped

  mongo:
    image: mongo:4.4
    ports:
      - "27017:27017"
    volumes:
      - mongo_data:/data/db
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - app
    restart: unless-stopped

volumes:
  mongo_data:
```

### Cloud Deployment

#### AWS EC2 Setup
```bash
# Launch EC2 instance (Ubuntu 20.04 LTS)
# Configure security groups:
# - HTTP (80)
# - HTTPS (443)
# - Custom TCP (3000)

# SSH into instance
ssh -i your-key.pem ubuntu@your-ec2-ip

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_16.x | sudo -E bash -
sudo apt-get install -y nodejs

# Clone repository
git clone https://github.com/your-repo/utility-reporting.git
cd utility-reporting

# Install dependencies
npm install

# Setup environment
cp .env.example .env
nano .env

# Start application
npm start
```

#### Heroku Deployment
```bash
# Install Heroku CLI
npm install -g heroku

# Login to Heroku
heroku login

# Create app
heroku create your-app-name

# Set environment variables
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your-jwt-secret

# Deploy
git push heroku main

# Open application
heroku open
```

#### DigitalOcean App Platform
```yaml
# Create app.yaml
name: utility-reporting
services:
- name: web
  source_dir: /
  github:
    repo: your-username/utility-reporting
    branch: main
  run_command: npm start
  environment_slug: node-js
  instance_count: 1
  instance_size_slug: basic-xxs
  envs:
  - key: NODE_ENV
    value: production
  - key: JWT_SECRET
    value: ${JWT_SECRET}
  http_port: 3000
  routes:
  - path: /
```

### Monitoring & Logging

#### Application Monitoring
```bash
# PM2 Monitoring
pm2 monit

# View logs
pm2 logs

# Restart application
pm2 restart utility-reporting-app

# Check status
pm2 status
```

#### Log Management
```javascript
// Add to server.js for production logging
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}
```

### Backup Strategy

#### Data Backup Script
```bash
#!/bin/bash
# backup.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/utility-reporting"
APP_DIR="/var/www/utility-reporting"

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup application data
tar -czf $BACKUP_DIR/data_$DATE.tar.gz $APP_DIR/data $APP_DIR/uploads

# Backup database (if using MongoDB)
mongodump --db utility-reporting --out $BACKUP_DIR/db_$DATE

# Remove old backups (keep last 7 days)
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete
find $BACKUP_DIR -name "db_*" -mtime +7 -exec rm -rf {} \;

echo "Backup completed: $DATE"
```

#### Automated Backup (Cron)
```bash
# Edit crontab
crontab -e

# Add daily backup at 2 AM
0 2 * * * /path/to/backup.sh >> /var/log/backup.log 2>&1
```

### Security Hardening

#### Firewall Setup
```bash
# Configure UFW
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

#### SSL Certificate with Let's Encrypt
```bash
# Install Certbot
sudo apt-get install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d yourdomain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

### Performance Optimization

#### Nginx Optimization
```nginx
# Add to nginx.conf
worker_processes auto;
worker_connections 1024;

gzip on;
gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

# Cache static files
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

#### Node.js Optimization
```javascript
// Add to server.js
const cluster = require('cluster');
const numCPUs = require('os').cpus().length;

if (cluster.isMaster) {
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }
  cluster.on('exit', (worker, code, signal) => {
    cluster.fork();
  });
} else {
  // Start server
  require('./server.js');
}
```

### Troubleshooting

#### Common Issues
1. **Port Already in Use**
   ```bash
   # Find process using port 3000
   sudo lsof -i :3000
   
   # Kill process
   sudo kill -9 <PID>
   ```

2. **Permission Denied**
   ```bash
   # Fix file permissions
   sudo chown -R www-data:www-data /var/www/utility-reporting
   sudo chmod -R 755 /var/www/utility-reporting
   ```

3. **Memory Issues**
   ```bash
   # Increase Node.js memory limit
   node --max-old-space-size=4096 server.js
   ```

#### Health Check Endpoint
```javascript
// Add to server.js
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage()
  });
});
```

---

**Note**: This deployment guide covers various deployment scenarios. Choose the one that best fits your infrastructure and requirements.