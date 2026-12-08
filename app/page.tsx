import companies from "../data/companies.json";
import Directory from "../components/Directory";
import SiteHeader from "../components/SiteHeader";
import { REPO_URL } from "../lib/config";
import type { Company } from "../lib/types";

export default function Home() {
  const data = companies as unknown as Company[];

  return (
    <div className="shell">
      <SiteHeader />

      <main>
        <section className="hero">
          <h1>Apply where your application actually lands.</h1>
          <p className="lede">
            Direct careers-page links for MNCs, mid-size companies and startups. No job board, no
            reposted listings, nothing else.
          </p>
        </section>

        <Directory companies={data} repoUrl={REPO_URL} />
      </main>

      <footer className="footer">
        <p>
          Found a dead link? <a href={`${REPO_URL}/issues/new?template=broken-link.yml`}>Report it</a>.
          Missing a company? <a href={`${REPO_URL}/issues/new?template=add-company.yml`}>Suggest it</a>.
        </p>
      </footer>
    </div>
  );
}
