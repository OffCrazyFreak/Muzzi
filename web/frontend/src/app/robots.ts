import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // The review queue lists real filenames from a personal library. It is
      // the one surface that must never be indexed.
      disallow: ["/review", "/api/"],
    },
  };
}
