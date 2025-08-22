# VAPI Voice Appointment Scheduler

Complete Next.js web application for scheduling vibe coding course appointments using VAPI voice AI. The app is containerized with Docker Compose, includes nginx reverse proxy with SSL, and deploys to Digital Ocean Ubuntu server at `call.getcrazywisdom.com/vibecoding`.

## 🎯 Features

- **VAPI Voice Integration**: Full integration with VAPI web SDK for voice conversations
- **Appointment Scheduling UI**: Display available dates and course information
- **Call Status Management**: Real-time call status (idle, connecting, connected, ended)
- **Voice Controls**: Start call, mute/unmute, end call functionality
- **Error Handling**: User-friendly error messages and connection issues
- **Modern UI**: Responsive design with Tailwind CSS
- **Docker Deployment**: Complete containerization with SSL

## 🏗 Architecture

```
Internet → Nginx (SSL/Proxy) → Next.js App → VAPI SDK
                ↓
         Let's Encrypt SSL
```

## 📋 Prerequisites

- Ubuntu 24.10+ server (Digital Ocean)
- Docker 20.10+
- Docker Compose v2+
- Domain: `call.getcrazywisdom.com`
- VAPI account with API keys

## 🚀 Quick Deploy

1. **Clone and configure**:
   ```bash
   git clone <repository>
   cd vapi-appointment-scheduler
   cp .env.example .env
   # Edit .env with your VAPI keys
   ```

2. **Initialize SSL**:
   ```bash
   npm run ssl:init
   ```

3. **Deploy**:
   ```bash
   npm run deploy
   ```

## 📖 Detailed Setup Instructions

### 1. Server Preparation

#### Update System
```bash
# Update package lists
sudo apt update && sudo apt upgrade -y

# Install required packages
sudo apt install -y curl wget git ufw

# Configure firewall
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw allow 3006
sudo ufw enable
```

#### Install Docker
```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo apt install -y docker-compose-plugin

# Add user to docker group
sudo usermod -aG docker $USER
newgrp docker

# Verify installation
docker --version
docker compose version
```

### 2. Domain Configuration

#### DNS Setup
Configure DNS A record for your domain:
```
Type: A
Name: call.getcrazywisdom.com
Value: 67.205.163.48
TTL: 300
```

#### Verify DNS Resolution
```bash
# Check DNS propagation
nslookup call.getcrazywisdom.com
dig call.getcrazywisdom.com
```

### 3. SSL Certificate Setup

#### Initialize Let's Encrypt
```bash
# Create directories
mkdir -p certbot/conf certbot/www certbot/logs

# Create initialization script
mkdir -p scripts
```

Create `scripts/init-letsencrypt.sh`:
```bash
#!/bin/bash

# Initialize Let's Encrypt certificates for VAPI Appointment Scheduler

domains=(call.getcrazywisdom.com)
rsa_key_size=4096
data_path="./certbot"
email="your-email@example.com" # Update this!
staging=0 # Set to 1 if you're testing your setup to avoid hitting request limits

echo "### Downloading recommended TLS parameters ..."
mkdir -p "$data_path/conf"
curl -s https://raw.githubusercontent.com/certbot/certbot/master/certbot-nginx/certbot_nginx/_internal/tls_configs/options-ssl-nginx.conf > "$data_path/conf/options-ssl-nginx.conf"
curl -s https://raw.githubusercontent.com/certbot/certbot/master/certbot/certbot/ssl-dhparams.pem > "$data_path/conf/ssl-dhparams.pem"

echo "### Creating dummy certificate for $domains ..."
path="/etc/letsencrypt/live/$domains"
mkdir -p "$data_path/conf/live/$domains"
docker compose run --rm --entrypoint "\
  openssl req -x509 -nodes -newkey rsa:$rsa_key_size -days 1\
    -keyout '$path/privkey.pem' \
    -out '$path/fullchain.pem' \
    -subj '/CN=localhost'" certbot

echo "### Starting nginx ..."
docker compose up --force-recreate -d nginx

echo "### Deleting dummy certificate for $domains ..."
docker compose run --rm --entrypoint "\
  rm -Rf /etc/letsencrypt/live/$domains && \
  rm -Rf /etc/letsencrypt/archive/$domains && \
  rm -Rf /etc/letsencrypt/renewal/$domains.conf" certbot

echo "### Requesting Let's Encrypt certificate for $domains ..."
# Join $domains to -d args
domain_args=""
for domain in "${domains[@]}"; do
  domain_args="$domain_args -d $domain"
done

# Select appropriate email arg
case "$email" in
  "") email_arg="--register-unsafely-without-email" ;;
  *) email_arg="--email $email" ;;
esac

# Enable staging mode if needed
if [ $staging != "0" ]; then staging_arg="--staging"; fi

docker compose run --rm --entrypoint "\
  certbot certonly --webroot -w /var/www/certbot \
    $staging_arg \
    $email_arg \
    $domain_args \
    --rsa-key-size $rsa_key_size \
    --agree-tos \
    --force-renewal" certbot

echo "### Reloading nginx ..."
docker compose exec nginx nginx -s reload
```

