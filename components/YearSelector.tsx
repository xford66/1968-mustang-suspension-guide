"use client";

import { useCatalog } from "./CatalogProvider";
import { YEARS, YEAR_NOTES, yearPhoto, type MustangYear } from "@/data/years";

type Props = {
  selected: MustangYear;
  onSelect: (year: MustangYear) => void;
};

export function YearSelector({ selected, onSelect }: Props) {
  const { years } = useCatalog();
  // Years, notes and photos come from Neon; fall back to the built-in list.
  const list =
    years.length > 0
      ? years
      : YEARS.map((year) => ({ year, note: YEAR_NOTES[year], photo: yearPhoto(year) }));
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
              <img
                src={photo || yearPhoto(year)}
                alt={`${year} Mustang`}
                className="year-photo"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
