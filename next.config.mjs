/** @type {import('next').NextConfig} */
const nextConfig = {
  // Preview/proxy origins (dev only, harmless in prod)
  allowedDevOrigins: ["https://3000-its1hbi234r4fxen4qgup.e2b.app"],
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
};
export default nextConfig;
