import type { Metadata } from "next";
import { CatalogProvider } from "@/components/CatalogProvider";
import { setting } from "@/lib/catalog";
import { getCatalog } from "@/lib/data";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

/** Site name/description come from the Neon site_settings table. */
export async function generateMetadata(): Promise<Metadata> {
  const catalog = await getCatalog();
  const siteName = setting(catalog, "site_name");
  return {
    metadataBase: new URL(SITE_URL),
    title: siteName,
    openGraph: { siteName, type: "website" },
    description: setting(catalog, "description"),
  };
}

// Catalog comes from Neon; rebuild static pages at most once an hour (ISR).
export const revalidate = 3600;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const catalog = await getCatalog();

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <CatalogProvider catalog={catalog}>{children}</CatalogProvider>
      </body>
    </html>
  );
}
