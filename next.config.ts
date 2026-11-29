import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  devIndicators: false,
  async rewrites() {
    return process.env.NODE_ENV === 'development' && !process.env.NEXT_PUBLIC_API_BASE_URL
      ? [{ source: '/tayka-api/:path*', destination: 'http://localhost:3000/api/v1/:path*' }]
      : [];
  },
};

export default nextConfig;
