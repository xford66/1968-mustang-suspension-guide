"use client";

import { useCatalog } from "./CatalogProvider";
import type { MustangYear } from "@/lib/types";

type Props = {
  selected: MustangYear;
  onSelect: (year: MustangYear) => void;
};

export function YearSelector({ selected, onSelect }: Props) {
  const { years: list } = useCatalog();
  const note = list.find((y) => y.year === selected)?.note ?? "";

  return (
    <div className="year-bar">
      <p className="year-note">{note}</p>
      <div className="year-row">
        {list.map(({ year, photo }) => {
          const active = year === selected;
          return (
            <button
              key={year}
              type="button"
              className={active ? "year-card active" : "year-card"}
              onClick={() => onSelect(year)}
              aria-pressed={active}
            >
              <span className="year-label">{year}</span>
              {photo ? (
                <img src={photo} alt={`${year} Mustang`} className="year-photo" />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
