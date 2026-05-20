import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  env: {
    VM1_API_URL: process.env.VM1_API_URL || "http://135.235.152.139:8000",
  },
};

export default nextConfig;
