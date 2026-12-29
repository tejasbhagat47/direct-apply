// Read-only public job feeds. Never submit applications, scrape login walls,
// store descriptions/candidate data, or infer posting dates from changes.
import { readFile, writeFile, rename } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const MAX_AGE_MS = 10 * 24 * 60 * 60 * 1000;
const SNAPSHOT = path.join(ROOT, "data/openings.json");
const USER_AGENT = "DirectApplyOpenings/1.0 (+https://github.com/tejasbhagat47/direct-apply)";
const INDIA = /\b(india|bengaluru|bangalore|hyderabad|pune|mumbai|gurugram|gurgaon|noida|delhi|chennai|kolkata|ahmedabad|kochi|cochin|trivandrum|thiruvananthapuram|indore|jaipur|chandigarh|nagpur|mysore|mysuru|vadodara|surat|navi mumbai|coimbatore|karnataka|telangana|maharashtra|tamil nadu|kerala|uttar pradesh|haryana|west bengal|gujarat)\b/i;
const TECH = /\b(software|developer|development engineer|engineer|engineering|cloud|devops|sre|platform|infrastructure|network|security|cyber|automation|qa|quality assurance|testing|technical|technology|data|machine learning|artificial intelligence|ai|ml|backend|frontend|front.end|full.stack|systems|it|database|sdet|programmer|programming|site reliability)\b/i;
const SENIOR = /\b(senior|sr\.?|staff|principal|lead|manager|director|head|chief|architect|iii|iv|ii)\b/i;

export function level(title, commitment = "") {
  const t = title.toLowerCase();
  if (SENIOR.test(t)) return "Other";
  if (/\bapprentice(ship)?\b/.test(t)) return "Apprenticeship";
  if (/\b(intern|internship|co-op)\b/.test(t) || /internship/i.test(commitment)) return "Internship";
  if (/\b(graduate|fresher|trainee|junior|entry.level|new.grad|early.career)\b/.test(t) || /\b(?:engineer|developer|analyst)\s+(?:i|1)\b/i.test(t)) return "Graduate / Entry-level";
  if (/\bassociate\b/.test(t)) return "Associate";
  return "Other";
}

function date(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T/.test(value)) return null;
  const n = Date.parse(value);
  return Number.isFinite(n) ? new Date(n).toISOString() : null;
}

function safeLink(src, raw, id) {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
    const p = u.pathname.toLowerCase().split("/").filter(Boolean);
    const board = src.board.toLowerCase();
    const jobId = String(id).toLowerCase();
    if (src.provider === "lever") {
      if (u.hostname !== "jobs.lever.co" || p[0] !== board || p[1] !== jobId) return null;
    } else if (src.provider === "smartrecruiters") {
      if (!["jobs.smartrecruiters.com", "www.smartrecruiters.com"].includes(u.hostname) || p[0] !== board || !(p[1] === jobId || p[1]?.startsWith(jobId + "-"))) return null;
    } else if (["boards.greenhouse.io", "job-boards.greenhouse.io"].includes(u.hostname)) {
      if (p[0] !== board || p[1] !== "jobs" || p[2] !== jobId) return null;
    } else if (!src.hosts.includes(u.hostname)) return null;
    return u.href;
  } catch {
    return null;
  }
}

