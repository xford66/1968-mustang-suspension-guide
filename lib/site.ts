/** Canonical origin. Override with NEXT_PUBLIC_SITE_URL if a custom domain is added.
 * Site name/description live in the Neon site_settings table. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://mustangprojectguide.vercel.app"
).replace(/\/$/, "");
