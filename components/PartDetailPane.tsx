"use client";

import { useCatalog } from "./CatalogProvider";
import { kitPhoto, makerUrl, partPhoto, soldAsLabel, styleLabel } from "@/lib/catalog";
import type { Kit, Part } from "@/lib/types";

type Props = {
  part?: Part;
  kit?: Kit;
  onClose?: () => void;
};

export function PartDetailPane({ part, kit, onClose }: Props) {
  const catalog = useCatalog();
  if (!part && !kit) {
    return (
      <aside className="detail-pane">
        <p className="sidebar-label">Detail</p>
        <p className="empty">Select a row to see the part.</p>
      </aside>
    );
  }

  const close = onClose ? (
    <button type="button" className="detail-close" onClick={onClose} aria-label="Close detail">
      ×
    </button>
  ) : null;

  if (kit) {
    const url = makerUrl(catalog, kit);
    const photo = kitPhoto(kit);
    return (
      <aside className="detail-pane">
        <div className="detail-head">
          <p className="sidebar-label">Detail</p>
          {close}
        </div>
        <div className="detail-photo">
          {photo ? (
            <img src={photo} alt={`${kit.brand} ${kit.name}`} className="kit-photo-img" />
          ) : (
            <span className="no-photo">No photo yet</span>
          )}
        </div>
        <p className="kit-brand">{kit.brand}</p>
        <h2>{kit.name}</h2>
        <p className="lede">{kit.overview}</p>
        <dl className="detail-dl">
          <div>
            <dt>Fits</dt>
            <dd>{kit.years.join(", ")}</dd>
          </div>
          <div>
            <dt>Install</dt>
            <dd>{kit.install}</dd>
          </div>
          <div>
            <dt>Typical price</dt>
            <dd>{kit.priceRange}</dd>
          </div>
        </dl>
        <p className="detail-copy">{kit.details}</p>
        {kit.tags.length > 0 ? (
          <ul className="tags">
            {kit.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        ) : null}
        <div className="detail-actions">
          <a href={`/kits/${kit.slug}`}>Full page</a>
          {url ? (
            <a href={url} target="_blank" rel="noreferrer">
              Maker site
            </a>
          ) : null}
        </div>
      </aside>
    );
  }

  if (!part) return null;

  const url = makerUrl(catalog, part);
  const photo = partPhoto(part);
  return (
    <aside className="detail-pane">
      <div className="detail-head">
        <p className="sidebar-label">Detail</p>
        {close}
      </div>
      <div className="detail-photo">
        {photo ? (
          <img src={photo} alt={`${part.brand} ${part.name}`} className="kit-photo-img" />
        ) : (
          <span className="no-photo">No photo yet</span>
        )}
      </div>
      <p className="kit-brand">{part.brand}</p>
      <h2>{part.name}</h2>
      <p className="lede">
        {[styleLabel(catalog.labels, part.style), part.pn].filter(Boolean).join(" · ")}
      </p>
      <dl className="detail-dl">
        <div>
          <dt>Part number</dt>
          <dd>{part.pn}</dd>
        </div>
        <div>
          <dt>Sold</dt>
          <dd>{soldAsLabel(catalog.labels, part.soldAs) || "—"}</dd>
        </div>
        <div>
          <dt>Fits</dt>
          <dd>{part.years.join(", ")}</dd>
        </div>
        <div>
          <dt>Usage</dt>
          <dd>{part.install}</dd>
        </div>
        <div>
          <dt>Typical price</dt>
          <dd>{part.priceRange}</dd>
        </div>
      </dl>
      <p className="detail-copy">{part.details}</p>
      <ul className="tags">
        {part.tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      <div className="detail-actions">
        <a href={`/parts/${part.slug}`}>Full page</a>
        {url ? (
          <a href={url} target="_blank" rel="noreferrer">
            Maker site
          </a>
        ) : null}
      </div>
    </aside>
  );
}
