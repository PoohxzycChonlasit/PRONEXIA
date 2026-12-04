import type { NextConfig } from "next";

const config: NextConfig = {
  ...(process.env.PRONEXIA_NEXT_DIST_DIR ? { distDir: process.env.PRONEXIA_NEXT_DIST_DIR } : {}),
  poweredByHeader: false,
  transpilePackages: ["@pronexia/contracts"],
};

export default config;
