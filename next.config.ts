import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Note: removed 'output: export' to support API routes (admin + chat)
  // For Cloudflare Pages deployment, use @cloudflare/next-on-pages adapter
  async redirects() {
    return [
      {
        source: "/landing",
        destination: "/",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
