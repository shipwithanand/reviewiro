import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@reviewiro/core", "@reviewiro/google", "@reviewiro/email"],
};

export default nextConfig;
