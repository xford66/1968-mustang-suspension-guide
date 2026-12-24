import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="page narrow">
      <Link href="/" className="back">
        ← Back to the catalog
      </Link>
      <section className="panel status-panel" aria-labelledby="nf-title">
        <p className="eyebrow">404</p>
        <h1 id="nf-title">We couldn&apos;t find that page</h1>
        <p>The kit or part may have been renamed or removed from the catalog.</p>
        <p>
          <Link href="/" className="back">
            Browse the catalog
          </Link>
        </p>
      </section>
    </main>
  );
}
