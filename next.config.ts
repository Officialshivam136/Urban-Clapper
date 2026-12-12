import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Listing photos are resized in the browser before upload; this leaves headroom.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // Every page shows live stock or a signed-in person, so nothing is prerendered from cache.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
