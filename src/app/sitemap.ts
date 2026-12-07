import type { MetadataRoute } from "next";

import { env } from "@/env";

const PUBLIC_PATHS = ["", "/pricing", "/how-it-works", "/privacy", "/terms", "/sign-in"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({
    url: `${env.NEXT_PUBLIC_APP_URL}${path}`,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.6,
  }));
}
