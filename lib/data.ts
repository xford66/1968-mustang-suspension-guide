import "server-only";

/**
 * Server-side data access: every kit, part, category and model year the site
 * shows is loaded from the Neon Postgres database here.
 *
 * Server components call these functions directly. Homepage client components
 * get the catalog through <CatalogProvider> (mounted in app/page.tsx) and the
 * pure helpers in lib/catalog.ts, so the database driver and connection
 * string never reach the browser.
 *
 * Connection string, first one set wins:
 *   DATABASE_URL_READONLY      read-only role (preferred; the site only reads)
 *   DATABASE_URL_DATABASE_URL  set by the Vercel + Neon integration
 *   DATABASE_URL               generic fallback (used by CI)
 * See .env.example.
 */

import { cache } from "react";
import { neon } from "@neondatabase/serverless";
import { menuGroups } from "./menu";
import type {
  Brand,
  Catalog,
  CatalogMeta,
  Category,
  CategoryId,
  Kit,
  LabelRow,
  MenuCategoryRow,
  MustangYear,
  Part,
  SiteSettings,
  Tier,
  YearInfo,
} from "./catalog";

export * from "./catalog";

// ---------------------------------------------------------------------------
// Connection
// ---------------------------------------------------------------------------

function databaseUrl(): string {
  const url =
    process.env.DATABASE_URL_READONLY ??
    process.env.DATABASE_URL_DATABASE_URL ??
    process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "No database connection string. Set DATABASE_URL_READONLY, DATABASE_URL_DATABASE_URL or DATABASE_URL " +
        "to the Neon Postgres URL. On Vercel it comes from the Neon integration; " +
        "locally, copy .env.example to .env.local and fill it in.",
    );
  }
  return url;
}

let client: ReturnType<typeof neon> | undefined;

function db() {
  client ??= neon(databaseUrl());
  return client;
}

// ---------------------------------------------------------------------------
// Row types (exact column names in neon-mustang-database)
// ---------------------------------------------------------------------------

type KitRow = {
  slug: string;
  category_id: string;
  brand: string;
  name: string;
  tier: string;
  overview: string;
  install: string;
  details: string;
  price_range: string;
  tags: string[];
  photo: string | null;
  sort: number | null;
  source_url: string | null;
  verified_at: string | null;
  years: number[];
};

type PartRow = {
  slug: string;
  category_id: string;
  brand: string;
  name: string;
  pn: string | null;
  style: string | null;
  sold_as: string | null;
  overview: string;
  install: string;
  details: string;
  price_range: string;
  tags: string[];
  photo: string | null;
  sort: number | null;
  source_url: string | null;
  verified_at: string | null;
  years: number[];
};

type CategoryRow = {
  id: string;
  name: string;
  parent_id: string | null;
  display_order: number;
  ready: boolean;
  icon: string | null;
  blurb: string | null;
  kind: string | null;
  filter_field: string | null;
  filter_value: string | null;
  source_category: string | null;
};

type BrandRow = {
  brand: string;
  homepage_url: string | null;
};

type SettingRow = {
  key: string;
  value: string | null;
};

type LabelDbRow = {
  field: string;
  value: string;
  label: string;
};

type YearRow = {
  year: number;
  note: string | null;
  photo_url: string | null;
};

/** Years come from the part_years/kit_years tables; no hardcoded year list. */
function toYears(values: number[] | null): MustangYear[] {
  return (values ?? []).map((y) => Number(y));
}

function toKit(row: KitRow): Kit {
  return {
    slug: row.slug,
    brand: row.brand,
    name: row.name,
    // Unknown or blank tiers are kept as given (null when blank) instead of failing.
    tier: row.tier ? (row.tier as Tier) : null,
    categoryId: row.category_id,
    years: toYears(row.years),
    overview: row.overview,
    tags: row.tags ?? [],
    install: row.install,
    priceRange: row.price_range,
    details: row.details,
    photo: row.photo ?? undefined,
    sourceUrl: row.source_url?.trim() || undefined,
    verifiedAt: row.verified_at ?? undefined,
  };
}

