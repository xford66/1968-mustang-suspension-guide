import Link from "next/link";
import { notFound } from "next/navigation";
import { makerUrl, tierLabel } from "@/lib/catalog";
import { getCatalogMeta, getKitBySlug, getKitSlugs, kitPhoto } from "@/lib/data";

type Props = {
  params: Promise<{ slug: string }>;
};

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getKitSlugs()).map((slug) => ({ slug }));
}

export default async function KitPage({ params }: Props) {
  const { slug } = await params;
  const [kit, catalog] = await Promise.all([getKitBySlug(slug), getCatalogMeta()]);
  if (!kit) notFound();
  const photo = kitPhoto(kit);
  const maker = makerUrl(catalog, kit);

  return (
    <main className="page narrow">
      <Link href="/" className="back">
        ← All kits
      </Link>
      <p className="eyebrow">{kit.brand}</p>
      <h1>{kit.name}</h1>
      <p className="lede">{kit.tier ? tierLabel(catalog, kit.tier) : "Kit"}</p>
      <div className="detail-photo page-photo">
        {photo ? (
          <img src={photo} alt={`${kit.brand} ${kit.name}`} className="kit-photo-img" />
        ) : (
          <span className="no-photo">No photo yet</span>
        )}
      </div>
      <ul className="tags">
        {kit.tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      <section className="detail">
        <p>{kit.overview}</p>
        <p>{kit.details}</p>
        <dl>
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
