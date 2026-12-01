/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export', // static HTML/CSS/JS build in ./out (no Node server needed)
  trailingSlash: true,
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
