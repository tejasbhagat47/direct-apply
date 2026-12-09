import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(root, "package.json"));
const sharp = require("sharp");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
  <rect width="1200" height="630" fill="#EEF2F6" />

  <g transform="translate(96, 84)">
    <svg x="0" y="0" width="86" height="52" viewBox="-2 -2 104 63" fill="none" stroke="#12203A" stroke-width="3" stroke-linecap="butt" stroke-linejoin="miter">
      <path d="M2.7 13.5 V58 H30 A17.6 28 0 0 0 30 2 H2.7 V4.8" />
      <path d="M48.8 58.9 L72.4 3.0 L99.3 58.9" />
      <path d="M66.5 39.5 H90.2" />
    </svg>
    <text x="104" y="43" fill="#12203A" font-family="'Segoe UI', Arial, sans-serif" font-size="50" font-weight="800" letter-spacing="-1">DirectApply</text>
  </g>

  <text x="96" y="238" fill="#12203A" font-family="'Segoe UI', Arial, sans-serif" font-size="84" font-weight="800" letter-spacing="-2">
    <tspan x="96" dy="0">Apply where</tspan>
    <tspan x="96" dy="90">your application</tspan>
    <tspan x="96" dy="90">actually lands.</tspan>
  </text>

  <text x="96" y="492" fill="#55627A" font-family="'Segoe UI', Arial, sans-serif" font-size="36" font-weight="500">
    <tspan x="96" dy="0">Direct careers-page links for MNCs, mid-size</tspan>
    <tspan x="96" dy="48">companies and startups.</tspan>
  </text>
</svg>`;

const buffer = await sharp(Buffer.from(svg))
  .flatten({ background: "#EEF2F6" })
  .png({ compressionLevel: 9 })
  .toBuffer();

for (const name of ["opengraph-image.png", "twitter-image.png"]) {
  const outPath = path.join(root, "app", name);
  await sharp(buffer).toFile(outPath);
  const meta = await sharp(outPath).metadata();
  console.log(`${name}: ${meta.width}x${meta.height}, ${buffer.length} bytes`);
}
