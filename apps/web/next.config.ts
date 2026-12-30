import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    "@codemotion/shared",
    "@codemotion/scene-schema",
    "@codemotion/animation-core",
    "@codemotion/engine-ascii",
    "@codemotion/engine-canvas",
    "@codemotion/engine-three",
  ],
};

export default nextConfig;
