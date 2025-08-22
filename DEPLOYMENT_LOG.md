# VAPI Appointment Scheduler - Production Deployment Log

## Issue Summary
Started with a non-working Docker container setup due to nginx SSL certificate conflicts. The original setup had Docker nginx trying to use SSL certificates that didn't exist, causing the container to fail continuously.

## Original Problem
- ✅ VAPI app container: Built successfully and running internally
- ❌ Nginx container: Failing continuously due to missing SSL certificates  
- ❌ External access: Port 3006 not accessible due to nginx failure
- ❌ SSL certificates: Didn't exist in `./certbot/conf/` directory
- ❌ Infrastructure conflict: System nginx (ports 80/443) vs Docker nginx (trying same ports)

## Root Cause Analysis
1. **Missing SSL Certificates**: Docker nginx config referenced `/etc/letsencrypt/live/call.getcrazywisdom.com/` certificates that didn't exist
2. **Port Conflicts**: System nginx already using ports 80/443 for other sites (Jitsi Meet, etc.)
3. **Over-engineered Setup**: Using Docker nginx when system nginx was already available and working

## Solution Approach: System Nginx Integration
Instead of fixing Docker nginx + SSL issues, we chose to integrate with the existing system nginx infrastructure.

## Step-by-Step Implementation

### 1. Infrastructure Analysis
```bash
# Checked system nginx status
systemctl status nginx  # ✅ Running and managing other sites

# Examined existing configurations  
ls /etc/nginx/sites-enabled/  # Found getcrazywisdom.com, search.getcrazywisdom.com, etc.

# Checked port usage
netstat -tulpn | grep :80   # System nginx using 80/443
netstat -tulpn | grep :443
```

### 2. Created System Nginx Configuration
**File**: `/etc/nginx/sites-available/call.getcrazywisdom.com`
```nginx
server {
    server_name call.getcrazywisdom.com;
    
    # Route for the VAPI appointment scheduler
    location /vibecoding {
        # Remove /vibecoding from the path when forwarding
        rewrite ^/vibecoding/?(.*)$ /$1 break;
        
        # Proxy to Next.js application running in Docker
        proxy_pass http://localhost:3008;
        
        # Proxy headers for proper forwarding
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $server_name;
        proxy_set_header X-Forwarded-Port $server_port;
        
        # WebSocket support for VAPI
        proxy_cache_bypass $http_upgrade;
        proxy_set_header Sec-WebSocket-Extensions $http_sec_websocket_extensions;
        proxy_set_header Sec-WebSocket-Key $http_sec_websocket_key;
        proxy_set_header Sec-WebSocket-Version $http_sec_websocket_version;
        
        # Timeouts and limits
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
        client_max_body_size 16M;
    }

    # Handle Next.js static assets efficiently
    location /vibecoding/_next/static/ {
        rewrite ^/vibecoding/_next/static/(.*)$ /_next/static/$1 break;
        proxy_pass http://localhost:3008;
        proxy_cache_valid 200 1y;
        add_header Cache-Control "public, immutable";
    }

    # Health check endpoint
    location /vibecoding/health {
        rewrite ^/vibecoding/health$ /api/health break;
        proxy_pass http://localhost:3008;
        access_log off;
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN";
    add_header X-XSS-Protection "1; mode=block";
    add_header X-Content-Type-Options "nosniff";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains";

    listen 80;
}
```

### 3. Enabled Nginx Site
```bash
# Enable the site
sudo ln -s /etc/nginx/sites-available/call.getcrazywisdom.com /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t  # ✅ Configuration OK

# Reload nginx
sudo systemctl reload nginx
```

### 4. Simplified Docker Setup
**Modified `docker-compose.yml`:**
- ❌ Removed: nginx service (36 lines removed)
- ❌ Removed: certbot service (11 lines removed)  
- ❌ Removed: nginx-logs and nginx-cache volumes
- ✅ Changed: `expose: ["3000"]` → `ports: ["3008:3000"]`
- ✅ Removed: nginx dependency from app service

**Before**: 3 services (app + nginx + certbot)  
**After**: 1 service (app only)

### 5. Updated Dockerfile
```dockerfile
# Changed npm install approach
- if [ -f package-lock.json ]; then npm ci --only=production; \
+ if [ -f package-lock.json ]; then npm ci; \

# Improved permission handling
- COPY --from=builder /app/public ./public
- RUN mkdir .next
- RUN chown nextjs:nodejs .next
+ RUN mkdir -p ./public .next && \
+     chown -R nextjs:nodejs ./public .next
```

