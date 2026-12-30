import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    "@codemotion/shared",
    "@codemotion/scene-schema",
    "@codemotion/animation-core",
  ],
};

export default nextConfig;
