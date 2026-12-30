import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tailwind v4 integration for Turbopack (this is what create-next-app generates).
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [{ source: "/", destination: "/ar", permanent: false }];
  },
};

export default nextConfig;