function toPart(row: PartRow, categoryIds: Set<string>): Part {
  const where = `parts.${row.slug}`;
  if (!categoryIds.has(row.category_id)) {
    throw new Error(
      `Unknown category_id ${JSON.stringify(row.category_id)} for ${where}: not in the categories table`,
    );
  }
  // Blank style, blank / "set" / "kit" sold_as and a missing part number are
  // all valid; the UI leaves the matching label out.
  return {
    slug: row.slug,
    brand: row.brand,
    name: row.name,
    pn: row.pn ?? "",
    area: row.category_id,
    style: row.style?.trim() ? row.style.trim() : null,
    years: toYears(row.years),
    soldAs: row.sold_as?.trim() ?? "",
    overview: row.overview,
    tags: row.tags ?? [],
    install: row.install,
    priceRange: row.price_range,
    details: row.details,
    photo: row.photo ?? undefined,
    sourceUrl: row.source_url?.trim() || undefined,
    verifiedAt: row.verified_at ?? undefined,
  };
}


function toMenuCategories(rows: CategoryRow[]): MenuCategoryRow[] {
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    parentId: row.parent_id,
    displayOrder: Number(row.display_order),
    ready: Boolean(row.ready),
    icon: row.icon,
    blurb: row.blurb,
    kind: row.kind,
    filterField: row.filter_field,
    filterValue: row.filter_value,
    sourceCategory: row.source_category,
  }));
}

function toBrands(rows: BrandRow[]): Brand[] {
  return rows.map((row) => ({ brand: row.brand, homepageUrl: row.homepage_url }));
}

function toSettings(rows: SettingRow[]): SiteSettings {
  const settings: SiteSettings = {};
  for (const row of rows) {
    if (row.value != null) settings[row.key] = row.value;
  }
  return settings;
}

function toLabels(rows: LabelDbRow[]): LabelRow[] {
  return rows.map((row) => ({ field: row.field, value: row.value, label: row.label }));
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

/**
 * Load the whole catalog in one HTTP round trip (read-only transaction).
 * Wrapped in React `cache` so a page, its metadata and the root layout share
 * one database call per render. Pages revalidate hourly (ISR).
 */
export const getCatalog = cache(async (): Promise<Catalog> => {
  const sql = db();
  const [kitRows, partRows, categoryRows, yearRows, brandRows, settingRows, labelRows] =
    (await sql.transaction(
    [
      sql`
        SELECT k.slug, k.category_id, k.brand, k.name, k.tier, k.overview,
               k.install, k.details, k.price_range, k.tags, k.photo, k.sort,
               k.source_url, k.verified_at::text AS verified_at,
               COALESCE(
                 (SELECT array_agg(ky.year ORDER BY ky.year)
                    FROM kit_years ky WHERE ky.kit_slug = k.slug),
                 '{}'
               ) AS years
          FROM kits k
         ORDER BY k.sort NULLS LAST, k.brand, k.name, k.slug`,
      sql`
        SELECT p.slug, p.category_id, p.brand, p.name, p.pn, p.style, p.sold_as,
               p.overview, p.install, p.details, p.price_range, p.tags, p.photo, p.sort,
               p.source_url, p.verified_at::text AS verified_at,
               COALESCE(
                 (SELECT array_agg(py.year ORDER BY py.year)
                    FROM part_years py WHERE py.part_slug = p.slug),
                 '{}'
               ) AS years
          FROM parts p
         ORDER BY p.sort NULLS LAST, p.brand, p.name, p.slug`,
      sql`
        SELECT id, name, parent_id, display_order, ready, icon, blurb, kind,
               filter_field, filter_value, source_category
          FROM categories
         ORDER BY display_order, id`,
      sql`
        SELECT year, note, photo_url
          FROM years
         ORDER BY year`,
      sql`
        SELECT brand, homepage_url
          FROM brands
         ORDER BY brand`,
      sql`
        SELECT key, value
          FROM site_settings`,
      sql`
        SELECT field, value, label
          FROM labels
         ORDER BY field, value`,
    ],
    { readOnly: true },
  )) as [KitRow[], PartRow[], CategoryRow[], YearRow[], BrandRow[], SettingRow[], LabelDbRow[]];

  // Display order comes from the `sort` column (curated card order).
  const kits = kitRows.map(toKit);
  const categoryIds = new Set(categoryRows.map((row) => row.id));
  const parts = partRows.map((row) => toPart(row, categoryIds));

  const menuCategories = toMenuCategories(categoryRows);
  const brands = toBrands(brandRows);
  const settings = toSettings(settingRows);
  const labels = toLabels(labelRows);

  if (kits.length === 0 && parts.length === 0) {
    throw new Error(
      "Neon returned no kits or parts. Check that DATABASE_URL_DATABASE_URL points at neon-mustang-database.",
    );
  }

  // Top-level categories, in display order.
  const categories: Category[] = menuGroups(menuCategories);

  // Roll nested categories up to their root group.
  const parentOf = new Map(categoryRows.map((row) => [row.id, row.parent_id]));
  const rootOf = (id: string): string => {
    let current = id;
    for (let i = 0; i < 10; i++) {
      const parent = parentOf.get(current);
      if (!parent) return current;
      current = parent;
    }
    return current;
  };
  const categoryCounts: Record<CategoryId, number> = {};
  for (const c of categories) categoryCounts[c.id] = 0;
  for (const row of [...kitRows, ...partRows]) {
    const root = rootOf(row.category_id);
    if (root in categoryCounts) categoryCounts[root] += 1;
  }

  const years: YearInfo[] = yearRows.map((row) => ({
    year: Number(row.year),
    note: row.note ?? "",
    photo: row.photo_url ?? "",
  }));

  return {
    kits,
    parts,
    categories,
    menuCategories,
    categoryCounts,
    years,
    settings,
    brands,
    labels,
  };
});

export async function getAllKits(): Promise<Kit[]> {
  return (await getCatalog()).kits;
}

export async function getAllParts(): Promise<Part[]> {
  return (await getCatalog()).parts;
}

/** site_settings only — for root layout metadata, no catalog payload. */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  const sql = db();
  const rows = (await sql`SELECT key, value FROM site_settings`) as SettingRow[];
  return toSettings(rows);
});

