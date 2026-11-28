import type { NextConfig } from "next";

/** Uploaded device photos are served from the Supabase Storage host. */
function storageHosts() {
  try {
    return [{ protocol: "https" as const, hostname: new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname, pathname: "/storage/v1/object/public/device-images/**" }];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  // Lets the dev server hydrate when opened as 127.0.0.1 instead of localhost (otherwise buttons do nothing).
  allowedDevOrigins: ["127.0.0.1"],
  images: { remotePatterns: storageHosts() },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
    ];
  },
  // Photos are posted to a server action; the default 1 MB limit is below the 2 MB photo limit.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
