import type { MetadataRoute } from "next";
import { getKitSlugs, getPartSlugs } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [kits, parts] = await Promise.all([getKitSlugs(), getPartSlugs()]);
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    ...kits.map((slug) => ({
      url: `${SITE_URL}/kits/${slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...parts.map((slug) => ({
      url: `${SITE_URL}/parts/${slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
