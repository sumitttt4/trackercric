import type { NextConfig } from "next";

// CADENCE_EXPORT=1 builds the static bundle the Android app ships (scripts/build-android.sh).
const exportBuild = process.env.CADENCE_EXPORT === "1";

const nextConfig: NextConfig = exportBuild
  ? { output: "export", trailingSlash: true, images: { unoptimized: true } }
  : {};

export default nextConfig;
