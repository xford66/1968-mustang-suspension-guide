"use client";

import { useCatalog } from "./CatalogProvider";
import { setting } from "@/lib/catalog";
import { menuGroups, menuSubsFor, menuSubReady } from "@/lib/menu";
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
  // Groups and sub-items both come from the Neon categories table.
  const categories = menuGroups(catalog.menuCategories);
  const tagline = setting(catalog, "tagline");
  const shortName = setting(catalog, "short_name");
  const soonLabel = setting(catalog, "soon_label", "Soon");
  const brandMark = shortName
    .split(/\s+/)
    .map((word) => word.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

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
          const kids = menuSubsFor(catalog, cat.id).map((sub) => ({
            ...sub,
            ready: menuSubReady(catalog, sub, year),
          }));
          const anyReady = kids.some((s) => s.ready);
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
                  {kids.map((sub) => {
                    const active = sub.id === subcategory;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        className={active ? "tree-kid active" : "tree-kid"}
                        onClick={() => onSubcategory(sub.id)}
                      >
                        <span className="side-label">{sub.label}</span>
                        {!sub.ready ? <span className="soon">{soonLabel}</span> : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
