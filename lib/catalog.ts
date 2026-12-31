/**
 * Client-safe catalog types and pure helpers.
 *
 * Nothing in this module touches the database, so both server components and
 * client components can import it. The data itself is loaded on the server by
 * `lib/data.ts` and handed to client components through `CatalogProvider`.
 * All catalog values (labels, brands, settings, years, parts) come from Neon
 * tables; helpers here only look them up or format them.
 */

import type {
  Brand,
  Category,
  CategoryId,
  Kit,
  LabelRow,
  MenuCategoryRow,
  MustangYear,
  Part,
  PartStyle,
  SiteSettings,
  Tier,
} from "./types";

export type {
  Brand,
  Category,
  CategoryId,
  Kit,
  LabelRow,
  MenuCategoryRow,
  MustangYear,
  Part,
  PartStyle,
  SiteSettings,
  Tier,
};

export type YearInfo = {
  year: MustangYear;
  note: string;
  photo: string;
};

/** Everything the client-side UI needs, loaded once per render on the server. */
export type Catalog = {
  kits: Kit[];
  parts: Part[];
  /** Top-level categories in display order. */
  categories: Category[];
  /** Kit + part count per top-level category (nested categories roll up). */
  categoryCounts: Record<CategoryId, number>;
  years: YearInfo[];
  /** Every row of the Neon categories table (groups and subcategories). */
  menuCategories: MenuCategoryRow[];
  /** site_settings key/value rows. */
  settings: SiteSettings;
  /** brands table rows. */
  brands: Brand[];
  /** labels table rows (display text for field values). */
  labels: LabelRow[];
};

/**
 * Lightweight lookup tables (no parts/kits/years) for pages that only need
 * labels, brand links, tier names or settings — e.g. part/kit detail pages.
 * Embedding the full Catalog there would repeat it in every prerendered page.
 */
export type CatalogMeta = Pick<Catalog, "menuCategories" | "settings" | "brands" | "labels">;

/** A site_settings value, or the fallback when the row is missing/blank. */
export function setting(catalog: Pick<Catalog, "settings">, key: string, fallback = ""): string {
  const value = catalog.settings[key]?.trim();
  return value ? value : fallback;
}

function capitalize(value: string): string {
  const v = value.trim();
  return v ? v.charAt(0).toUpperCase() + v.slice(1) : "";
}

/**
 * Display label for a field value from the labels table
 * Falls back to capitalizing
 * the raw value when no label row exists.
 */
export function labelFor(
  labels: LabelRow[],
  field: string,
  value: string | null | undefined,
): string {
  if (!value?.trim()) return "";
  const row = labels.find((l) => l.field === field && l.value === value.trim());
  return row?.label ?? capitalize(value);
}

export function styleLabel(labels: LabelRow[], style: PartStyle | null | undefined): string {
  return labelFor(labels, "style", style);
}

export function soldAsLabel(labels: LabelRow[], soldAs: string | null | undefined): string {
  return labelFor(labels, "sold_as", soldAs);
}

/**
 * Display title for a kit tier: a labels row (field "tier") when present,
 * otherwise the kit-tier category row's name without a trailing "Kits".
 */
export function tierLabel(
  catalog: Pick<Catalog, "labels" | "menuCategories">,
  tier: Tier | null | undefined,
): string {
  if (!tier) return "";
  const fromLabels = catalog.labels.find((l) => l.field === "tier" && l.value === tier);
  if (fromLabels) return fromLabels.label;
  const row = catalog.menuCategories.find(
    (r) => r.kind === "kit-tier" && r.filterValue === tier,
  );
  if (row) return row.name.replace(/\s+kits$/i, "");
  return capitalize(tier);
}

/** Brand homepage from the brands table, if one is recorded. */
export function brandHomepage(brands: Brand[], brand: string): string | undefined {
  return brands.find((b) => b.brand === brand)?.homepageUrl ?? undefined;
}