export function normalize(src, raw, now, prior = new Map()) {
  const greenhouse = src.provider === "greenhouse";
  const smart = src.provider === "smartrecruiters";
  if (smart && raw.visibility !== "PUBLIC") return null;
  if (greenhouse && raw.internal_job_id === null) return null; // prospect/general application
  const title = greenhouse ? raw.title : smart ? raw.name : raw.text;
  const loc = greenhouse ? raw.location?.name : smart ? raw.location?.fullLocation || raw.location?.city : raw.categories?.location;
  const locations = greenhouse || smart ? [loc] : [loc, ...(raw.categories?.allLocations || [])];
  if (typeof title !== "string" || !title.trim() || typeof loc !== "string" || !loc.trim()) return null;
  const india = raw.country === "IN" || (smart && raw.location?.country?.toLowerCase() === "in") || locations.some(l => typeof l === "string" && INDIA.test(l));
  const worldwide = src.includeWorldwideRemote && locations.some(l => typeof l === "string" && /\bworldwide\b/i.test(l) && /remote|home based/i.test(l));
  if (!TECH.test(title) || !(india || worldwide)) return null;
  if (raw.id === undefined || raw.id === null || !/^[\w-]+$/.test(String(raw.id))) return null;
  const url = safeLink(src, greenhouse ? raw.absolute_url : smart ? raw.postingUrl || raw.applyUrl : raw.applyUrl || raw.hostedUrl, raw.id);
  if (!url) return null;
  // Only an explicit employer publication field, not updated_at or Lever createdAt.
  const published = greenhouse ? date(raw.first_published) : smart ? date(raw.releasedDate) : null;
  if (!published || Date.parse(published) > Date.parse(now) || Date.parse(now) - Date.parse(published) > MAX_AGE_MS) return null;
  const deadline = greenhouse ? date(raw.application_deadline) : null;
  if (deadline && deadline < now) return null;
  const id = src.id + ":" + raw.id;
  const commitment = greenhouse
    ? (raw.metadata || []).find(x => x.name === "Employment Type" && typeof x.value === "string")?.value || ""
    : smart ? raw.typeOfEmployment?.label || "" : raw.categories?.commitment || "";
  return {
    id, requisitionId: greenhouse && raw.internal_job_id != null ? String(raw.internal_job_id) : smart && raw.jobId ? String(raw.jobId) : null, sourceId: src.id, company: src.name, group: src.group, title: title.trim(),
    location: [...new Set(locations.filter(l => typeof l === "string" && l.trim()))].join(" / "),
    level: level(title, commitment),
    employment: typeof commitment === "string" ? commitment : "",
    url, publishedAt: published, firstSeen: prior.get(id)?.firstSeen || now,
    lastSeen: now
  };
}

