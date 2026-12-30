/**
 * Left-menu structure, built entirely from the Neon `categories` table.
 *
 * Rows with no parent are the menu groups. Child rows become sub-items
 * according to their `kind`:
 * - "category" (or blank): lists parts/kits filed under that row.
 * - "source": not a menu item itself; it is the category that style rows
 *   split (see below).
 * - "style": lists parts filed under `source_category` whose filter field
 *   (parts.style) equals `filter_value`. Parts with a blank style are listed
 *   under every style split of their source category so they stay reachable.
 * - "kit-tier": lists kits whose tier equals `filter_value`.
 *
 * Labels, icons, blurbs and ordering all come from the rows. Whether a
 * sub-item is "ready" depends on the selected year: it is ready when it has
 * parts or kits for that year.
 */

import type {
  Category,
  Kit,
  MenuCategoryRow,
  MenuSub,
  MustangYear,
  Part,
} from "./types";

export type { MenuCategoryRow, MenuSub };

export type MenuSource = {
  menuCategories: MenuCategoryRow[];
  parts: Part[];
  kits: Kit[];
};

function byOrder(a: MenuCategoryRow, b: MenuCategoryRow) {
  return a.displayOrder - b.displayOrder || a.id.localeCompare(b.id);
}

/** Top-level menu groups, in display order. */
export function menuGroups(rows: MenuCategoryRow[]): Category[] {
  return rows
    .filter((r) => r.parentId === null)
    .sort(byOrder)
    .map((r) => ({
      id: r.id,
      label: r.name,
      icon: r.icon ?? undefined,
      blurb: r.blurb ?? undefined,
    }));
}

function hasPartsIn(parts: Part[], area: string): boolean {
  return parts.some((p) => p.area === area);
}

function subForRow(source: MenuSource, row: MenuCategoryRow): MenuSub | null {
  const category = row.parentId ?? "";
  const base = {
    id: row.id,
    category,
    label: row.name,
    blurb: row.blurb ?? undefined,
  };
  switch (row.kind) {
    case "source":
      return null;
    case "style": {
      const area = row.sourceCategory ?? row.id;
      const sourceRow = source.menuCategories.find((r) => r.id === area);
      return {
        ...base,
        sourceName: sourceRow?.name ?? row.name,
        target: { kind: "style", area, style: row.filterValue ?? "" },
      };
    }
    case "kit-tier":
      return {
        ...base,
        sourceName: row.name,
        target: { kind: "kit-tier", tier: row.filterValue ?? "" },
      };
    default:
      return {
        ...base,
        sourceName: row.name,
        target: { kind: "category", area: row.id },
      };
  }
}

/** Sub-items of one top-level group, in display order. */
export function menuSubsFor(source: MenuSource, category: string): MenuSub[] {
  const { menuCategories, parts } = source;
  const out = menuCategories
    .filter((r) => r.parentId === category)
    .sort(byOrder)
    .map((row) => subForRow(source, row))
    .filter((sub): sub is MenuSub => sub !== null);

  // Parts filed directly under a top-level category (not one of its subcategories).
  if (hasPartsIn(parts, category) && !out.some((s) => s.id === category)) {
    const own = menuCategories.find((r) => r.id === category);
    out.unshift({
      id: category,
      category,
      label: own?.name ?? category,
      sourceName: own?.name ?? category,
      target: { kind: "category", area: category },
    });
  }
  return out;
}

export function menuSubById(source: MenuSource, id: string): MenuSub | undefined {
  for (const group of menuGroups(source.menuCategories)) {
    const hit = menuSubsFor(source, group.id).find((s) => s.id === id);
    if (hit) return hit;
  }
  return undefined;
}

/** Parts and kits a sub-item lists for a year. */
export function menuSubItems(
  source: MenuSource,
  sub: MenuSub,
  year: MustangYear,
): { parts: Part[]; kits: Kit[] } {
  const { parts, kits } = source;
  const t = sub.target;
  if (t.kind === "style") {
    return {
      parts: parts.filter(
        (p) =>
          p.area === t.area &&
          p.years.includes(year) &&
          // Parts with no style are listed under every style split.
          (p.style === t.style || !p.style),
      ),
      kits: [],
    };
  }
  if (t.kind === "kit-tier") {
    return { parts: [], kits: kits.filter((k) => k.tier === t.tier && k.years.includes(year)) };
  }
  return {
    parts: parts.filter((p) => p.area === t.area && p.years.includes(year)),
    kits: kits.filter((k) => k.categoryId === t.area && k.years.includes(year)),
  };
}

/** Ready when the sub-item has parts or kits for the selected year. */
export function menuSubReady(source: MenuSource, sub: MenuSub, year: MustangYear): boolean {
  const { parts, kits } = menuSubItems(source, sub, year);
  return parts.length + kits.length > 0;
}

/** First ready sub-item of a group for the year, else its first sub-item. */
export function defaultMenuSub(
  source: MenuSource,
  category: string,
  year: MustangYear,
): MenuSub | undefined {
  const list = menuSubsFor(source, category);
  return list.find((s) => menuSubReady(source, s, year)) ?? list[0];
}
