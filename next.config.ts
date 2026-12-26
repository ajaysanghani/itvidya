import type { NextConfig } from "next";

/** Pages of version 1. Temporary redirects, so browsers forget them if a page ever comes back. */
const movedToSource = ["/about", "/principles"];
const movedHome = ["/explore", "/journeys/:path*", "/knowledge/:path*", "/domains/:path*", "/contribute"];

const nextConfig: NextConfig = {
  trailingSlash: false,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      ...movedToSource.map((source) => ({ source, destination: "/source", permanent: false })),
      ...movedHome.map((source) => ({ source, destination: "/", permanent: false })),
    ];
  },
};

export default nextConfig;
