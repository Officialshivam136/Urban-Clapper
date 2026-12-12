import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
