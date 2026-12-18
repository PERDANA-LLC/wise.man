import type { NextConfig } from "next";

// Lessons are copied into ./content by scripts/copy-content.mjs before each build
// and read at request time. The include below ships them with the server code on Vercel.
const nextConfig: NextConfig = {
  outputFileTracingIncludes: { "/**/*": ["./content/**/*"] },
};

export default nextConfig;
