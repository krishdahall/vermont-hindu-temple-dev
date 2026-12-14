import type { NextConfig } from "next";

const securityHeaders = [
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self)" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
];

const nextConfig: NextConfig = {
  async redirects() { return [{ source: "/:path*", has: [{ type: "host", value: "vermont-hindu-temple-dev.vercel.app" }], destination: "https://vthindutemple.vercel.app/:path*", permanent: true }]; },
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "7mb" } },
  images: process.env.SUPABASE_URL ? {
    remotePatterns: [{ protocol: "https", hostname: new URL(process.env.SUPABASE_URL).hostname, pathname: "/storage/v1/object/public/temple-media/**" }],
  } : undefined,
  async headers() { return [{ source: "/(.*)", headers: securityHeaders }]; },
};

export default nextConfig;
