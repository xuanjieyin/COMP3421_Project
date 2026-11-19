import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // photos are stored in Postgres (see lib/schemas.ts), so no image domain config
  typedRoutes: false,
};

export default nextConfig;
