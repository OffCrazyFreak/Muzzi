import type { NextConfig } from "next";

// The pipeline backend is a separate process on a separate port. Proxying it
// under /api keeps the browser on one origin, so there is no CORS in
// production and no absolute URL baked into the client bundle.
const API = process.env.MUZZI_API_URL ?? "http://127.0.0.1:8765";

const nextConfig: NextConfig = {
  devIndicators: false,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API}/api/:path*` }];
  },
};

export default nextConfig;
