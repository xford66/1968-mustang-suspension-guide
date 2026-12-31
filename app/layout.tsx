import type { Metadata } from "next";
import { setting } from "@/lib/catalog";
import { getSiteSettings } from "@/lib/data";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

/** Site name/description come from the Neon site_settings table. */
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const siteName = setting({ settings }, "site_name");
  return {
    metadataBase: new URL(SITE_URL),
    title: siteName,
    openGraph: { siteName, type: "website" },
    description: setting({ settings }, "description"),
  };
}

// Catalog comes from Neon; rebuild static pages at most once an hour (ISR).
export const revalidate = 3600;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
      <body>{children}</body>
    </html>
  );
}
