import Link from "next/link";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

export default function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="brand-link">
        <Logo className="brand-logo" />
        <span>DirectApply</span>
      </Link>
      <ThemeToggle />
    </header>
  );
}
