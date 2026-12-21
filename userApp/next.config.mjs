/** @type {import('next').NextConfig} */
const posApiUrl = (process.env.POS_API_URL || 'http://localhost:8080').replace(/\/+$/, '');

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  async rewrites() {
    return [
      {
        source: '/api/pos/:path*',
        destination: `${posApiUrl}/:path*`,
      },
    ];
  },
};

export default nextConfig;
