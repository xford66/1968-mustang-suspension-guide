"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="page narrow">
      <section className="panel status-panel" role="alert" aria-labelledby="err-title">
        <p className="eyebrow">Something went wrong</p>
        <h1 id="err-title">This page didn&apos;t load</h1>
        <p>The catalog may be briefly unavailable. Please try again.</p>
        <p className="status-actions">
          <button type="button" className="status-btn" onClick={reset}>
            Try again
          </button>
          <Link href="/" className="back">
            Back to the catalog
          </Link>
        </p>
        {error.digest ? <p className="status-note">Reference: {error.digest}</p> : null}
      </section>
    </main>
  );
}
