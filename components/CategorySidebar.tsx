"use client";

import { useEffect, useState } from "react";
import { useCatalog } from "./CatalogProvider";
import { setting } from "@/lib/catalog";
import { menuEntriesFor, menuGroupCount, menuSubById, menuGroups } from "@/lib/menu";
import type { MenuSub } from "@/lib/menu";
import type { CategoryId, MustangYear, SubcategoryId } from "@/lib/types";

/** Icon text from the categories table; first letters of the label as fallback. */
function iconFor(icon: string | undefined, label: string): string {
  return icon || label.replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase();
}

type Props = {
  year: MustangYear;
  category: CategoryId;
  subcategory: SubcategoryId;
  onCategory: (id: CategoryId) => void;
  onSubcategory: (id: SubcategoryId) => void;
  open?: boolean;
};

export function CategorySidebar({
  year,
  category,
  subcategory,
  onCategory,
  onSubcategory,
  open = false,
}: Props) {
  const catalog = useCatalog();
  // Groups, sections and leaves all come from the Neon categories table.
  // Leaves with nothing for the selected year are hidden, as are sections
  // left with no stocked leaves.
  const categories = menuGroups(catalog.menuCategories);
  const tagline = setting(catalog, "tagline");
  const shortName = setting(catalog, "short_name");
  const brandMark = shortName
    .split(/\s+/)
    .map((word) => word.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // Sections the user has expanded; the section holding the selected leaf
  // is always kept expanded so the selection stays visible.
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const selectedSectionId = menuSubById(catalog, subcategory)?.section?.id;
  useEffect(() => {
    if (!selectedSectionId) return;
    setExpanded((prev) =>
      prev.has(selectedSectionId) ? prev : new Set(prev).add(selectedSectionId),
    );
  }, [selectedSectionId]);

  function toggleSection(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function leafButton(leaf: MenuSub, nested: boolean) {
    const active = leaf.id === subcategory;
    return (
      <button
        key={leaf.id}
        type="button"
        className={
          (active ? "tree-kid active" : "tree-kid") + (nested ? " tree-leaf" : "")
        }
        onClick={() => onSubcategory(leaf.id)}
      >
        <span className="side-label">{leaf.label}</span>
      </button>
    );
  }

  return (
    <aside className={open ? "sidebar open" : "sidebar"}>
      <div className="brand-lockup">
        <p className="brand-mark">{brandMark}</p>
        <div className="brand-text">
          <p className="eyebrow">{tagline}</p>
          <h1>{shortName}</h1>
        </div>
      </div>
      <p className="sidebar-label">Categories</p>
      <nav className="sidebar-nav">
        {categories.map((cat) => {
          const isOpen = cat.id === category;
          const entries = isOpen ? menuEntriesFor(catalog, cat.id, year) : [];
          const anyReady = menuGroupCount(catalog, cat.id, year) > 0;
          return (
            <div key={cat.id} className="cat-block">
              <button
                type="button"
                className={isOpen ? "side-item active" : "side-item"}
                onClick={() => onCategory(cat.id)}
                title={cat.label}
              >
                <span className={anyReady ? "cat-icon ready" : "cat-icon"}>
                  {iconFor(cat.icon, cat.label)}
                </span>
                <span className="side-label">{cat.label}</span>
                <span className="caret">{isOpen ? "\u25be" : "\u25b8"}</span>
              </button>
              {isOpen ? (
                <div className="tree-kids">
                  {entries.map((entry) =>
                    entry.kind === "leaf" ? (
                      leafButton(entry.leaf, false)
                    ) : (
                      <div key={entry.section.id} className="tree-section-block">
                        <button
                          type="button"
                          className="tree-kid tree-section"
                          aria-expanded={expanded.has(entry.section.id)}
                          onClick={() => toggleSection(entry.section.id)}
                        >
                          <span className="side-label">{entry.section.label}</span>
                          <span className="caret">
                            {expanded.has(entry.section.id) ? "\u25be" : "\u25b8"}
                          </span>
                        </button>
                        {expanded.has(entry.section.id) ? (
                          <div className="tree-leaves">
                            {entry.section.leaves.map((leaf) => leafButton(leaf, true))}
                          </div>
                        ) : null}
                      </div>
                    ),
                  )}
                </div>
              ) : null}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
