import Link from "next/link";
import companies from "../data/companies.json";
import Directory from "../components/Directory";
import SiteHeader from "../components/SiteHeader";
import { REPO_URL } from "../lib/config";
import type { Company } from "../lib/types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatLatestVerified(items: Company[]): string | null {
  let latest: string | null = null;
  for (const c of items) {
    if (c.lastVerified && (!latest || c.lastVerified > latest)) {
      latest = c.lastVerified;
    }
  }
  if (!latest) return null;
  const [y, m, d] = latest.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export default function Home() {
  const data = companies as unknown as Company[];
  const lastChecked = formatLatestVerified(data);

  return (
    <div className="shell">
      <SiteHeader />

      <main>
        <section className="hero">
          <h1>Apply where your application actually lands.</h1>
          <p className="lede">
            Direct careers-page links for MNCs, mid-size companies and startups. No job-board middlemen.
          </p>
        </section>

        <aside className="openings-banner">
          <div><strong>Looking for a specific role?</strong><p>Browse technical openings from selected official employer feeds, refreshed daily.</p></div>
          <Link href="/openings" className="apply">Latest Openings ↗</Link>
        </aside>

        <Directory companies={data} repoUrl={REPO_URL} lastChecked={lastChecked} />
      </main>

      <footer className="footer">
        <p>
          Found a dead link? <a href={`${REPO_URL}/issues/new?template=broken-link.yml`}>Report it</a>.
          Missing a company? <a href={`${REPO_URL}/issues/new?template=add-company.yml`}>Suggest it</a>.
        </p>
        <p className="footer-note">
          Links that block our automatic checker keep their previous verified date.
        </p>
        <p className="footer-note">
          We count page views with privacy-friendly analytics that use no cookies.
        </p>
      </footer>
    </div>
  );
}
