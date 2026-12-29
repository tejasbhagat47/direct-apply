import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "../../components/SiteHeader";
import Openings from "../../components/Openings";
import snapshot from "../../data/openings.json";
import sources from "../../data/job-sources.json";
import type { OpeningSnapshot } from "../../lib/openings";

export const metadata: Metadata = {
  title: "Latest Openings | DirectApply",
  description: "Discover technical jobs in India and worldwide remote from official employer feeds. Filter internships, apprenticeships, graduate jobs and more.",
};

export default function LatestOpenings() {
  return <div className="shell">
    <SiteHeader active="openings" />
    <main>
      <section className="hero">
        <p className="eyebrow">DIRECT FROM EMPLOYERS · INDIA & GLOBAL REMOTE</p>
        <h1>Latest openings.</h1>
        <p className="lede">Discover entry-level technical jobs, internships, apprenticeships and graduate programmes posted in the last 10 days. Experienced roles are available under All levels. Apply on the company's own recruitment page.</p>
      </section>
      <Openings snapshot={snapshot as OpeningSnapshot} />
      <section className="opening-sources" aria-label="Feed coverage">
        <h2>What we cover</h2>
        <p>Starting with {sources.length} official employer boards: {sources.map(s => s.name).join(", ")}. We refresh daily, remove duplicates and roles older than ten days or no longer in a successful feed and hide feeds that cannot be checked. This is not exhaustive; the <Link href="/">company directory</Link> includes many more employers.</p>
      </section>
    </main>
    <footer className="footer"><p>DirectApply links to employer postings. Applications are handled by the employer, not this website.</p></footer>
  </div>;
}
