import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  allowedDevOrigins: ['**.run.app', '**.googleusercontent.com', '127.0.0.1'],
  poweredByHeader: false,
};

export default nextConfig;
