import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/about", destination: "/#about", permanent: true },
      { source: "/journey", destination: "/#journey", permanent: true },
      { source: "/contact", destination: "/#contact", permanent: true },
      { source: "/resume", destination: "/#experience", permanent: true },
      { source: "/services", destination: "/#experience", permanent: true },
      { source: "/projects/:path*", destination: "/#projects", permanent: true },
      { source: "/education/:path*", destination: "/#journey", permanent: true },
    ];
  },
};

export default nextConfig;
