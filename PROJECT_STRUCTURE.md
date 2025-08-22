# Project Structure

```
vapi-appointment-scheduler/
├── app/                                # Next.js App Router
│   ├── api/                           # API Routes
│   │   └── health/                    # Health check endpoint
│   │       └── route.ts               # Health check API
│   ├── layout.tsx                     # Root layout component
│   ├── page.tsx                       # Home page
│   └── globals.css                    # Global styles with Tailwind
├── components/                        # React Components
│   └── VapiScheduler.tsx             # Main VAPI scheduler component
├── public/                           # Static assets
├── nginx/                            # Nginx configuration
│   └── nginx.conf                    # Nginx proxy config with SSL
├── scripts/                          # Deployment scripts
│   ├── init-letsencrypt.sh          # SSL certificate setup
│   └── deploy.sh                     # Automated deployment
├── certbot/                          # SSL certificates (created at runtime)
│   ├── conf/                         # Certificate configuration
│   ├── www/                          # ACME challenge files
│   └── logs/                         # Certificate logs
├── docker-compose.yml                # Main Docker Compose config
├── docker-compose.prod.yml           # Production overrides
├── Dockerfile                        # Next.js app container
├── .dockerignore                     # Docker build exclusions
├── package.json                      # Node.js dependencies and scripts
├── next.config.js                    # Next.js configuration
├── tailwind.config.js                # Tailwind CSS configuration
├── postcss.config.js                 # PostCSS configuration
├── tsconfig.json                     # TypeScript configuration
├── .env.example                      # Environment variables template
├── .env.local.example                # Local development template
├── .gitignore                        # Git exclusions
├── README.md                         # Complete documentation
└── PROJECT_STRUCTURE.md              # This file
```

## Key Components

### Frontend Application
- **Next.js 14+** with App Router
- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **Lucide React** for icons
- **VAPI Web SDK** for voice integration

### Infrastructure
- **Docker** containerization
- **Nginx** reverse proxy with SSL
- **Let's Encrypt** automated certificates
- **Docker Compose** orchestration

### VAPI Integration
- Voice call initiation and management
- Real-time call status updates
- Mute/unmute functionality
- Error handling and user feedback
- WebSocket support for real-time communication

### Deployment Target
- **Domain**: call.getcrazywisdom.com/vibecoding
- **Server**: Digital Ocean Ubuntu 24.10
- **IP**: 67.205.163.48
- **Ports**: 3006 (HTTP), 3007 (HTTPS)

### Security Features
- SSL/TLS encryption
- Security headers
- Non-root container users
- Environment variable protection
- Rate limiting
- CSRF protection

### Monitoring & Health Checks
- Application health endpoint
- Container health checks
- SSL certificate monitoring
- Automated log rotation
- Resource usage monitoring