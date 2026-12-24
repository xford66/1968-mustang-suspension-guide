/** Public site identity, shared by metadata, sitemap and robots. */
export const SITE_NAME = "1964½–1970 Mustang Parts Guide";

/** Canonical origin. Override with NEXT_PUBLIC_SITE_URL if a custom domain is added. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://mustangprojectguide.vercel.app"
).replace(/\/$/, "");