Make it executable:
```bash
chmod +x scripts/init-letsencrypt.sh
```

### 4. Environment Setup

#### Configure Environment Variables
```bash
# Copy template
cp .env.example .env

# Edit with your values
nano .env
```

Required environment variables:
```env
# VAPI Configuration (Required)
NEXT_PUBLIC_VAPI_PUBLIC_KEY=pk_xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
NEXT_PUBLIC_VAPI_ASSISTANT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx

# Application Configuration
NODE_ENV=production
PORT=3000
NEXT_TELEMETRY_DISABLED=1

# Domain Configuration
DOMAIN=call.getcrazywisdom.com
SUBDOMAIN_PATH=/vibecoding
```

#### Get VAPI Credentials
1. Visit [VAPI Dashboard](https://dashboard.vapi.ai)
2. Create account or log in
3. Get Public Key from API Keys section
4. Create or get Assistant ID from Assistants section

### 5. Container Deployment

#### Build and Start Services
```bash
# Build the application
npm run build

# Start in production mode
npm run docker:prod

# Or manually
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

#### Verify Deployment
```bash
# Check container status
docker compose ps

# Check logs
docker compose logs -f

# Check specific service
docker compose logs vapi-app
docker compose logs nginx
```

### 6. Health Checks

#### Application Health
```bash
# Test internal connectivity
docker compose exec vapi-app curl -f http://localhost:3000/

# Test nginx proxy
curl -f http://call.getcrazywisdom.com/vibecoding

# Test SSL
curl -f https://call.getcrazywisdom.com/vibecoding
```

#### SSL Certificate Verification
```bash
# Check certificate
openssl s_client -connect call.getcrazywisdom.com:443 -servername call.getcrazywisdom.com

# Check expiration
echo | openssl s_client -connect call.getcrazywisdom.com:443 2>/dev/null | openssl x509 -noout -dates
```

## 🔧 Maintenance Commands

### Container Management
```bash
# Start services
docker compose up -d

# Stop services
docker compose down

# Restart services
docker compose restart

# Update containers
docker compose pull
docker compose up -d

# View logs
docker compose logs -f [service_name]

# Shell access
docker compose exec vapi-app /bin/sh
docker compose exec nginx /bin/sh
```

### SSL Certificate Renewal
```bash
# Manual renewal
docker compose run --rm certbot renew

# Check auto-renewal
docker compose exec certbot certbot renew --dry-run

# Force renewal
docker compose run --rm certbot certbot renew --force-renewal
```

### Environment Variable Updates
```bash
# Update .env file
nano .env

# Restart app service
docker compose restart vapi-app
```

### Application Updates
```bash
# Pull latest code
git pull origin main

# Rebuild and deploy
npm run deploy

# Or step by step
npm run build
docker compose build vapi-app
docker compose up -d vapi-app
```

### Backup and Restore
```bash
# Backup certificates
tar -czf ssl-backup-$(date +%Y%m%d).tar.gz certbot/

# Backup environment
cp .env .env.backup

# Restore certificates
tar -xzf ssl-backup-YYYYMMDD.tar.gz
```

## 🔍 Troubleshooting Guide

### Common Issues

#### VAPI Connection Problems
```bash
# Check environment variables
docker compose exec vapi-app env | grep VAPI

# Check VAPI key validity
curl -H "Authorization: Bearer your_private_key" https://api.vapi.ai/assistants

# Check browser console for WebSocket errors
# Open DevTools → Console → Look for connection errors
```

#### SSL Certificate Issues
```bash
# Check certificate files
ls -la certbot/conf/live/call.getcrazywisdom.com/

# Test certificate renewal
docker compose run --rm certbot certbot renew --dry-run

# Check nginx configuration
docker compose exec nginx nginx -t

# Reload nginx
docker compose exec nginx nginx -s reload
```

#### Container Networking Issues
```bash
# Check Docker networks
docker network ls

# Inspect network
docker network inspect vapi-appointment-scheduler-network

# Check container connectivity
docker compose exec vapi-app ping nginx
docker compose exec nginx ping vapi-app
```

#### Application Errors
```bash
# Check application logs
docker compose logs vapi-app

# Check Next.js build logs
docker compose exec vapi-app npm run build

# Check disk space
df -h

# Check memory usage
free -h
docker stats
```

### Error Messages and Solutions

| Error | Solution |
|-------|----------|
| `VAPI configuration missing` | Check `.env` file has correct VAPI keys |
| `Connection refused` | Check container networking and ports |
| `SSL certificate not found` | Run SSL initialization script |
| `nginx: configuration file test failed` | Check nginx.conf syntax |
| `Build failed` | Check Node.js version and dependencies |

## 🧪 Testing Requirements

### Local Development Testing
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Open http://localhost:3000
# Test VAPI functionality
```

### Production Validation Checklist

- [ ] Application accessible at `https://call.getcrazywisdom.com/vibecoding`
- [ ] SSL certificate valid and auto-renewing
- [ ] VAPI voice calls work correctly
- [ ] Mobile responsiveness works
- [ ] Error handling displays user-friendly messages
- [ ] All environment variables configured
- [ ] Container logs show no errors
- [ ] Health checks passing

### VAPI Testing
```bash
# Test VAPI configuration
curl -X POST https://api.vapi.ai/call \
  -H "Authorization: Bearer your_private_key" \
  -H "Content-Type: application/json" \
  -d '{"assistantId": "your_assistant_id"}'
```

### SSL Verification
```bash
# Test SSL strength
ssltest call.getcrazywisdom.com:443

# Check certificate chain
openssl s_client -connect call.getcrazywisdom.com:443 -showcerts
```

## 🔒 Security Considerations

### Environment Variables
- Never commit `.env` files to version control
- Use strong, unique API keys
- Rotate credentials regularly
- Limit VAPI key permissions

### Container Security
- Containers run as non-root users
- Minimal base images used
- Regular security updates applied
- Network isolation between services

### SSL Configuration
- Strong cipher suites enabled
- HSTS headers configured
- Perfect Forward Secrecy enabled
- Regular certificate rotation

### Network Security
- Firewall configured for minimal access
- Internal Docker network isolation
- Rate limiting enabled
- Security headers implemented

## ⚡ Performance Optimization

### Next.js Optimization
- Static generation where possible
- Image optimization enabled
- Bundle analysis and splitting
- Compression enabled

### Nginx Caching
```nginx
# Static assets caching
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

### Resource Limits
```yaml
# In docker-compose.prod.yml
deploy:
  resources:
    limits:
      memory: 512M
      cpus: '0.5'
```

### Monitoring
```bash
# Monitor container resources
docker stats

# Monitor nginx access
tail -f /var/log/nginx/access.log

# Monitor application performance
docker compose logs vapi-app | grep "performance"
```

## 📊 Monitoring and Logging

### Log Locations
- Application: `docker compose logs vapi-app`
- Nginx: `docker compose logs nginx`
- SSL: `certbot/logs/`
- System: `/var/log/syslog`

### Health Monitoring
```bash
# Create monitoring script
cat > monitor.sh << 'EOF'
#!/bin/bash
# Health check script

APP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3006/vibecoding)
SSL_STATUS=$(curl -s -o /dev/null -w "%{http_code}" https://call.getcrazywisdom.com/vibecoding)

echo "$(date): App: $APP_STATUS, SSL: $SSL_STATUS"

if [ "$APP_STATUS" != "200" ] || [ "$SSL_STATUS" != "200" ]; then
    echo "ERROR: Service unhealthy"
    exit 1
fi
EOF

chmod +x monitor.sh
```

### Automated Monitoring
```bash
# Add to crontab
crontab -e

# Add line:
*/5 * * * * /path/to/monitor.sh >> /var/log/vapi-monitor.log 2>&1
```

## 🚀 Deployment Automation

### GitHub Actions (Optional)
Create `.github/workflows/deploy.yml`:
```yaml
name: Deploy VAPI Scheduler

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Deploy to server
        uses: appleboy/ssh-action@v0.1.5
        with:
          host: ${{ secrets.HOST }}
          username: ${{ secrets.USERNAME }}
          key: ${{ secrets.SSH_KEY }}
          script: |
            cd /path/to/vapi-appointment-scheduler
            git pull origin main
            npm run deploy
```

## 📞 Support and Maintenance

### Regular Maintenance Tasks
- Weekly: Check logs and system resources
- Monthly: Update Docker images and dependencies
- Quarterly: Security audit and certificate review
- Yearly: Full system update and optimization review

### Getting Help
- VAPI Documentation: https://docs.vapi.ai
- Next.js Documentation: https://nextjs.org/docs
- Docker Documentation: https://docs.docker.com
- Let's Encrypt: https://letsencrypt.org/docs/

## 📝 License

Private project - All rights reserved.

---

**Deployment Target**: `call.getcrazywisdom.com/vibecoding`  
**Server**: Digital Ocean Ubuntu 24.10 (67.205.163.48)  
**Port**: 3006 (HTTP), 3007 (HTTPS)  

For technical support or deployment assistance, refer to the troubleshooting section above.