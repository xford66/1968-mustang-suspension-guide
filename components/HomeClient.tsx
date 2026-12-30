"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CategorySidebar } from "./CategorySidebar";
import { PartDetailPane } from "./PartDetailPane";
import { PartsWorkspace } from "./PartsWorkspace";
import { YearSelector } from "./YearSelector";
import { useCatalog } from "./CatalogProvider";
import { findKit, findPart, setting } from "@/lib/catalog";
import { defaultMenuSub, menuGroups, menuSubsFor } from "@/lib/menu";
import type { CategoryId, MustangYear, SubcategoryId } from "@/lib/types";

export type Selection =
  | { kind: "part"; slug: string }
  | { kind: "kit"; slug: string }
  | null;

export function HomeClient() {
  const catalog = useCatalog();
  // Opening view from site_settings, validated against the loaded catalog.
  const [year, setYear] = useState<MustangYear>(() => {
    const fromSettings = Number(setting(catalog, "default_year"));
    return catalog.years.some((y) => y.year === fromSettings)
      ? fromSettings
      : (catalog.years[0]?.year ?? fromSettings);
  });
  const [category, setCategory] = useState<CategoryId>(() => {
    const fromSettings = setting(catalog, "default_category");
    const groups = menuGroups(catalog.menuCategories);
    return groups.some((g) => g.id === fromSettings)
      ? fromSettings
      : (groups[0]?.id ?? fromSettings);
  });
  const [subcategory, setSubcategory] = useState<SubcategoryId>(() => {
    const fromSettings = setting(catalog, "default_subcategory");
    const subs = menuSubsFor(catalog, category);
    return subs.some((s) => s.id === fromSettings)
      ? fromSettings
      : (defaultMenuSub(catalog, category, year)?.id ?? subs[0]?.id ?? "");
  });
  const [selected, setSelected] = useState<Selection>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const detailRef = useRef<HTMLDivElement>(null);

  const part = useMemo(
    () => (selected?.kind === "part" ? findPart(catalog.parts, selected.slug) : undefined),
    [catalog.parts, selected],
  );
  const kit = useMemo(
    () => (selected?.kind === "kit" ? findKit(catalog.kits, selected.slug) : undefined),
    [catalog.kits, selected],
  );

  function pickCategory(id: CategoryId) {
    setCategory(id);
    const next = defaultMenuSub(catalog, id, year);
    setSubcategory(next ? next.id : "");
    setSelected(null);
  }

  function pickSub(id: SubcategoryId) {
    setSubcategory(id);
    setSelected(null);
    setMenuOpen(false);
  }

  // On narrow screens the detail pane sits below the list; bring it into view.
  function select(next: Selection) {
    setSelected(next);
    if (next && typeof window !== "undefined" && window.innerWidth <= 980) {
      requestAnimationFrame(() =>
        detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    }
  }

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div className={menuOpen ? "app-shell menu-open" : "app-shell"}>
      {menuOpen ? (
        <button
          type="button"
          className="menu-backdrop"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}
      <CategorySidebar
        year={year}
        category={category}
        subcategory={subcategory}
        onCategory={pickCategory}
        onSubcategory={pickSub}
        open={menuOpen}
      />
      <div className="main-col">
        <header className="top-bar">
          <div className="mobile-head">
            <button
              type="button"
              className="menu-btn"
              aria-label="Open categories"
              onClick={() => setMenuOpen(true)}
            >
              Menu
            </button>
            <p className="mobile-title">{setting(catalog, "short_name")}</p>
          </div>
          <YearSelector selected={year} onSelect={setYear} />
        </header>
        <div className="workspace">
          <PartsWorkspace
            year={year}
            category={category}
            subcategory={subcategory}
            selected={selected}
            onSelect={select}
          />
          <div ref={detailRef} className="detail-slot">
            <PartDetailPane part={part} kit={kit} onClose={() => setSelected(null)} />
          </div>
        </div>
      </div>
    </div>
  );
}