### 6. Container Testing
```bash
# Start simplified setup
docker-compose up -d

# Test direct app access
curl -f http://localhost:3008/api/health
# ✅ {"status":"healthy",...}

# Test nginx proxy
curl -f http://call.getcrazywisdom.com/vibecoding/health  
# ✅ {"status":"healthy",...}
```

### 7. SSL Certificate Installation
```bash
# Generate Let's Encrypt SSL certificate
sudo certbot --nginx -d call.getcrazywisdom.com
# ✅ Successfully received certificate
# ✅ Certificate expires on 2025-11-20
# ✅ Auto-renewal configured

# Test HTTPS
curl -f https://call.getcrazywisdom.com/vibecoding/health
# ✅ {"status":"healthy",...}
```

## Final Architecture

### Before (Broken)
```
Internet → Docker Nginx (ports 3006:80, 3007:443) → App (port 3000)
                ↑ 
           Missing SSL certs
```

### After (Working)
```
Internet → System Nginx (ports 80/443) → App (port 3008)
              ↑
         Let's Encrypt SSL
```

## Files Modified

### 1. `/etc/nginx/sites-available/call.getcrazywisdom.com` (NEW)
- Complete nginx configuration for SSL termination and proxying

### 2. `docker-compose.yml` (SIMPLIFIED)
- Removed nginx and certbot services (47 lines removed)
- Changed from `expose: ["3000"]` to `ports: ["3008:3000"]`
- Removed nginx dependencies and volumes

### 3. `Dockerfile` (IMPROVED)
- Changed `npm ci --only=production` to `npm ci`
- Fixed permission handling for public directory
- Better directory creation and ownership

### 4. `components/VapiScheduler.tsx` (TYPE FIXES)
- Removed custom Vapi interface definition
- Changed to `any` type for vapi state

### 5. `.npmrc` (NEW)
- Added npm configuration file

### 6. `public/` (NEW)
- Added public directory structure

## Test Results ✅

| Test | Status | URL/Command |
|------|--------|-------------|
| Direct App Access | ✅ Working | `http://localhost:3008/api/health` |
| HTTP Proxy | ✅ Working | `http://call.getcrazywisdom.com/vibecoding/health` |
| HTTPS Proxy | ✅ Working | `https://call.getcrazywisdom.com/vibecoding/health` |
| SSL Certificate | ✅ Valid | Expires 2025-11-20 |
| Container Health | ✅ Healthy | `docker-compose ps` |
| Auto-renewal | ✅ Configured | `sudo certbot renew --dry-run` |

## Production URLs
- **HTTP**: http://call.getcrazywisdom.com/vibecoding/
- **HTTPS**: https://call.getcrazywisdom.com/vibecoding/ ⭐ **MAIN URL**
- **Health Check**: https://call.getcrazywisdom.com/vibecoding/health

## Outstanding Issues

### UI Problems 🚨
- App is functionally working (all health checks pass)
- SSL and networking fully operational  
- **UI is "radically disturbed" compared to local development**
- Need to investigate differences in styling, layout, or component rendering

### Potential Causes
1. **Build Environment**: Production vs development build differences
2. **Dependencies**: `npm ci` vs `npm ci --only=production` impact
3. **Static Assets**: Public folder handling differences
4. **CSS/Styling**: Missing stylesheets or assets
5. **Environment Variables**: Production vs development settings
6. **Next.js Configuration**: Routing or base path issues

## Next Steps for UI Debugging
1. Compare local development UI with production
2. Check browser developer tools for missing assets
3. Verify all CSS and static files are loading correctly
4. Compare local vs production build outputs
5. Check Next.js build logs for warnings/errors

## Timeline
- **Start**: Non-working Docker nginx setup
- **Duration**: ~1 hour troubleshooting and implementation
- **End**: Working HTTPS app with UI issues to resolve

## Branch Information
- **Branch**: `bad-version-of-ui`
- **Commit**: Contains all working infrastructure changes + UI issues
- **Purpose**: Preserve current state for debugging UI differences

---

*Generated during production deployment troubleshooting session*
*All infrastructure issues resolved - UI investigation pending*