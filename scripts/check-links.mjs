// Weekly link checker for data/companies.json
//
// Rules (kept conservative so working links are never hidden by mistake):
//   2xx                      -> "ok"        (or "redirected" if it ended on another host)
//   404 / 410 / DNS failure  -> "broken"    (hidden from the site)
//   anything else (403, 429, 5xx, timeouts) -> left unchanged, because many
//   careers sites block bots or have temporary outages.

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "companies.json");
const TIMEOUT_MS = 15000;
const CONCURRENCY = 5;
const USER_AGENT =
  "Mozilla/5.0 (compatible; DirectApplyLinkChecker/1.0; +https://github.com/tejasbhagat47/direct-apply)";

const today = new Date().toISOString().slice(0, 10);

async function check(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { "user-agent": USER_AGENT, accept: "text/html,*/*" },
    });
    res.body?.cancel();

    if (res.status >= 200 && res.status < 300) {
      const sameHost = new URL(res.url).hostname.replace(/^www\./, "") === new URL(url).hostname.replace(/^www\./, "");
      return { result: sameHost ? "ok" : "redirected", detail: String(res.status) };
    }
    if (res.status === 404 || res.status === 410) return { result: "broken", detail: String(res.status) };
    return { result: "unknown", detail: String(res.status) };
  } catch (err) {
    const code = err?.cause?.code;
    if (code === "ENOTFOUND") return { result: "broken", detail: "DNS lookup failed" };
    return { result: "unknown", detail: code ?? err?.name ?? "error" };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const companies = JSON.parse(await readFile(FILE, "utf8"));
  const queue = companies.map((c, i) => ({ c, i }));
  const summary = { ok: 0, redirected: 0, broken: 0, unknown: 0 };

  async function worker() {
    while (queue.length) {
      const { c } = queue.shift();
      const { result, detail } = await check(c.careersUrl);
      summary[result]++;

      if (result === "ok" || result === "redirected") {
        c.status = result;
        c.lastVerified = today;
      } else if (result === "broken") {
        c.status = "broken";
      }
      // "unknown": keep previous status and date

      console.log(`${result.padEnd(10)} ${detail.padEnd(18)} ${c.name}`);
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  await writeFile(FILE, JSON.stringify(companies, null, 2) + "\n");
  console.log("\nSummary:", summary);
}

main();
