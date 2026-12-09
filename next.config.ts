import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "g.cricapi.com" },
      { protocol: "https", hostname: "h.cricapi.com" },
      { protocol: "https", hostname: "**.cricapi.com" },
      { protocol: "https", hostname: "**.cricketdata.org" },
      { protocol: "https", hostname: "**.entitysport.com" },
    ],
  },
};

export default nextConfig;
