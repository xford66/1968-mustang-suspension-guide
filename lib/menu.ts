/**
 * Left-menu structure, built from the Neon \`categories\` table.
 *
 * Top-level rows (parent_id NULL) are the menu groups; rows with a parent are
 * the sub-items under that group, both ordered by display_order.
 *
 * Two kinds of menu entries have no category row of their own:
 * - "Factory Upper Control Arms" / "Tubular Upper Control Arms": the
 *   upper-control-arms row split by parts.style. They sit where that row sits.
 * - The kit groups (Bolt-on, Mustang II / IFS, Full Chassis): kits are split by
 *   kits.tier. They sit where the mustang-ii row sits. That row is shown as its
 *   own sub-item only when parts are filed directly under it.
 *
 * Whether a sub-item is "ready" (shows its list instead of "Soon") depends on
 * the selected year: it is ready when it has parts or kits for that year.
 */

import type { Kit } from "../data/kits";
import type { Part } from "../data/parts";
import type { MustangYear } from "../data/years";
import type { Category } from "../data/categories";
import type { MenuCategoryRow, MenuSub } from "../data/subcategories";

export type { MenuCategoryRow, MenuSub };

const STYLE_SPLIT_AREA = "upper-control-arms";
const STYLE_SPLIT = [
  { id: "factory-uca", style: "factory", prefix: "Factory" },
  { id: "tubular-uca", style: "tubular", prefix: "Tubular" },
] as const;
const KIT_GROUPS = [
  { id: "kits-bolton", tier: "bolt-on", label: "Bolt-on / Factory-style Kits" },
  { id: "kits-mii", tier: "mustang-ii", label: "Mustang II / IFS Kits" },
  { id: "kits-full", tier: "full-chassis", label: "Full Chassis / Pro-touring Kits" },
] as const;
const KIT_ANCHOR = "mustang-ii";
const KIT_PARENT = "suspension";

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
    .map((r) => ({ id: r.id, label: r.name }));
}

function hasPartsIn(parts: Part[], area: string): boolean {
  return parts.some((p) => p.area === area);
}

/** Sub-items of one top-level group, in display order. */
export function menuSubsFor(source: MenuSource, category: string): MenuSub[] {
  const { menuCategories, parts } = source;
  const children = menuCategories
    .filter((r) => r.parentId === category)
    .sort(byOrder);
  const out: MenuSub[] = [];
  const kitGroups = (): MenuSub[] =>
    KIT_GROUPS.map((g) => ({
      id: g.id,
      category,
      label: g.label,
      sourceName: g.label,
      target: { kind: "kit-tier", tier: g.tier },
    }));

  const anchorPresent = children.some((r) => r.id === KIT_ANCHOR);
  for (const row of children) {
    if (row.id === STYLE_SPLIT_AREA) {
      for (const s of STYLE_SPLIT) {
        out.push({
          id: s.id,
          category,
          label: s.prefix + " " + row.name,
          sourceName: row.name,
          target: { kind: "style", area: row.id, style: s.style },
        });
      }
      continue;
    }
    if (category === KIT_PARENT && row.id === KIT_ANCHOR) {
      // Parts filed directly under mustang-ii keep their own sub-item.
      if (hasPartsIn(parts, row.id)) {
        out.push({
          id: row.id,
          category,
          label: row.name,
          sourceName: row.name,
          target: { kind: "category", area: row.id },
        });
      }
      out.push(...kitGroups());
      continue;
    }
    out.push({
      id: row.id,
      category,
      label: row.name,
      sourceName: row.name,
      target: { kind: "category", area: row.id },
    });
  }
  // Kit groups have no row: if the anchor row is missing, put them last.
  if (category === KIT_PARENT && !anchorPresent) out.push(...kitGroups());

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
          // Parts with no style are listed under both arm styles so they stay reachable.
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
