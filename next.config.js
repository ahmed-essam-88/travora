/** @type {import('next').NextConfig} */
const path = require("path");
module.exports = {
  webpack: (config) => { config.resolve.alias["@"] = path.resolve(__dirname); return config; },
  reactStrictMode: true,
  experimental: { serverComponentsExternalPackages: ["better-sqlite3"], outputFileTracingIncludes: { "/**": ["./migrations/**/*", "./data/destinations.json"] } },
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ]}];
  },
};
