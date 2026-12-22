/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {},
  async redirects() {
    // The preview password gate is gone; keep old shared links working.
    return [{ source: "/login", destination: "/", permanent: false }];
  },
};

export default nextConfig;
