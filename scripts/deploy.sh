#!/bin/bash

# VAPI Appointment Scheduler Deployment Script
# This script automates the deployment process for the application

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_NAME="VAPI Appointment Scheduler"
COMPOSE_FILES="-f docker-compose.yml -f docker-compose.prod.yml"

echo -e "${BLUE}### $PROJECT_NAME - Deployment Script ###${NC}"
echo ""

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check prerequisites
echo -e "${YELLOW}### Checking prerequisites...${NC}"

if ! command_exists docker; then
    echo -e "${RED}Error: Docker is not installed${NC}"
    exit 1
fi

if ! command_exists "docker compose"; then
    echo -e "${RED}Error: Docker Compose is not available${NC}"
    exit 1
fi

if ! command_exists npm; then
    echo -e "${RED}Error: npm is not installed${NC}"
    exit 1
fi

echo -e "${GREEN}✓ All prerequisites satisfied${NC}"

# Check if .env file exists
if [ ! -f .env ]; then
    echo -e "${RED}Error: .env file not found${NC}"
    echo -e "${YELLOW}Please copy .env.example to .env and configure your VAPI credentials${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Environment file found${NC}"

# Check critical environment variables
if ! grep -q "NEXT_PUBLIC_VAPI_PUBLIC_KEY=" .env || ! grep -q "NEXT_PUBLIC_VAPI_ASSISTANT_ID=" .env; then
    echo -e "${RED}Error: Missing critical VAPI environment variables${NC}"
    echo -e "${YELLOW}Please ensure NEXT_PUBLIC_VAPI_PUBLIC_KEY and NEXT_PUBLIC_VAPI_ASSISTANT_ID are set in .env${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Environment variables configured${NC}"

# Build the application
echo -e "${YELLOW}### Building Next.js application...${NC}"
npm run build

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Application built successfully${NC}"
else
    echo -e "${RED}✗ Application build failed${NC}"
    exit 1
fi

# Stop existing containers
echo -e "${YELLOW}### Stopping existing containers...${NC}"
docker compose $COMPOSE_FILES down --remove-orphans

# Pull latest images
echo -e "${YELLOW}### Pulling latest Docker images...${NC}"
docker compose $COMPOSE_FILES pull --ignore-pull-failures

# Build and start containers
echo -e "${YELLOW}### Starting services...${NC}"
docker compose $COMPOSE_FILES up -d --build

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Services started successfully${NC}"
else
    echo -e "${RED}✗ Failed to start services${NC}"
    exit 1
fi

# Wait for services to be ready
echo -e "${YELLOW}### Waiting for services to be ready...${NC}"
sleep 10

# Check service health
echo -e "${YELLOW}### Checking service health...${NC}"

# Check if containers are running
if docker compose $COMPOSE_FILES ps | grep -q "Up"; then
    echo -e "${GREEN}✓ Containers are running${NC}"
else
    echo -e "${RED}✗ Some containers are not running${NC}"
    docker compose $COMPOSE_FILES ps
    exit 1
fi

# Test application health
if curl -f -s http://localhost:3006/vibecoding >/dev/null; then
    echo -e "${GREEN}✓ Application is responding${NC}"
else
    echo -e "${YELLOW}! Application health check failed (this may be normal if SSL is not yet configured)${NC}"
fi

# Display status
echo ""
echo -e "${GREEN}### Deployment Complete! ###${NC}"
echo ""
echo -e "Service Status:"
docker compose $COMPOSE_FILES ps
echo ""
echo -e "Your application should be available at:"
echo -e "${GREEN}http://localhost:3006/vibecoding${NC} (HTTP)"
echo -e "${GREEN}https://call.getcrazywisdom.com/vibecoding${NC} (HTTPS - after SSL setup)"
echo ""
echo -e "Useful commands:"
echo -e "${YELLOW}docker compose $COMPOSE_FILES logs -f${NC} - View logs"
echo -e "${YELLOW}docker compose $COMPOSE_FILES down${NC} - Stop services"
echo -e "${YELLOW}docker compose $COMPOSE_FILES restart${NC} - Restart services"
echo ""
echo -e "To set up SSL certificates, run:"
echo -e "${YELLOW}npm run ssl:init${NC}"
echo ""
echo -e "${GREEN}Deployment completed successfully!${NC}"