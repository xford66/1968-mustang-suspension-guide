import type { MetadataRoute } from "next";
import { getAllKits, getAllParts } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [kits, parts] = await Promise.all([getAllKits(), getAllParts()]);
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    ...kits.map((kit) => ({
      url: `${SITE_URL}/kits/${kit.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...parts.map((part) => ({
      url: `${SITE_URL}/parts/${part.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