/** Maker link for a part/kit: its source_url, else the brand homepage. */
export function makerUrl(
  catalog: Pick<Catalog, "brands">,
  item: { brand: string; sourceUrl?: string },
): string | undefined {
  return item.sourceUrl?.trim() || brandHomepage(catalog.brands, item.brand);
}

export function findKit(kits: Kit[], slug: string): Kit | undefined {
  return kits.find((kit) => kit.slug === slug);
}

export function findPart(parts: Part[], slug: string): Part | undefined {
  return parts.find((part) => part.slug === slug);
}

export function kitsForYear(kits: Kit[], year: MustangYear): Kit[] {
  return kits.filter((kit) => kit.years.includes(year));
}

export function partsForYear(
  parts: Part[],
  year: MustangYear,
  area: string,
  style = "all",
): Part[] {
  return parts.filter((part) => {
    if (area !== "all" && part.area !== area) return false;
    if (!part.years.includes(year)) return false;
    if (style !== "all" && part.style !== style) return false;
    return true;
  });
}

function haystack(item: Kit | Part): string {
  const pn = "pn" in item ? item.pn : "";
  return [item.brand, item.name, pn, item.overview, item.tags.join(" ")]
    .join(" ")
    .toLowerCase();
}

export function searchKits(kits: Kit[], query: string): Kit[] {
  const q = query.trim().toLowerCase();
  if (!q) return kits;
  return kits.filter((kit) => haystack(kit).includes(q));
}

export function searchParts(parts: Part[], query: string): Part[] {
  const q = query.trim().toLowerCase();
  if (!q) return parts;
  return parts.filter((part) => haystack(part).includes(q));
}

export function relatedKits(kits: Kit[], kit: Kit, n = 4): Kit[] {
  return kits.filter((k) => k.tier === kit.tier && k.slug !== kit.slug).slice(0, n);
}

export function relatedParts(parts: Part[], part: Part, n = 4): Part[] {
  return parts
    .filter((p) => p.area === part.area && p.style === part.style && p.slug !== part.slug)
    .slice(0, n);
}

/**
 * Install badge text. Tier/install wording comes from the labels table
 * (field "install", keyed by tier or by "bolt-on"/"moderate"); the only
 * logic in code is detecting a bolt-on mention in the install text.
 */
export function installBadge(catalog: Pick<Catalog, "labels">, item: Kit | Part): string {
  if ("tier" in item && item.tier) {
    const fromLabels = catalog.labels.find(
      (l) => l.field === "install" && l.value === item.tier,
    );
    if (fromLabels) return fromLabels.label;
  }
  const key = /bolt/i.test(item.install) ? "bolt-on" : "moderate";
  return labelFor(catalog.labels, "install", key);
}

/** Photo to show for a part, from the database only. */
export function partPhoto(part: Part): string | undefined {
  return part.photo || undefined;
}

/** Photo to show for a kit, from the database only. */
export function kitPhoto(kit: Kit): string | undefined {
  return kit.photo || undefined;
}

/** Split a price range like "$150–$175 each" into the amount and "per each"/"per pair". */
export function splitPrice(
  priceRange: string,
  soldAs?: string | null,
): { amount: string; unit: string | null } {
  const text = priceRange.trim();
  const trailing = text.match(/^(.*?)\s+(each|pair)$/i);
  if (trailing) {
    if (/\b(each|pair)\b/i.test(trailing[1])) return { amount: text, unit: null };
    return { amount: trailing[1], unit: `per ${trailing[2].toLowerCase()}` };
  }
  // e.g. "About $337 each / $670 pair": the amount already names the units.
  if (/\b(each|pair)\b/i.test(text)) return { amount: text, unit: null };
  const unit = soldAs?.trim();
  return { amount: text, unit: unit ? `per ${unit}` : null };
}

/** Break an overview into sentence lines for the RockAuto-style rows. */
export function overviewLines(text: string): string[] {
  return text
    .split(/(?<=\.)\s+(?=[A-Z0-9(])/)
    .map((line) => line.trim())
    .filter(Boolean);
}
