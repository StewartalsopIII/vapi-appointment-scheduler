/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable strict mode for better development experience
  reactStrictMode: true,
  
  // Optimize for production
  swcMinify: true,
  
  // Configure environment variables
  env: {
    CUSTOM_KEY: process.env.CUSTOM_KEY,
  },
  
  // Configure headers for security and CORS if needed
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
        ],
      },
    ];
  },
  
  // Configure for Docker deployment
  output: 'standalone',
  
  // Configure image optimization
  images: {
    unoptimized: false,
  },
  
  // Configure basePath for subdirectory deployment if needed
  // basePath: '/vibecoding',
  
  // Experimental features
  experimental: {
    // Enable modern bundling
    esmExternals: true,
  },
};

module.exports = nextConfig;