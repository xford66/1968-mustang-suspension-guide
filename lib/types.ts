/**
 * Catalog types. Every value behind these types comes from Neon tables
 * (parts, kits, categories, years, brands, site_settings, labels);
 * nothing catalog-specific is hardcoded in code.
 */

export type MustangYear = number;
export type CategoryId = string;
export type SubcategoryId = string;
/** Kit tier value from kits.tier / categories.filter_value; free-form. */
export type Tier = string;
/** Part style value from parts.style; free-form, null when blank. */
export type PartStyle = string;

export type Part = {
  slug: string;
  brand: string;
  name: string;
  /** Part number; empty string when the database has none. */
  pn: string;
  /** The part's category_id in Neon. */
  area: string;
  style: PartStyle | null;
  years: MustangYear[];
  /** Sold-as value from parts.sold_as; empty string when blank. */
  soldAs: string;
  overview: string;
  tags: string[];
  install: string;
  priceRange: string;
  details: string;
  photo?: string;
  sourceUrl?: string;
  verifiedAt?: string;
};

export type Kit = {
  slug: string;
  brand: string;
  name: string;
  /** Kit tier; null when the database leaves it blank. */
  tier: Tier | null;
  /** The kit's category_id in Neon. */
  categoryId?: string;
  years: MustangYear[];
  overview: string;
  tags: string[];
  install: string;
  priceRange: string;
  details: string;
  photo?: string;
  sourceUrl?: string;
  verifiedAt?: string;
};

/** A top-level menu group (categories row with no parent). */
export type Category = {
  id: CategoryId;
  label: string;
  icon?: string;
  blurb?: string;
};

/** One row of the Neon categories table. */
export type MenuCategoryRow = {
  id: string;
  name: string;
  parentId: string | null;
  displayOrder: number;
  ready: boolean;
  icon: string | null;
  blurb: string | null;
  /** group | section | category | source | style | kit-tier (free-form). */
  kind: string | null;
  filterField: string | null;
  filterValue: string | null;
  sourceCategory: string | null;
};

export type MenuTarget =
  | { kind: "category"; area: string }
  | { kind: "style"; area: string; style: string }
  | { kind: "kit-tier"; tier: string };

/**
 * One selectable left-menu leaf, derived from a categories row. A leaf sits
 * either directly under a group or under a section inside a group.
 */
export type MenuSub = {
  id: string;
  /** Id of the top-level group this leaf belongs to. */
  category: string;
  /** Section containing this leaf, when it is not directly under the group. */
  section?: { id: string; label: string };
  label: string;
  /** Name of the source category for style splits; otherwise the label. */
  sourceName: string;
  blurb?: string;
  target: MenuTarget;
};

/** A non-selectable section inside a group, holding leaves. */
export type MenuSection = {
  id: string;
  /** Id of the top-level group this section belongs to. */
  category: string;
  label: string;
  blurb?: string;
  leaves: MenuSub[];
};

/** One entry in a group's menu, in display order: a leaf or a section. */
export type MenuEntry =
  | { kind: "leaf"; leaf: MenuSub }
  | { kind: "section"; section: MenuSection };

export type Brand = {
  brand: string;
  homepageUrl: string | null;
};

/** site_settings rows as a key/value map. */
export type SiteSettings = Record<string, string>;

/** One row of the labels table: display text for a field value. */
export type LabelRow = {
  field: string;
  value: string;
  label: string;
};
