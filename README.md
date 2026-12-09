# DirectApply

Direct careers-page links for MNCs, mid-size companies and startups. Nothing else.

> Apply where your application actually lands.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static site in /out
npm run check-links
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
