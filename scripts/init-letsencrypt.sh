#!/bin/bash

# Initialize Let's Encrypt certificates for VAPI Appointment Scheduler
# This script sets up SSL certificates for call.getcrazywisdom.com

set -e

# Configuration
domains=(call.getcrazywisdom.com)
rsa_key_size=4096
data_path="./certbot"
email="admin@getcrazywisdom.com" # Update this to your actual email!
staging=0 # Set to 1 if you're testing your setup to avoid hitting request limits

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}### VAPI Appointment Scheduler - SSL Initialization ###${NC}"
echo ""

# Check if Docker and Docker Compose are available
if ! command -v docker &> /dev/null; then
    echo -e "${RED}Error: Docker is not installed or not in PATH${NC}"
    exit 1
fi

if ! command -v docker compose &> /dev/null; then
    echo -e "${RED}Error: Docker Compose is not installed or not available${NC}"
    exit 1
fi

echo -e "${YELLOW}### Downloading recommended TLS parameters ...${NC}"
mkdir -p "$data_path/conf"
curl -s https://raw.githubusercontent.com/certbot/certbot/master/certbot-nginx/certbot_nginx/_internal/tls_configs/options-ssl-nginx.conf > "$data_path/conf/options-ssl-nginx.conf"
curl -s https://raw.githubusercontent.com/certbot/certbot/master/certbot/certbot/ssl-dhparams.pem > "$data_path/conf/ssl-dhparams.pem"
echo -e "${GREEN}✓ TLS parameters downloaded${NC}"

echo -e "${YELLOW}### Creating dummy certificate for $domains ...${NC}"
path="/etc/letsencrypt/live/$domains"
mkdir -p "$data_path/conf/live/$domains"
docker compose run --rm --entrypoint "\
  openssl req -x509 -nodes -newkey rsa:$rsa_key_size -days 1\
    -keyout '$path/privkey.pem' \
    -out '$path/fullchain.pem' \
    -subj '/CN=localhost'" certbot
echo -e "${GREEN}✓ Dummy certificate created${NC}"

echo -e "${YELLOW}### Starting nginx ...${NC}"
docker compose up --force-recreate -d nginx
echo -e "${GREEN}✓ Nginx started${NC}"

echo -e "${YELLOW}### Deleting dummy certificate for $domains ...${NC}"
docker compose run --rm --entrypoint "\
  rm -Rf /etc/letsencrypt/live/$domains && \
  rm -Rf /etc/letsencrypt/archive/$domains && \
  rm -Rf /etc/letsencrypt/renewal/$domains.conf" certbot
echo -e "${GREEN}✓ Dummy certificate removed${NC}"

echo -e "${YELLOW}### Requesting Let's Encrypt certificate for $domains ...${NC}"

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
if [ $staging != "0" ]; then 
    staging_arg="--staging"
    echo -e "${YELLOW}Running in staging mode${NC}"
fi

docker compose run --rm --entrypoint "\
  certbot certonly --webroot -w /var/www/certbot \
    $staging_arg \
    $email_arg \
    $domain_args \
    --rsa-key-size $rsa_key_size \
    --agree-tos \
    --force-renewal" certbot

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ SSL certificate obtained successfully${NC}"
else
    echo -e "${RED}✗ Failed to obtain SSL certificate${NC}"
    exit 1
fi

echo -e "${YELLOW}### Reloading nginx ...${NC}"
docker compose exec nginx nginx -s reload

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Nginx reloaded successfully${NC}"
else
    echo -e "${RED}✗ Failed to reload nginx${NC}"
    exit 1
fi

echo ""
echo -e "${GREEN}### SSL Initialization Complete! ###${NC}"
echo ""
echo -e "Your application should now be available at:"
echo -e "${GREEN}https://call.getcrazywisdom.com/vibecoding${NC}"
echo ""
echo -e "Certificate details:"
echo -e "Domain: ${domains[0]}"
echo -e "RSA Key Size: $rsa_key_size"
echo -e "Email: $email"
echo ""
echo -e "To check certificate status:"
echo -e "${YELLOW}openssl s_client -connect call.getcrazywisdom.com:443 -servername call.getcrazywisdom.com${NC}"
echo ""
echo -e "To check certificate expiry:"
echo -e "${YELLOW}echo | openssl s_client -connect call.getcrazywisdom.com:443 2>/dev/null | openssl x509 -noout -dates${NC}"
echo ""
echo -e "${GREEN}SSL setup completed successfully!${NC}"