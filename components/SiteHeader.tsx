import Link from "next/link";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

export default function SiteHeader({ active = "directory" }: { active?: "directory" | "openings" }) {
  return (
    <header className="site-header">
      <Link href="/" className="brand-link">
        <Logo className="brand-logo" />
        <span>DirectApply</span>
      </Link>
      <nav className="site-nav" aria-label="Main navigation">
        <Link href="/" aria-current={active === "directory" ? "page" : undefined}>Companies</Link>
        <Link href="/openings" aria-current={active === "openings" ? "page" : undefined}>Latest Openings</Link>
      </nav>
      <ThemeToggle />
    </header>
  );
}
