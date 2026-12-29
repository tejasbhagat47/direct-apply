# DirectApply

Direct careers-page links for MNCs, mid-size companies and startups, plus selected official employer job feeds.

> Apply where your application actually lands.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static site in /out
npm run check-links
npm run test-openings
npm run sync-openings
```

## Reporting problems and contributing

- **Dead or wrong link**: Use the **Report a problem** link next to any company on the site, or open an issue using the **Broken or wrong careers link** form.
- **Missing company**: Open an issue using the **Suggest a company** form.
- **Fixing or adding a link yourself**: Open `data/companies.json` on GitHub, click the pencil icon to edit, and choose **Propose changes** — GitHub opens a pull request automatically.

Rules for `data/companies.json`:
- Only use the company's **own** official careers page (never LinkedIn, Naukri, Indeed or other job boards).
- For new companies, leave `lastVerified` as `null` and `status` as `"unchecked"` (the link checker fills them in).

Entry schema (matching `lib/types.ts`):

```json
{
  "id": "razorpay",
  "name": "Razorpay",
  "careersUrl": "https://razorpay.com/careers/",
  "category": "Late-Stage Unicorn (Pre-IPO Scale-up)",
  "businessType": "Fintech / Payment Infrastructure",
  "region": "India",
  "group": "startup",
  "lastVerified": null,
  "status": "unchecked"
}
```

- `category`: exact company category / label
- `businessType`: primary business type
- `region`: region label (`India`, `US`, `Global`, `India / US`, `India / Global`, `Southeast Asia / India`, `Global / India`)
- `group`: derived filter group (`mnc`, `midscale` or `startup`) — `mnc` if `category` contains `"MNC"`, else `midscale` if `category` contains `"Midscale"`, else `startup`

## Link checker

`scripts/check-links.mjs` runs every Monday through GitHub Actions
(`.github/workflows/check-links.yml`). It marks working links as verified and hides links that
return 404 or 410. Temporary errors (403, 429, timeouts) leave the entry unchanged, since many
careers sites block bots. The check runs every Monday and the site shows the last check date.

## Latest openings

Visit `/openings` for technical roles in India and selected worldwide-remote listings from a limited set of official employer feeds, with career level, company and publication-date filters. The directory remains available on the home page.

- `data/job-sources.json` contains the allowlisted employer boards. Add sources only after confirming that their public listing feed is intended for reuse. The existing careers directory is much wider than feed coverage.
- `scripts/sync-openings.mjs` uses the documented [Greenhouse Job Board API](https://developers.greenhouse.io/job-board.html) and [SmartRecruiters Posting API](https://developers.smartrecruiters.com/docs/endpoints), not scraped aggregators or login-protected sites. It stores title, location, company, level signal, direct URL and dates only.
- Only jobs with an explicitly supplied publication date from the past 10 rolling days are published; unknown or older dates are excluded. Deduplication uses source posting IDs, job requisition IDs when available, canonical links, and normalized company/title/location. Identical role cards use the newest representative even if the employer has multiple requisitions. Career level uses employer-provided experience fields, explicit experience requirements and title signals. Freshers, internships, apprenticeships and graduate/trainee positions are ranked first in the default All levels view; Early-career only is available as a filter. Experienced and ambiguous associate roles remain accessible. Users should verify eligibility on the employer site.
- Only jobs present in the latest successful complete feed and within the ten-day window are displayed. Failed feeds are hidden, not treated as empty successful feeds. A snapshot more than three days old is hidden when the visitor loads the page.
- `npm run test-openings` runs the collector tests without any external request. `npm run sync-openings` fetches current boards and updates the static snapshot.
- The daily GitHub Actions workflow refreshes and commits the snapshot on the default branch at 09:00 IST (GitHub scheduler timing can vary). Vercel rebuilds from the updated repository when Git integration is enabled. No external API key or database is required. You can run the workflow manually under Actions.

### Additional verified career-page discovery

The optional `data/discovered-openings.json` file is a separate public snapshot maintained by a daily official-site search. Its records use the Opening schema in `lib/openings.ts` and `sourceId: "discovery"`. The publisher only records public role metadata, verified official application links, posting dates, and brief eligibility signals. Relative employer dates are shown as approximate and expire a day earlier than exact dates. Records that cannot be rechecked age out after three days, and all jobs expire after ten days. The UI merges the independent snapshots, keeps early-career/MNC roles first, and deduplicates across sources. The GitHub Actions feed refresh remains independent of this search.

Run `npm run test-openings` to test source ingestion and combined visibility rules.

## Deploy

Push the GitHub repo and import it on Vercel (no build configuration needed; Next.js exports statically to `/out`).

In your GitHub repository, set **Settings -> Actions -> General -> Workflow permissions** to **Read and write permissions** so the weekly link checker workflow can commit its updated results to `data/companies.json`.

## Analytics

The site uses Vercel Web Analytics (page views only, no cookies). After deploying, enable it in
the Vercel dashboard under the project's **Analytics** tab.

## Ideas for later

- Role-area and "hires freshers" filters
- SEO pages like `/cloud-companies-in-pune`
- A "did you get a confirmation email?" yes/no button
