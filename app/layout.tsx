import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SITE_URL } from "../lib/config";
import "./globals.css";

const socialTitle = "DirectApply: apply on the careers page, not the job board";
const socialDescription =
  "Direct careers-page links for 60+ MNCs, mid-size companies and startups. No job boards, no reposted listings. Links re-verified every Monday.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "DirectApply: careers page links, nothing else",
  description:
    "Direct careers-page links for MNCs, mid-size companies and startups. Apply on the company's own page, no job-board middlemen.",
  openGraph: {
    title: socialTitle,
    description: socialDescription,
    url: SITE_URL,
    siteName: "DirectApply",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: socialTitle,
    description: socialDescription,
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;return;}}catch(e){}var d=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.dataset.theme=d?"dark":"light";})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,800&family=Public+Sans:wght@400;500;600&display=swap"
        />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
