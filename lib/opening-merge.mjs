const DAY = 86400000;
const LEVELS = new Set(["Apprenticeship","Internship","Graduate / Entry-level","Associate","Other"]);
export const isEarly = level => ["Apprenticeship","Internship","Graduate / Entry-level"].includes(level);
export function sortOpenings(a,b) {
  return Number(isEarly(b.level))-Number(isEarly(a.level)) ||
    Number(b.group==="mnc")-Number(a.group==="mnc") ||
    b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id);
}

function canonicalUrl(raw) {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    url.hash = "";
    for (const p of [...url.searchParams.keys()]) {
      if (/^(utm_|gh_src|source$|lever-source|trk$|team$|board$)/i.test(p)) url.searchParams.delete(p);
    }
    url.pathname=url.pathname.replace(/\/$/,"");
    url.searchParams.sort();
    return url.href;
  } catch { return null; }
}

const clean = text => String(text || "").normalize("NFKC").toLowerCase().replace(/[\W_]+/g," ").trim();
const location = value => clean(value).replace(/\bbangalore\b/g,"bengaluru").replace(/\bgurgaon\b/g,"gurugram").replace(/\bindia\b/g,"").replace(/\s+/g," ").trim();
export function activeJobs(snapshot, discovered, now) {
  const active = new Set((snapshot.sources || []).filter(s => s.status==="ok" && Number.isFinite(Date.parse(s.lastChecked)) && now-Date.parse(s.lastChecked)<=3*DAY && Date.parse(s.lastChecked)<=now).map(s=>s.id));
  const found = [...(snapshot.jobs||[]).filter(j=>active.has(j.sourceId)), ...(discovered.jobs||[]).filter(j=>j.sourceId==="discovery")];
  const seenIds=new Set(), seenLinks=new Set(), seenReqs=new Set(), seenCards=new Set(), results=[];
  const candidates=found.filter(j => {
    if (!j || typeof j.id!=="string" || !j.id || !j.company || !j.title || !j.location || !LEVELS.has(j.level) || !canonicalUrl(j.url)) return false;
    const published=Date.parse(j.publishedAt);
    if (!Number.isFinite(published) || published>now) return false;
    // A relative date may be rounded by an employer. A one-day buffer keeps
    // it within the real ten-day window even at the edge.
    if (now-published>(j.datePrecision==="relative"?9:10)*DAY) return false;
    if (j.sourceId==="discovery") {
      const seen=Date.parse(j.lastSeen);
      if (!Number.isFinite(seen) || seen>now || now-seen>3*DAY) return false;
    }
    if (j.expiresAt && (!Number.isFinite(Date.parse(j.expiresAt)) || Date.parse(j.expiresAt)<now)) return false;
    return true;
  }).sort(sortOpenings);
  for (const job of candidates) {
    const url=canonicalUrl(job.url);
    const req=job.requisitionId ? clean(job.company)+"|"+clean(job.requisitionId):null;
    const card=[clean(job.company),clean(job.title),location(job.location)].join("|");
    if (seenIds.has(job.id)||seenLinks.has(url)||(req&&seenReqs.has(req))||seenCards.has(card)) continue;
    seenIds.add(job.id);seenLinks.add(url);if(req)seenReqs.add(req);seenCards.add(card);results.push(job);
  }
  return results;
}
