"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { OpeningSnapshot } from "../lib/openings";
import { TYPE_LABELS } from "../lib/types";
import { activeJobs, isEarly } from "../lib/opening-merge.mjs";
import type { Opening } from "../lib/openings";

const DAY = 86400000;
const LEVELS = ["Apprenticeship", "Internship", "Graduate / Entry-level", "Associate", "Other"];
const PAGE_SIZE = 15;
const formatDate = (date: string) => new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
}).format(new Date(date));

export default function Openings({ snapshot, discovered }: { snapshot: OpeningSnapshot; discovered: {generatedAt: string | null; jobs: Opening[]} }) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("");
  const [group, setGroup] = useState("");
  const [freshness, setFreshness] = useState("");
  const [page, setPage] = useState(1);
  const openingsRef = useRef<HTMLElement>(null);
  const paginationRequested = useRef(false);
  // Same initial value for server rendering and hydration; check staleness
  // against the visitor's clock afterwards even if the last deployment failed.
  const refreshed = [snapshot.generatedAt, discovered.generatedAt].filter(Boolean).sort().at(-1);
  const [now, setNow] = useState(refreshed ? Date.parse(refreshed) : 0);
  useEffect(() => { setNow(Date.now()); }, []);
  const activeSources = useMemo(() => new Set(snapshot.sources.filter(
    s => s.status === "ok" && now - Date.parse(s.lastChecked) <= 3 * DAY
  ).map(s => s.id)), [snapshot.sources, now]);

  const current = useMemo(() => activeJobs(snapshot, discovered, now), [snapshot, discovered, now]);
  const filtered = current.filter(j => {
    if (level === "early" && !isEarly(j.level)) return false;
    if (level && level !== "early" && j.level !== level) return false;
    if (group && j.group !== group) return false;
    if (freshness === "1" || freshness === "3") {
      if (!j.publishedAt || now - Date.parse(j.publishedAt) > Number(freshness) * DAY) return false;
    }
    return [j.title, j.company, j.location, j.employment].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  });
  const earlyCount = current.filter(j=>isEarly(j.level)).length;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Only pagination should move the viewport; typing or changing filters should not.
  useEffect(() => {
    if (!paginationRequested.current) return;
    paginationRequested.current = false;
    openingsRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [currentPage]);

  function changePage(next: number) {
    if (next < 1 || next > totalPages || next === currentPage) return;
    paginationRequested.current = true;
    setPage(next);
  }

  return <section ref={openingsRef} tabIndex={-1} aria-label="Current openings">
    <div className="openings-status">
      <span>{refreshed ? "Last refresh: " + formatDate(refreshed) : "First sync pending"}</span>
      <span>{activeSources.size} of {snapshot.sources.length} employer feeds current</span>
      <span>{current.filter(j=>j.sourceId==="discovery").length} verified career-page openings</span>
      <span>{earlyCount} early-career openings</span>
      <span>{current.length} total technical openings</span>
    </div>
    {snapshot.sources.length > activeSources.size && <p className="verify-note">Some employer feeds are unavailable or stale; their listings are temporarily hidden.</p>}
    <div className="search">
      <label className="sr-only" htmlFor="job-search">Search openings</label>
      <input id="job-search" type="search" value={query} placeholder="Search role, company or city" onChange={e => { setQuery(e.target.value); setPage(1); }} />
    </div>
    <div className="filters">
      <label>Career level<select value={level} onChange={e => { setLevel(e.target.value); setPage(1); }}>
        <option value="">All levels (early-career first)</option><option value="early">Early-career only</option>
        {LEVELS.map(l => <option key={l}>{l}</option>)}
      </select></label>
      <label>Company type<select value={group} onChange={e => { setGroup(e.target.value); setPage(1); }}>
        <option value="">All companies</option>
        {Object.entries(TYPE_LABELS).map(([id, label]) => <option value={id} key={id}>{label}</option>)}
      </select></label>
      <label>Posting date<select value={freshness} onChange={e => { setFreshness(e.target.value); setPage(1); }}>
        <option value="">Last 10 days</option><option value="1">Last 24 hours</option>
        <option value="3">Last 3 days</option>
      </select></label>
      <button type="button" className="link-button" onClick={() => { setQuery(""); setLevel(""); setGroup(""); setFreshness(""); setPage(1); }}>Reset filters</button>
    </div>
    <p className="count" role="status">{filtered.length} matching openings</p>
    <p className="verify-note">Early-career matches use employer-provided role type, experience requirements or explicit title signals. Associate titles alone are not treated as fresher jobs. Check eligibility and compensation on the employer's listing. Only jobs with an employer-provided posting date within the last 10 days are shown. Approximate dates use a conservative cutoff.</p>
    {!level && earlyCount === 0 && current.length > 0 && <p className="verify-note">No new early-career matches right now. Other available roles are shown below.</p>}
    {pageItems.length === 0 ? <div className="empty"><p>{level === "early" ? "No matching early-career openings from the last 10 days." : "No matching openings in the current feeds."}</p><p>{level === "early" && <button type="button" className="link-button" onClick={()=>{setLevel("");setPage(1);}}>View all career levels</button>}{" "}<a href="/">Browse the company directory</a>.</p></div> :
      <div className="opening-list">
        {pageItems.map(job => <article key={job.id} className="opening-card">
          <div className="opening-info">
            <p className="opening-company">{job.company} <span>{TYPE_LABELS[job.group]}</span></p>
            <h2>{job.title}</h2>
            <p className="opening-details">{job.location}{job.employment ? " · " + job.employment : ""}</p>
            <div className="opening-tags"><span>{job.level}</span>{job.sourceId==="discovery" && <span>Verified employer page</span>}{job.levelEvidence && <span>{job.levelEvidence}</span>}<span>{(job.datePrecision==="relative" ? "Posted approx. " : "Posted ") + formatDate(job.publishedAt)}</span></div>
          </div>
          <a className="apply opening-apply" href={job.url} target="_blank" rel="noopener noreferrer">Apply directly ↗</a>
        </article>)}
      </div>
    }
    {totalPages > 1 && <div className="pagination">
      <p className="pagination-info">Page {currentPage} of {totalPages}</p>
      <div className="pagination-controls">
        <button className="page-button" disabled={currentPage === 1} onClick={() => changePage(currentPage - 1)}>Previous</button>
        <button className="page-button" disabled={currentPage === totalPages} onClick={() => changePage(currentPage + 1)}>Next</button>
      </div>
    </div>}
  </section>;
}
