import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // Use webpack for PWA compatibility in production
  webpack: (config: any) => {
    return config;
  },
  // Add empty turbopack config to silence the warning
  turbopack: {},
};

// Only apply PWA in production
const withPWA = require("next-pwa")({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  skipWaiting: true,
});

export default process.env.NODE_ENV === "production" ? withPWA(nextConfig) : nextConfig;
