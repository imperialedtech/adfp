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
  images: { remotePatterns: storageHosts() },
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
