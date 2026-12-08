import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const configSource = readFileSync(path.join(root, "lib", "config.ts"), "utf8");
const match = configSource.match(/export const REPO_URL\s*=\s*"([^"]+)"/);
if (!match) {
  throw new Error("Could not find REPO_URL in lib/config.ts");
}
const REPO_URL = match[1];

const companies = JSON.parse(readFileSync(path.join(root, "data", "companies.json"), "utf8"));

for (const c of companies.slice(0, 3)) {
  const url = `${REPO_URL}/issues/new?template=broken-link.yml&title=${encodeURIComponent(
    `Broken link: ${c.name}`,
  )}&company=${encodeURIComponent(c.name)}`;
  console.log(`${c.name}: ${url}`);
}
