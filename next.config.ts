import type { NextConfig } from 'next';

const isProduction = process.env.NODE_ENV === 'production';

/*
  Content-Security-Policy.
  By default it only REPORTS problems (the browser console shows "Content-Security-Policy-Report-Only"
  messages) and blocks nothing. After the console stays quiet while you use every page of the portal,
  set CSP_ENFORCE=true to make it block.
  Note: 'unsafe-inline' for scripts is needed because Next.js writes small inline scripts. A stricter, nonce
  based policy can be added later.
*/
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProduction ? '' : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self'${isProduction ? '' : ' ws: wss:'}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const securityHeaders = [
  // never guess a file type
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // the portal can not be shown inside a frame of another site (clickjacking)
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  {
    key:
      process.env.CSP_ENFORCE === 'true'
        ? 'Content-Security-Policy'
        : 'Content-Security-Policy-Report-Only',
    value: csp,
  },
  // https only, for a year (only in production, so local http keeps working)
  ...(isProduction
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]
    : []),
];

const nextConfig: NextConfig = {
  /* config options here */
  devIndicators: false,
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
  // cacheComponents: true,
  // partialPrefetching: true,
  allowedDevOrigins: ['192.168.1.58'],

  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },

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
