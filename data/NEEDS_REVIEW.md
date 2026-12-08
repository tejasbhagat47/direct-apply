# Careers URLs Needing Manual Review

The URLs below are the companies' official careers URLs identified from official company pages and search results, but their rendered page content could not be verified directly via automated HTTP fetch (due to bot/WAF protection and Chrome DevTools being unavailable in this environment).

- **Gojek** (`https://www.gojek.io/careers`): Returns HTTP `429` (Vercel Security Checkpoint). Both `https://www.gojek.com/` and `https://gojek.jobs/` link/redirect to `https://www.gojek.io/careers`. (Parent company GoTo Group's English careers page `https://www.gotocompany.com/en/careers` loads with HTTP `200` if a non-challenged parent portal is preferred.)
- **Zepto** (`https://www.zeptonow.com/careers`): Returns HTTP `202` with an AWS WAF JavaScript challenge (`window.awsWafCookieDomainList`), so automated HTTP fetch cannot load the rendered careers page body.
