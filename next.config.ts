import type { NextConfig } from "next";

/** Sent with every page. They stop other sites framing or borrowing ours. */
const securityHeaders = [
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Other sites learn that a visitor came from us, not which campaign they read
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Prayers can be recorded, and places found nearby; nothing else is used
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), geolocation=(self), payment=(), usb=(), browsing-topics=()' },
  // Browsers ignore this on http, so it does nothing on your own computer
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  productionBrowserSourceMaps: false,
  poweredByHeader: false,

  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  
  // ✅ Image optimization configuration
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '5000',
      },
      {
        protocol: 'https',
        hostname: 'honestneeds-backend.onrender.com',
      },
      {
        protocol: 'https',
        hostname: 'api.honestneed.com',
      },
      {
        protocol: 'https',
        hostname: '**.honestneed.com',
      },
    ],
  },
  
  // ✅ API Proxy
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/api/:path*',
          destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/:path*`,
        },
      ],
    };
  },

  // ✅ Spec-friendly aliases → canonical routes used across the app.
  //    The floating mobile nav links to the canonical routes directly (no hop);
  //    these keep the spec URLs (/explore, /campaigns/create) resolving too.
  async redirects() {
    return [
      { source: '/explore', destination: '/discover', permanent: false },
      { source: '/campaigns/create', destination: '/campaigns/new', permanent: false },

      // Battle Buddies for Vets moved to a separate site. Everything under
      // /veterans and /battle-buddies now 308-redirects there so old bookmarks,
      // shared links, and in-app references all land in one place.
      // Platform-level veteran recognition (campaign flagging, Sponsorship Pool
      // ordering, veteran_profile on User) stays on honestneed.com.
      {
        source: '/veterans',
        destination: 'https://battlebuddiesforvets.vercel.app/Veterans',
        permanent: true,
        basePath: false,
      },
      {
        source: '/veterans/:path*',
        destination: 'https://battlebuddiesforvets.vercel.app/Veterans',
        permanent: true,
        basePath: false,
      },
      {
        source: '/battle-buddies',
        destination: 'https://battlebuddiesforvets.vercel.app/Veterans',
        permanent: true,
        basePath: false,
      },
      {
        source: '/battle-buddies/:path*',
        destination: 'https://battlebuddiesforvets.vercel.app/Veterans',
        permanent: true,
        basePath: false,
      },
    ];
  },
  
  // ✅ TypeScript
  typescript: {
    ignoreBuildErrors: true,
  },
  
  // ✅ Styled Components
  compiler: {
    // Debug messages can hold personal details, so visitors' browsers never get them.
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false,
    styledComponents: {
      displayName: process.env.NODE_ENV !== 'production',
      ssr: true,
      minify: process.env.NODE_ENV === 'production',
    },
  },
};

export default nextConfig;
