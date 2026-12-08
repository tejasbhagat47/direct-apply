"use client";

import { useMemo, useRef, useState } from "react";
import { TYPE_LABELS, type Company, type CompanyGroup } from "../lib/types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const PAGE_SIZE = 15;

function verifiedText(date: string | null) {
  if (!date) return "Not checked yet";
  const [y, m, d] = date.split("-").map(Number);
  return `Verified ${d} ${MONTHS[m - 1]} ${y}`;
}

export default function Directory({
  companies,
  repoUrl,
  lastChecked,
}: {
  companies: Company[];
  repoUrl: string;
  lastChecked: string | null;
}) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<CompanyGroup | "">("");
  const [region, setRegion] = useState("");
  const [page, setPage] = useState(1);
  const topRef = useRef<HTMLParagraphElement>(null);

  const visible = useMemo(() => companies.filter((c) => c.status !== "broken"), [companies]);

  const regions = useMemo(
    () => Array.from(new Set(visible.flatMap((c) => c.region.split(" / ")))).sort(),
    [visible],
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visible
      .filter((c) => {
        if (group && c.group !== group) return false;
        if (region && !c.region.split(" / ").includes(region)) return false;
        if (!q) return true;
        const haystack = [c.name, c.category, c.businessType, c.region].join(" ").toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [visible, query, group, region]);

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const pageResults = results.slice(startIndex, startIndex + PAGE_SIZE);

  const hasFilters = Boolean(query || group || region);

  function clearAll() {
    setQuery("");
    setGroup("");
    setRegion("");
    setPage(1);
  }

  function goToPage(nextPage: number) {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setPage(clamped);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    topRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }

  return (
    <section aria-label="Company directory">
      <div className="search">
        <label htmlFor="q" className="sr-only">
          Search companies
        </label>
        <input
          id="q"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Search by company, type, business type or region"
          autoComplete="off"
        />
      </div>

      <div className="filters">
        <label>
          <span>Type</span>
          <select
            value={group}
            onChange={(e) => {
              setGroup(e.target.value as CompanyGroup | "");
              setPage(1);
            }}
          >
            <option value="">All types</option>
            {(Object.keys(TYPE_LABELS) as CompanyGroup[]).map((g) => (
              <option key={g} value={g}>
                {TYPE_LABELS[g]}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>Region</span>
          <select
            value={region}
            onChange={(e) => {
              setRegion(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All regions</option>
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>

        {hasFilters && (
          <button type="button" className="link-button" onClick={clearAll}>
            Clear filters
          </button>
        )}
      </div>

      <p ref={topRef} className="count" aria-live="polite">
        {results.length} {results.length === 1 ? "company" : "companies"}
        {totalPages > 1
          ? ` · Showing ${startIndex + 1}–${Math.min(startIndex + PAGE_SIZE, results.length)}`
          : ""}
      </p>

      <p className="verify-note">
        <svg
          aria-hidden="true"
          focusable="false"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
        <span>
          {lastChecked
            ? `Links are re-verified automatically every Monday. Last check: ${lastChecked}.`
            : "Links are re-verified automatically every Monday."}
        </span>
      </p>

      {results.length === 0 ? (
        <div className="empty">
          <p>No companies match these filters.</p>
          <p>
            <button type="button" className="link-button" onClick={clearAll}>
              Clear filters
            </button>{" "}
            or{" "}
            <a href={`${repoUrl}/issues/new?template=add-company.yml`}>suggest this company</a>.
          </p>
        </div>
      ) : (
        <>
          <table className="list">
            <thead>
              <tr>
                <th scope="col" className="col-company">
                  Company
                </th>
                <th scope="col" className="col-type">
                  Type
                </th>
                <th scope="col" className="col-business">
                  Business Type
                </th>
                <th scope="col" className="col-region">
                  Region
                </th>
                <th scope="col" className="col-verified">
                  Verified
                </th>
                <th scope="col" className="col-action">
                  <span className="sr-only">Careers link</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {pageResults.map((c) => (
                <tr key={c.id} className="row">
                  <td className="cell-name">
                    <h2>{c.name}</h2>
                  </td>
                  <td className="cell-type">{c.category}</td>
                  <td className="cell-business">{c.businessType}</td>
                  <td className="cell-region">{c.region}</td>
                  <td className={`cell-verified ${c.lastVerified ? "is-verified" : ""}`}>
                    {verifiedText(c.lastVerified)}
                  </td>
                  <td className="cell-action">
                    <div className="action-stack">
                      <a
                        className="apply"
                        href={c.careersUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${c.name} careers page (opens in a new tab)`}
                      >
                        Open careers page
                      </a>
                      <a
                        className="report-link"
                        href={`${repoUrl}/issues/new?template=broken-link.yml&title=${encodeURIComponent("Broken link: " + c.name)}&company=${encodeURIComponent(c.name)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Report a problem with the ${c.name} careers link (opens in a new tab)`}
                      >
                        Report a problem
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {totalPages > 1 && (
            <nav className="pagination" aria-label="Pagination">
              <p className="pagination-info">
                Page {currentPage} of {totalPages}
              </p>
              <div className="pagination-controls">
                <button
                  type="button"
                  className="page-button"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
                  <button
                    key={num}
                    type="button"
                    className={`page-button ${num === currentPage ? "is-current" : ""}`}
                    onClick={() => goToPage(num)}
                    aria-current={num === currentPage ? "page" : undefined}
                    aria-label={`Page ${num}`}
                  >
                    {num}
                  </button>
                ))}
                <button
                  type="button"
                  className="page-button"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  Next
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