async function fetchJson(url, fetchImpl) {
  const response = await fetchImpl(url, {
    headers: { accept: "application/json", "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(20000),
    redirect: "error"
  });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return await response.json();
}

export async function fetchBoard(src, fetchImpl = fetch, now = new Date().toISOString()) {
  if (!/^[\w-]+$/.test(src.board)) throw new Error("Invalid board name");
  if (src.provider === "greenhouse") {
    const payload = await fetchJson("https://boards-api.greenhouse.io/v1/boards/" + encodeURIComponent(src.board) + "/jobs", fetchImpl);
    if (!Array.isArray(payload.jobs) || (Number.isInteger(payload.meta?.total) && payload.meta.total !== payload.jobs.length)) throw new Error("Incomplete board response");
    if (payload.jobs.some(j => !j || typeof j.title !== "string" || j.id == null)) throw new Error("Invalid board entries");
    return payload.jobs;
  }
  if (src.provider === "smartrecruiters") {
    const base = "https://api.smartrecruiters.com/v1/companies/" + encodeURIComponent(src.board) + "/postings";
    const all = [];
    for (let offset = 0; offset < 2000; offset += 100) {
      const data = await fetchJson(base + "?country=in&limit=100&offset=" + offset, fetchImpl);
      if (!Array.isArray(data.content) || !Number.isInteger(data.totalFound) || data.content.some(j => !j || j.id == null || typeof j.name !== "string")) throw new Error("Invalid board response");
      all.push(...data.content);
      if (all.length >= data.totalFound) break;
      if (data.content.length < 100 || offset === 1900) throw new Error("Incomplete board response");
    }
    // The list has dates and titles; retrieve official posting URLs for only
    // matching new public listings, with bounded concurrency.
    const candidates = all.filter(j => j.visibility === "PUBLIC" && j.location?.country?.toLowerCase() === "in" && TECH.test(j.name) &&
      date(j.releasedDate) && Date.parse(j.releasedDate) <= Date.parse(now) && Date.parse(now) - Date.parse(j.releasedDate) <= MAX_AGE_MS);
    const results = [];
    for (let i = 0; i < candidates.length; i += 3) {
      const batch = await Promise.allSettled(candidates.slice(i, i+3).map(async j => {
        if (!/^[\w-]+$/.test(String(j.id))) return null;
        const details = await fetchJson(base + "/" + encodeURIComponent(j.id), fetchImpl);
        if (String(details.id) !== String(j.id)) throw new Error("Job ID mismatch");
        return {...j, jobId: details.jobId, postingUrl: details.postingUrl, applyUrl: details.applyUrl};
      }));
      for (const item of batch) {
        if (item.status === "rejected") console.warn(src.name + ": skipped inaccessible posting");
        else if (item.value) results.push(item.value);
      }
    }
    return results;
  }
  if (src.provider !== "lever") throw new Error("Unsupported provider");
  // Lever documents skip/limit pagination. Bound the requests and reject partial results.
  const jobs = [];
  for (let skip = 0; skip < 2000; skip += 100) {
    const page = await fetchJson("https://api.lever.co/v0/postings/" + encodeURIComponent(src.board) + "?mode=json&skip=" + skip + "&limit=100", fetchImpl);
    if (!Array.isArray(page) || page.some(j => !j || typeof j.text !== "string" || j.id == null)) throw new Error("Invalid board response");
    jobs.push(...page);
    if (page.length < 100) return jobs;
  }
  throw new Error("Board exceeds configured pagination limit");
}

export async function sync(sources, previous, now, fetchImpl = fetch) {
  const prior = new Map(previous.jobs.map(j => [j.id, j]));
  const newJobs = [];
  const states = [];
  for (const src of sources) {
    try {
      const raw = await fetchBoard(src, fetchImpl, now);
      const found = new Map();
      for (const item of raw) {
        const job = normalize(src, item, now, prior);
        if (job) found.set(job.id, job);
      }
      newJobs.push(...found.values());
      states.push({ id: src.id, name: src.name, status: "ok", lastChecked: now, count: found.size });
      console.log(src.name + ": " + found.size + " matching jobs");
    } catch (err) {
      // Keep old metadata for future first-seen continuity, but the UI hides
      // these jobs until the source returns a complete successful response.
      newJobs.push(...previous.jobs.filter(j => j.sourceId === src.id && j.publishedAt && Date.parse(now) - Date.parse(j.publishedAt) <= MAX_AGE_MS && j.publishedAt <= now));
      states.push({ id: src.id, name: src.name, status: "unavailable", lastChecked: now, count: 0 });
      console.warn(src.name + ": " + err.message);
    }
  }
  const sorted = newJobs.sort((a,b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id));
  const unique = new Map();
  const urls = new Set();
  const displayed = new Set();
  const normalizeText = text => text.normalize("NFKC").toLowerCase().replace(/[\W_]+/g," ").trim();
  const normalizeLocation = text => normalizeText(text).replace(/\bbangalore\b/g,"bengaluru");
  for (const job of sorted) {
    const key = job.requisitionId ? job.sourceId + ":req:" + job.requisitionId : job.id;
    const url = new URL(job.url);
    url.hash = "";
    for (const p of [...url.searchParams.keys()]) if (/^(utm_|gh_src|source|lever-source)/i.test(p)) url.searchParams.delete(p);
    const canonical = url.href;
    const fingerprint = [normalizeText(job.company), normalizeText(job.title), normalizeLocation(job.location)].join("|");
    if (unique.has(key) || urls.has(canonical) || displayed.has(fingerprint)) continue;
    unique.set(key, job);
    urls.add(canonical);
    displayed.add(fingerprint);
  }
  const jobs = [...unique.values()];
  return { generatedAt: now, sources: states, jobs };
}

async function main() {
  const sources = JSON.parse(await readFile(path.join(ROOT, "data/job-sources.json"), "utf8"));
  const previous = JSON.parse(await readFile(SNAPSHOT, "utf8"));
  const result = await sync(sources, previous, new Date().toISOString());
  await writeFile(SNAPSHOT + ".tmp", JSON.stringify(result, null, 2) + "\n");
  await rename(SNAPSHOT + ".tmp", SNAPSHOT);
  console.log("Snapshot saved. Successful feeds: " + result.sources.filter(s => s.status === "ok").length + "/" + sources.length);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(err => { console.error(err); process.exitCode = 1; });
}
