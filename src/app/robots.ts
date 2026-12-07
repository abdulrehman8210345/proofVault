import type { MetadataRoute } from "next";

import { env } from "@/env";
import { PROTECTED_PATH_PREFIXES } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", ...PROTECTED_PATH_PREFIXES.map((path) => `${path}/`)] },
    sitemap: `${env.NEXT_PUBLIC_APP_URL}/sitemap.xml`,
  };
}
