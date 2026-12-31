import { CatalogProvider } from "@/components/CatalogProvider";
import { HomeClient } from "@/components/HomeClient";
import { getCatalog } from "@/lib/data";

export const revalidate = 3600;

/**
 * The full catalog is embedded only here, where the browsing UI needs it.
 * Part/kit pages load just their own row plus lookup tables (getCatalogMeta),
 * so prerendering 1,400+ detail pages doesn't repeat the catalog in each one.
 */
export default async function HomePage() {
  const catalog = await getCatalog();
  return (
    <main className="app">
      <CatalogProvider catalog={catalog}>
        <HomeClient />
      </CatalogProvider>
    </main>
  );
}
