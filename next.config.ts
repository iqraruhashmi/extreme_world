import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      { source: "/custom-tour/:path*", destination: "/customTour/:path*", permanent: true },
      { source: "/experiences/:path*", destination: "/customTour/:path*", permanent: true },
      { source: "/experience/:path*", destination: "/customTour/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
