const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '' // e.g. "/repo-name" on GitHub Pages, empty on Firebase

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export', // static HTML/CSS/JS build in ./out (no Node server needed)
  trailingSlash: true,
  basePath,
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
