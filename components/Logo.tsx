import { useId } from "react";

const D_PATH =
  "M33.5 9 H55.5 C68.5 9 76.5 18 76.5 34 C76.5 50 67.5 59 53 59 H33.5 C30.8 59 29 57.2 29 54.5 V13.5 C29 10.8 30.8 9 33.5 9 Z M35 14.5 V53.2 H52.5 C63.5 53.2 70 46.8 70 34 C70 23 64.5 17 55 17 V14.5 Z";
const ARROW_FULL =
  "M13.5 18.5 C23.5 25.5 32.5 28.2 40 28.8 L41 21.5 L59.5 34 L41 46.5 L40 39.2 C32.5 39.8 23.5 42.5 13.5 49.5 L22 34 Z";
const ARROW_TOP =
  "M13.5 18.5 C23.5 25.5 32.5 28.2 40 28.8 L41 21.5 L59.5 34 L22 34 Z";

export default function Logo({
  size = "1.15em",
  className,
}: {
  size?: number | string;
  className?: string;
}) {
  const uid = useId();
  const gradId = `${uid}-grad`;
  const maskId = `${uid}-mask`;
  const width = typeof size === "number" ? Math.round((size * 90) / 68) : undefined;

  return (
    <svg
      viewBox="0 0 90 68"
      width={width}
      height={size}
      className={className}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradId} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="var(--logo-light)" />
          <stop offset="100%" stopColor="var(--logo-dark)" />
        </linearGradient>
        <mask id={maskId}>
          <rect x="0" y="0" width="90" height="68" fill="white" />
          <path
            d={ARROW_FULL}
            fill="black"
            stroke="black"
            strokeWidth="4"
            strokeLinejoin="round"
          />
        </mask>
      </defs>
      <path fillRule="evenodd" fill={`url(#${gradId})`} mask={`url(#${maskId})`} d={D_PATH} />
      <path d={ARROW_FULL} fill="var(--logo-dark)" />
      <path d={ARROW_TOP} fill="var(--logo-light)" />
    </svg>
  );
}
