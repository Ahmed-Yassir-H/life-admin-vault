import type { MetadataRoute } from "next";

/** Only the public landing page is worth indexing; everything else is private. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/$", disallow: "/" },
  };
}
