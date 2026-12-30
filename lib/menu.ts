/**
 * Left-menu structure, built entirely from the Neon `categories` table.
 *
 * Three levels, all optional below the first:
 * - Rows with no parent are the menu groups.
 * - Rows with kind "section" sit under a group and hold leaves; a section
 *   is a container, never a selectable item itself.
 * - Leaves sit under a group or under a section, according to their kind:
 *   - "category" (or blank): lists parts/kits filed under that row.
 *   - "source": not a menu item itself; it is the category that style rows
 *     split (see below).
 *   - "style": lists parts filed under `source_category` whose filter field
 *     (parts.style) equals `filter_value`. Parts with a blank style are
 *     listed under every style split of their source category so they stay
 *     reachable.
 *   - "kit-tier": lists kits whose tier equals `filter_value`.
 *
 * Labels, icons, blurbs and ordering all come from the rows. A leaf is
 * "ready" for a year when it has parts or kits for that year; menus built
 * for a year hide leaves that are not ready, and hide sections left with
 * no ready leaves. With two-level data (no section rows) this reduces to
 * the original group > leaf menu.
 */

import type {
  Category,
  Kit,
  MenuCategoryRow,
  MenuEntry,
  MenuSection,
  MenuSub,
  MustangYear,
  Part,
} from "./types";

export type { MenuCategoryRow, MenuEntry, MenuSection, MenuSub };

export type MenuSource = {
  menuCategories: MenuCategoryRow[];
  parts: Part[];
  kits: Kit[];
};

function byOrder(a: MenuCategoryRow, b: MenuCategoryRow) {
  return a.displayOrder - b.displayOrder || a.id.localeCompare(b.id);
}

function childrenOf(rows: MenuCategoryRow[], parentId: string): MenuCategoryRow[] {
  return rows.filter((r) => r.parentId === parentId).sort(byOrder);
}

function rowById(rows: MenuCategoryRow[], id: string): MenuCategoryRow | undefined {
  return rows.find((r) => r.id === id);
}

/** Id of the top-level group a row belongs to (itself when it is a group). */
function groupIdOf(rows: MenuCategoryRow[], row: MenuCategoryRow): string {
  let cur = row;
  const seen = new Set<string>();
  while (cur.parentId !== null && !seen.has(cur.id)) {
    seen.add(cur.id);
    const parent = rowById(rows, cur.parentId);
    if (!parent) break;
    cur = parent;
  }
  return cur.id;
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

/** Leaf for one categories row, or null for source/section/group rows. */
function leafForRow(source: MenuSource, row: MenuCategoryRow): MenuSub | null {
  if (row.kind === "source" || row.kind === "section" || row.parentId === null) {
    return null;
  }
  const rows = source.menuCategories;
  const parent = rowById(rows, row.parentId);
  const base = {
    id: row.id,
    category: groupIdOf(rows, row),
    section:
      parent && parent.kind === "section"
        ? { id: parent.id, label: parent.name }
        : undefined,
    label: row.name,
    blurb: row.blurb ?? undefined,
  };
  switch (row.kind) {
    case "style": {
      const area = row.sourceCategory ?? row.id;
      const sourceRow = rowById(rows, area);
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

/**
 * Entries of one group in display order: direct leaves and sections
 * interleaved by display_order. When `year` is given, leaves with no
 * parts/kits that year are hidden, as are sections left empty.
 */
export function menuEntriesFor(
  source: MenuSource,
  category: string,
  year?: MustangYear,
): MenuEntry[] {
  const rows = source.menuCategories;
  const entries: MenuEntry[] = [];
  for (const row of childrenOf(rows, category)) {
    if (row.kind === "section") {
      const leaves = childrenOf(rows, row.id)
        .map((child) => leafForRow(source, child))
        .filter((leaf): leaf is MenuSub => leaf !== null)
        .filter((leaf) => year === undefined || menuSubReady(source, leaf, year));
      if (year !== undefined && leaves.length === 0) continue;
      const section: MenuSection = {
        id: row.id,
        category,
        label: row.name,
        blurb: row.blurb ?? undefined,
        leaves,
      };
      entries.push({ kind: "section", section });
    } else {
      const leaf = leafForRow(source, row);
      if (!leaf) continue;
      if (year !== undefined && !menuSubReady(source, leaf, year)) continue;
      entries.push({ kind: "leaf", leaf });
    }
  }

  // Parts filed directly under a top-level group (not one of its leaves).
  if (
    hasPartsIn(source.parts, category) &&
    !entries.some((e) => e.kind === "leaf" && e.leaf.id === category)
  ) {
    const own = rowById(rows, category);
    const leaf: MenuSub = {
      id: category,
      category,
      label: own?.name ?? category,
      sourceName: own?.name ?? category,
      target: { kind: "category", area: category },
    };
    if (year === undefined || menuSubReady(source, leaf, year)) {
      entries.unshift({ kind: "leaf", leaf });
    }
  }
  return entries;
}

/** Every leaf of a group in display order, sections flattened. */
export function menuSubsFor(source: MenuSource, category: string): MenuSub[] {
  return menuEntriesFor(source, category).flatMap((entry) =>
    entry.kind === "leaf" ? [entry.leaf] : entry.section.leaves,
  );
}

export function menuSubById(source: MenuSource, id: string): MenuSub | undefined {
  for (const group of menuGroups(source.menuCategories)) {
    const hit = menuSubsFor(source, group.id).find((s) => s.id === id);
    if (hit) return hit;
  }
  return undefined;
}

/** Parts and kits a leaf lists for a year. */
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

/** Ready when the leaf has parts or kits for the selected year. */
export function menuSubReady(source: MenuSource, sub: MenuSub, year: MustangYear): boolean {
  return menuSubCount(source, sub, year) > 0;
}

/** Number of parts + kits a leaf lists for a year. */
export function menuSubCount(source: MenuSource, sub: MenuSub, year: MustangYear): number {
  const { parts, kits } = menuSubItems(source, sub, year);
  return parts.length + kits.length;
}

/**
 * Rollup count over leaves for a year, counting each part/kit once even
 * when style splits list it under more than one leaf.
 */
function rollupCount(source: MenuSource, leaves: MenuSub[], year: MustangYear): number {
  const slugs = new Set<string>();
  for (const leaf of leaves) {
    const { parts, kits } = menuSubItems(source, leaf, year);
    for (const p of parts) slugs.add(`part:${p.slug}`);
    for (const k of kits) slugs.add(`kit:${k.slug}`);
  }
  return slugs.size;
}

/** Rollup count for a section (its leaves) for a year. */
export function menuSectionCount(
  source: MenuSource,
  section: MenuSection,
  year: MustangYear,
): number {
  return rollupCount(source, section.leaves, year);
}

/** Rollup count for a whole group for a year. */
export function menuGroupCount(
  source: MenuSource,
  category: string,
  year: MustangYear,
): number {
  return rollupCount(source, menuSubsFor(source, category), year);
}

/** First ready leaf of a group for the year, in display order. */
export function defaultMenuSub(
  source: MenuSource,
  category: string,
  year: MustangYear,
): MenuSub | undefined {
  return menuSubsFor(source, category).find((s) => menuSubReady(source, s, year));
}