/**
 * Lookup tables only (categories/brands/settings/labels), no parts/kits/years.
 * For part/kit detail pages, which must not embed the full catalog.
 */
export const getCatalogMeta = cache(async (): Promise<CatalogMeta> => {
  const sql = db();
  const [categoryRows, brandRows, settingRows, labelRows] = (await sql.transaction(
    [
      sql`
        SELECT id, name, parent_id, display_order, ready, icon, blurb, kind,
               filter_field, filter_value, source_category
          FROM categories
         ORDER BY display_order, id`,
      sql`SELECT brand, homepage_url FROM brands ORDER BY brand`,
      sql`SELECT key, value FROM site_settings`,
      sql`SELECT field, value, label FROM labels ORDER BY field, value`,
    ],
    { readOnly: true },
  )) as [CategoryRow[], BrandRow[], SettingRow[], LabelDbRow[]];
  return {
    menuCategories: toMenuCategories(categoryRows),
    brands: toBrands(brandRows),
    settings: toSettings(settingRows),
    labels: toLabels(labelRows),
  };
});

/** Slugs only — for generateStaticParams and the sitemap. */
export const getKitSlugs = cache(async (): Promise<string[]> => {
  const sql = db();
  const rows = (await sql`SELECT slug FROM kits ORDER BY slug`) as { slug: string }[];
  return rows.map((row) => row.slug);
});

export const getPartSlugs = cache(async (): Promise<string[]> => {
  const sql = db();
  const rows = (await sql`SELECT slug FROM parts ORDER BY slug`) as { slug: string }[];
  return rows.map((row) => row.slug);
});

export async function getKitBySlug(slug: string): Promise<Kit | undefined> {
  const sql = db();
  const rows = (await sql`
    SELECT k.slug, k.category_id, k.brand, k.name, k.tier, k.overview,
           k.install, k.details, k.price_range, k.tags, k.photo, k.sort,
           k.source_url, k.verified_at::text AS verified_at,
           COALESCE(
             (SELECT array_agg(ky.year ORDER BY ky.year)
                FROM kit_years ky WHERE ky.kit_slug = k.slug),
             '{}'
           ) AS years
      FROM kits k
     WHERE k.slug = ${slug}`) as KitRow[];
  return rows[0] ? toKit(rows[0]) : undefined;
}

export async function getPartBySlug(slug: string): Promise<Part | undefined> {
  const sql = db();
  const rows = (await sql`
    SELECT p.slug, p.category_id, p.brand, p.name, p.pn, p.style, p.sold_as,
           p.overview, p.install, p.details, p.price_range, p.tags, p.photo, p.sort,
           p.source_url, p.verified_at::text AS verified_at,
           COALESCE(
             (SELECT array_agg(py.year ORDER BY py.year)
                FROM part_years py WHERE py.part_slug = p.slug),
             '{}'
           ) AS years,
           c.id AS known_category_id
      FROM parts p
      LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.slug = ${slug}`) as (PartRow & { known_category_id: string | null })[];
  if (!rows[0]) return undefined;
  const categoryIds = new Set(rows[0].known_category_id ? [rows[0].known_category_id] : []);
  return toPart(rows[0], categoryIds);
}
