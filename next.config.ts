import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dev-only Next.js badge defaults to bottom-left, on top of the black
  // hole; keep it in the other corner.
  devIndicators: { position: "bottom-right" },
};

export default nextConfig;
