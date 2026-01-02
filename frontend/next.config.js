/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Ensure API routes don't conflict with external Flask backend
  async rewrites() {
    return []
  },
  // Configure build directory to avoid OneDrive sync issues
  distDir: '.next',
  // Disable trace file to avoid EPERM errors with OneDrive
  onDemandEntries: {
    maxInactiveAge: 25 * 1000,
    pagesBufferLength: 2,
  },
}

module.exports = nextConfig
