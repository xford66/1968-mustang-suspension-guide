import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllParts, getPartBySlug, partPhoto, styleLabel, vendorPage } from "@/lib/data";

type Props = {
  params: Promise<{ slug: string }>;
};

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getAllParts()).map((part) => ({ slug: part.slug }));
}

export default async function PartPage({ params }: Props) {
  const { slug } = await params;
  const part = await getPartBySlug(slug);
  if (!part) notFound();
  const photo = partPhoto(part);
  const maker = vendorPage(part.brand);

  return (
    <main className="page narrow">
      <Link href="/" className="back">
        ← All parts
      </Link>
      <p className="eyebrow">{part.brand}</p>
      <h1>{part.name}</h1>
      <p className="lede">
        {[styleLabel(part.style), part.pn].filter(Boolean).join(" · ")}
      </p>
      <div className="detail-photo page-photo">
        {photo ? (
          <img src={photo} alt={`${part.brand} ${part.name}`} className="kit-photo-img" />
        ) : (
          <span className="no-photo">No photo yet</span>
        )}
      </div>
      <ul className="tags">
        {part.style ? <li>{styleLabel(part.style)}</li> : null}
        {part.soldAs ? (
          <li>
            {part.soldAs === "each"
              ? "Sold each"
              : part.soldAs === "pair"
                ? "Sold as a pair"
                : `Sold as a ${part.soldAs}`}
          </li>
        ) : null}
        {part.tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      <section className="detail">
        <p>{part.overview}</p>
        <p>{part.details}</p>
        <dl>
          <div>
            <dt>Fits</dt>
            <dd>{part.years.join(", ")}</dd>
          </div>
          <div>
            <dt>Part number</dt>
            <dd>{part.pn}</dd>
          </div>
          <div>
            <dt>Install</dt>
            <dd>{part.install}</dd>
          </div>
          <div>
            <dt>Typical price</dt>
            <dd>{part.priceRange}</dd>
          </div>
        </dl>
        {maker ? (
          <p>
            <a className="back" href={maker} target="_blank" rel="noreferrer">
              Maker site
            </a>
          </p>
        ) : null}
      </section>
    </main>
  );
}
