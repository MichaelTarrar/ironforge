import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: __dirname },
  // Ship Prisma's Linux query engine with the serverless functions.
  outputFileTracingIncludes: {
    "/api/**": ["./src/generated/prisma/*rhel-openssl-3.0.x*"],
  },
  async redirects() {
    return [
      { source: "/why-choose-us", destination: "/", permanent: false },
      { source: "/about", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
