import { useId } from "react";

export default function Logo({
  size = "1.15em",
  className,
}: {
  size?: number | string;
  className?: string;
}) {
  const width = typeof size === "number" ? Math.round((size * 104) / 63) : undefined;
  const uid = useId();

  return (
    <svg
      id={uid}
      viewBox="-2 -2 104 63"
      width={width}
      height={size}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="butt"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M2.7 13.5 V58 H30 A17.6 28 0 0 0 30 2 H2.7 V4.8" />
      <path d="M48.8 58.9 L72.4 3.0 L99.3 58.9" />
      <path d="M66.5 39.5 H90.2" />
    </svg>
  );
}
