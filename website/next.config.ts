import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  allowedDevOrigins: ['**.run.app', '**.googleusercontent.com', '127.0.0.1'],
  poweredByHeader: false,
  env: {
    PLANT_SCIENTIST_API_URL: process.env.PLANT_SCIENTIST_API_URL ?? '',
  },
};

export default nextConfig;
