import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  devIndicators: false,
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
  // cacheComponents: true,
  // partialPrefetching: true,
  allowedDevOrigins: ['192.168.1.58'],

  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
