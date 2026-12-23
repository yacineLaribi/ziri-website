/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Product photos come from whatever URL an admin provides, so they aren't proxied.
    unoptimized: true,
  },
  async redirects() {
    // The old account page was template filler; order tracking replaces it.
    return [{ source: "/profile", destination: "/track", permanent: true }]
  },
}

export default nextConfig
