"use client";

import { useEffect, useMemo, useState } from "react";
import type { OpeningSnapshot } from "../lib/openings";
import { TYPE_LABELS } from "../lib/types";

const DAY = 86400000;
const LEVELS = ["Apprenticeship", "Internship", "Graduate / Entry-level", "Associate", "Other"];
const PAGE_SIZE = 15;
const formatDate = (date: string) => new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
}).format(new Date(date));

export default function Openings({ snapshot }: { snapshot: OpeningSnapshot }) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("early");
  const [group, setGroup] = useState("");
  const [freshness, setFreshness] = useState("");
  const [page, setPage] = useState(1);
  // Same initial value for server rendering and hydration; check staleness
  // against the visitor's clock afterwards even if the last deployment failed.
  const [now, setNow] = useState(snapshot.generatedAt ? Date.parse(snapshot.generatedAt) : 0);
  useEffect(() => { setNow(Date.now()); }, []);
  const activeSources = useMemo(() => new Set(snapshot.sources.filter(
    s => s.status === "ok" && now - Date.parse(s.lastChecked) <= 3 * DAY
  ).map(s => s.id)), [snapshot.sources, now]);

  const current = useMemo(() => snapshot.jobs.filter(j => activeSources.has(j.sourceId)), [snapshot.jobs, activeSources]);
  const filtered = current.filter(j => {
    if (level === "early" && !["Apprenticeship", "Internship", "Graduate / Entry-level", "Associate"].includes(j.level)) return false;
    if (level && level !== "early" && j.level !== level) return false;
    if (group && j.group !== group) return false;
    if (freshness === "unknown" && j.publishedAt) return false;
    if (freshness === "1" || freshness === "3") {
      if (!j.publishedAt || now - Date.parse(j.publishedAt) > Number(freshness) * DAY) return false;
    }
    return [j.title, j.company, j.location, j.employment].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return <section aria-label="Current openings">
    <div className="openings-status">
      <span>{snapshot.generatedAt ? "Last refresh: " + formatDate(snapshot.generatedAt) : "First sync pending"}</span>
      <span>{activeSources.size} of {snapshot.sources.length} feeds current</span>
      <span>{current.length} technical openings</span>
    </div>
    {snapshot.sources.length > activeSources.size && <p className="verify-note">Some employer feeds are unavailable or stale; their listings are temporarily hidden.</p>}
    <div className="search">
      <label className="sr-only" htmlFor="job-search">Search openings</label>
      <input id="job-search" type="search" value={query} placeholder="Search role, company or city" onChange={e => { setQuery(e.target.value); setPage(1); }} />
    </div>
    <div className="filters">
      <label>Career level<select value={level} onChange={e => { setLevel(e.target.value); setPage(1); }}>
        <option value="early">Early-career roles</option><option value="">All levels</option>
        {LEVELS.map(l => <option key={l}>{l}</option>)}
      </select></label>
      <label>Company type<select value={group} onChange={e => { setGroup(e.target.value); setPage(1); }}>
        <option value="">All companies</option>
        {Object.entries(TYPE_LABELS).map(([id, label]) => <option value={id} key={id}>{label}</option>)}
      </select></label>
      <label>Posting date<select value={freshness} onChange={e => { setFreshness(e.target.value); setPage(1); }}>
        <option value="">All dates</option><option value="1">Last 24 hours</option>
        <option value="3">Last 3 days</option><option value="unknown">Publication date unknown</option>
      </select></label>
      <button type="button" className="link-button" onClick={() => { setQuery(""); setLevel("early"); setGroup(""); setFreshness(""); setPage(1); }}>Reset filters</button>
    </div>
    <p className="count" role="status">{filtered.length} matching openings</p>
    <p className="verify-note">Levels are inferred from job titles, not confirmed eligibility. Check batch, experience and compensation on the employer's listing. A first-seen date is not a posting date.</p>
    {pageItems.length === 0 ? <div className="empty"><p>No matching openings in the current feeds.</p><p>Try changing your filters or <a href="/">browse the company directory</a>.</p></div> :
      <div className="opening-list">
        {pageItems.map(job => <article key={job.id} className="opening-card">
          <div className="opening-info">
            <p className="opening-company">{job.company} <span>{TYPE_LABELS[job.group]}</span></p>
            <h2>{job.title}</h2>
            <p className="opening-details">{job.location}{job.employment ? " · " + job.employment : ""}</p>
            <div className="opening-tags"><span>{job.level}</span><span>{job.publishedAt ? "Posted " + formatDate(job.publishedAt) : "First seen " + formatDate(job.firstSeen)}</span></div>
          </div>
          <a className="apply opening-apply" href={job.url} target="_blank" rel="noopener noreferrer">Apply directly ↗</a>
        </article>)}
      </div>
    }
    {totalPages > 1 && <div className="pagination">
      <p className="pagination-info">Page {currentPage} of {totalPages}</p>
      <div className="pagination-controls">
        <button className="page-button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
        <button className="page-button" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>Next</button>
      </div>
    </div>}
  </section>;
}
