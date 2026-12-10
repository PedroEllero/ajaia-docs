import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Clipboard/fullscreen left unrestricted so TipTap copy/paste is not affected.
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=(), midi=(), display-capture=(), accelerometer=(), gyroscope=(), magnetometer=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  // Tailwind v4 is compiled by this loader (there is no PostCSS config); without it no utilities ship.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Bundle the demo SQLite DB into every serverless function that may open Prisma.
  // Without this, /tmp copy finds nothing and auth returns 500 on Vercel.
  outputFileTracingIncludes: {
    "/*": ["./prisma/seed.db"],
    "/api/**/*": ["./prisma/seed.db"],
    "/api/auth/**/*": ["./prisma/seed.db"],
    "/login": ["./prisma/seed.db"],
    "/register": ["./prisma/seed.db"],
    "/dashboard/**/*": ["./prisma/seed.db"],
    "/documents/**/*": ["./prisma/seed.db"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;