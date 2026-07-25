import type { NextConfig } from "next";

const API_URL = process.env.NEXT_PUBLIC_API_URL || ''

const nextConfig: NextConfig = {
  output: "standalone",
  // Proxy /docs to Mintlify, /api to Go backend
  async rewrites() {
    const rules: Array<{ source: string; destination: string }> = []

    // Only proxy /api to Go backend when API_URL is configured
    if (API_URL) {
      rules.push({
        source: "/api/:path*",
        destination: `${API_URL}/api/:path*`,
      })
    }

    rules.push(
      {
        source: "/docs",
        destination: "https://fkbounce.mintlify.dev/docs",
      },
      {
        source: "/docs/:path*",
        destination: "https://fkbounce.mintlify.dev/docs/:path*",
      },
    )

    return rules
  },
  // Security headers
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  // Image optimization - allow any external images for user-uploaded content
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
      {
        protocol: "http",
        hostname: "**",
      },
    ],
  },
};

export default nextConfig;
