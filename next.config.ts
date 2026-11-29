import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  devIndicators: false,
  ...(process.env.TAYKA_TEST_DIST_DIR && {
    distDir: process.env.TAYKA_TEST_DIST_DIR,
    typescript: { tsconfigPath: 'tsconfig.playwright.json' },
  }),
  async rewrites() {
    const upstream = process.env.TAYKA_API_PROXY_TARGET ?? (process.env.NODE_ENV === 'development' ? 'http://localhost:3000/api/v1' : undefined);
    return upstream
      ? [{ source: '/tayka-api/:path*', destination: `${upstream.replace(/\/$/, '')}/:path*` }]
      : [];
  },
};

export default nextConfig;
