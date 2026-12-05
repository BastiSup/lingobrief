import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  // Loaded from node_modules at runtime: kuromoji reads its dictionary files
  // from its own package folder, which bundling would break.
  serverExternalPackages: ["kuroshiro", "kuroshiro-analyzer-kuromoji", "kuromoji"],
  experimental: {
    optimizePackageImports: ["pinyin-pro", "es-hangul"],
  },
};

export default nextConfig;
