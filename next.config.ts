import type { NextConfig } from 'next';

// The site opens on the www address. Anyone who types the bare domain is sent to www with a
// permanent (301-style) redirect, so Google also sees only one address.
// Change SITE_DOMAIN in the Hostinger environment variables if the domain ever changes.
const domain = (process.env.SITE_DOMAIN || 'kitchenflix.in').replace(/^www\./, '');

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: 'm.media-amazon.com' },
      { protocol: 'https', hostname: 'rukminim2.flixcart.com' },
    ],
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: domain }],
        destination: `https://www.${domain}/:path*`,
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
