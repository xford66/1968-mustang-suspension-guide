"use client";

import { useState } from "react";
import { useCatalog } from "./CatalogProvider";
import type { Selection } from "./HomeClient";
import { CATEGORIES, type CategoryId } from "@/data/categories";
import { subcategoryById, type SubcategoryId } from "@/data/subcategories";
import {
  kitPhoto,
  kitsForYear,
  overviewLines,
  partPhoto,
  partsForYear,
  splitPrice,
  styleLabel,
  TIER_META,
  type Kit,
  type Part,
  type PartStyle,
} from "@/lib/catalog";
import type { MustangYear } from "@/data/years";

type Props = {
  year: MustangYear;
  category: CategoryId;
  subcategory: SubcategoryId;
  selected: Selection;
  onSelect: (next: Selection) => void;
};

type Group = {
  key: string;
  label: string;
  parts: Part[];
  kits: Kit[];
};

const STYLE_ORDER: PartStyle[] = ["factory", "tubular"];

export function PartsWorkspace({ year, category, subcategory, selected, onSelect }: Props) {
  const catalog = useCatalog();
  const meta = subcategoryById(subcategory);
  const ready = !!meta?.ready;
  const categoryLabel =
    (catalog.categories.length > 0 ? catalog.categories : CATEGORIES).find(
      (c) => c.id === category,
    )?.label ?? "Parts";

  const groups = ready ? groupsFor(catalog.parts, catalog.kits, year, subcategory, meta?.label ?? "") : [];
  const total = groups.reduce((n, g) => n + g.parts.length + g.kits.length, 0);

  const crumb = ["Mustang", String(year), categoryLabel];
  if (subcategory === "factory-uca" || subcategory === "tubular-uca") {
    crumb.push("Upper Control Arms");
  }
  if (meta?.label) crumb.push(meta.label);

  return (
    <section className="workspace-main single">
      <div className="grid-wrap">
        <p className="ra-crumb">{crumb.join(" > ")}</p>
        <h3>{meta?.label ?? "Parts"}</h3>
        {!ready ? (
          <p className="empty">This section is not built yet.</p>
        ) : total === 0 ? (
          <p className="empty">Nothing listed for {year} in this group.</p>
        ) : (
          groups.map((group) => (
            <RowGroup key={group.key} group={group} selected={selected} onSelect={onSelect} />
          ))
        )}
      </div>
    </section>
  );
}

function RowGroup({
  group,
  selected,
  onSelect,
}: {
  group: Group;
  selected: Selection;
  onSelect: (next: Selection) => void;
}) {
  const [open, setOpen] = useState(true);
  const count = group.parts.length + group.kits.length;
  return (
    <div className="ra-section">
      <button
        type="button"
        className={open ? "ra-group" : "ra-group collapsed"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="ra-group-title">
          {group.label} <span className="ra-count">({count})</span>
        </span>
        <span className="ra-caret" aria-hidden="true">
          {open ? "\u25be" : "\u25b8"}
        </span>
      </button>
      {open ? (
        <div className="ra-list">
          {group.parts.map((part) => (
            <PartRow
              key={part.slug}
              part={part}
              active={selected?.kind === "part" && selected.slug === part.slug}
              onSelect={() => onSelect({ kind: "part", slug: part.slug })}
            />
          ))}
          {group.kits.map((kit) => (
            <KitRow
              key={kit.slug}
              kit={kit}
              active={selected?.kind === "kit" && selected.slug === kit.slug}
              onSelect={() => onSelect({ kind: "kit", slug: kit.slug })}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Thumb({ src, alt }: { src?: string; alt: string }) {
  return (
    <div className="ra-photo">
      {src ? <img src={src} alt={alt} loading="lazy" /> : <span>No photo<br />yet</span>}
    </div>
  );
}

function PartRow({
  part,
  active,
  onSelect,
}: {
  part: Part;
  active: boolean;
  onSelect: () => void;
}) {
  const price = splitPrice(part.priceRange, part.soldAs);
  return (
    <div className={active ? "ra-row active" : "ra-row"} onClick={onSelect}>
      <Thumb src={partPhoto(part)} alt={`${part.brand} ${part.name}`} />
      <div className="ra-body">
        <div className="ra-title">
          <span className="ra-brand">{part.brand}</span>{" "}
          <span className="ra-pn">{part.pn}</span>{" "}
          <button
            type="button"
            className="ra-info"
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
          >
            Info
          </button>
        </div>
        <div className="ra-name">{part.name}</div>
        {overviewLines(part.overview).map((line, i) => (
          <div key={i} className="ra-line">
            {line}
          </div>
        ))}
      </div>
      <div className="ra-side">
        <div className="ra-price">{price.amount}</div>
        {price.unit ? <div className="ra-sold">{price.unit}</div> : null}
        <div className="ra-usage">{part.install}</div>
        <button
          type="button"
          className="ra-detail"
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
        >
          Detail
        </button>
      </div>
    </div>
  );
}

function KitRow({
  kit,
  active,
  onSelect,
}: {
  kit: Kit;
  active: boolean;
  onSelect: () => void;
}) {
  const price = splitPrice(kit.priceRange);
  return (
    <div className={active ? "ra-row active" : "ra-row"} onClick={onSelect}>
      <Thumb src={kitPhoto(kit)} alt={`${kit.brand} ${kit.name}`} />
      <div className="ra-body">
        <div className="ra-title">
          <span className="ra-brand">{kit.brand}</span>{" "}
          <span className="ra-pn">{kit.name}</span>{" "}
          <button
            type="button"
            className="ra-info"
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
          >
            Info
          </button>
        </div>
        <div className="ra-name">{TIER_META[kit.tier].title} kit</div>
        {overviewLines(kit.overview).map((line, i) => (
          <div key={i} className="ra-line">
            {line}
          </div>
        ))}
      </div>
      <div className="ra-side">
        <div className="ra-price">{price.amount}</div>
        {price.unit ? <div className="ra-sold">{price.unit}</div> : <div className="ra-sold">typical price</div>}
        <div className="ra-usage">{kit.install}</div>
        <button
          type="button"
          className="ra-detail"
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
        >
          Detail
        </button>
      </div>
    </div>
  );
}

function groupsFor(
  parts: Part[],
  kits: Kit[],
  year: MustangYear,
  id: SubcategoryId,
  label: string,
): Group[] {
  if (id === "factory-uca" || id === "tubular-uca") {
    const style: PartStyle = id === "factory-uca" ? "factory" : "tubular";
    const list = partsForYear(parts, year, "upper-control-arms", style);
    return STYLE_ORDER.filter((s) => s === style).map((s) => ({
      key: s,
      label: styleLabel(s),
      parts: list.filter((p) => p.style === s),
      kits: [],
    }));
  }

  const yearKits = kitsForYear(kits, year);
  let list: Kit[] = [];
  if (id === "kits-bolton") list = yearKits.filter((k) => k.tier === "bolt-on");
  if (id === "kits-mii") list = yearKits.filter((k) => k.tier === "mustang-ii");
  if (id === "kits-full") list = yearKits.filter((k) => k.tier === "full-chassis");
  if (list.length === 0 && id !== "kits-bolton" && id !== "kits-mii" && id !== "kits-full") {
    return [];
  }
  return [{ key: id, label, parts: [], kits: list }];
}
