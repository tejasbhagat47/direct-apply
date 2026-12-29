import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "../../components/SiteHeader";
import Openings from "../../components/Openings";
import snapshot from "../../data/openings.json";
import discovered from "../../data/discovered-openings.json";
import sources from "../../data/job-sources.json";
import type { Opening, OpeningSnapshot } from "../../lib/openings";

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
        <p className="lede">Discover entry-level technical jobs, internships, apprenticeships and graduate programmes posted in the last 10 days. Early-career roles appear first, followed by experienced roles. Apply on the company's own recruitment page.</p>
      </section>
      <Openings snapshot={snapshot as OpeningSnapshot} discovered={discovered as {generatedAt:string; jobs:Opening[]}} />
      <section className="opening-sources" aria-label="Feed coverage">
        <h2>What we cover</h2>
        <p>Starting with {sources.length} official employer boards: {sources.map(s => s.name).join(", ")}. In addition to the employer feeds, verified direct career-page discoveries are published by a daily search. Each listing must be rechecked, and duplicates and old postings are hidden. This is not exhaustive; the <Link href="/">company directory</Link> includes many more employers.</p>
      </section>
    </main>
    <footer className="footer"><p>DirectApply links to employer postings. Applications are handled by the employer, not this website.</p></footer>
  </div>;
}
