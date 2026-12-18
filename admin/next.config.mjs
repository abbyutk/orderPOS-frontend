/** @type {import('next').NextConfig} */
const imageHost = (process.env.IMAGE_HOST_URL || "").replace(/\/$/, "");
const wsHost = (process.env.NEXT_PUBLIC_POS_WS_URL || "").replace(/\/$/, "");

function buildCsp() {
  const host = imageHost ? ` ${imageHost}` : "";
  const ws = wsHost ? ` ${wsHost}` : "";
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' 'unsafe-eval'${host}`,
    `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com${host}`,
    `img-src 'self' data: blob: https://images.unsplash.com${host}`,
    "font-src 'self' data: https://fonts.gstatic.com",
    `connect-src 'self'${host}${ws}`,
    `media-src 'self'${host}`,
    "frame-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
  ].join("; ");
}

const nextConfig = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_IMAGE_HOST_URL: process.env.IMAGE_HOST_URL || "",
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: buildCsp(),
          },
        ],
      },
    ];
  },
  async rewrites() {
    const base = process.env.POS_API_URL || "http://172.18.0.1:8080";
    return [
      {
        source: "/api/pos/:path*",
        destination: `${base}/:path*`,
      },
    ];
  },
};

export default nextConfig;
