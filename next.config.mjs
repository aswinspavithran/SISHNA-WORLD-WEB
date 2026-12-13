/** @type {import('next').NextConfig} */
const nextConfig = {
  // Preview/proxy origins (dev only, harmless in prod).
  // NOTE: Next matches bare hostnames (not full URLs) — see block-cross-site.js.
  allowedDevOrigins: ["*.e2b.app"],
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
};
export default nextConfig;
