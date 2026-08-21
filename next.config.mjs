/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath: process.env.GITHUB_PAGES ? '/kostanay-zdorovyy' : '',
  images: { unoptimized: true },
};

export default nextConfig;
