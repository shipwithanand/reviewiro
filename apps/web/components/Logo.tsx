export function LogoTile({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#12302B" />
      <text
        x="29"
        y="46"
        textAnchor="middle"
        fontFamily="Inter, system-ui, sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#FFFFFF"
      >
        R
      </text>
      <circle cx="47" cy="44" r="5" fill="#5FD3B4" />
    </svg>
  );
}

/** Lowercase wordmark with a mint dot over each i. */
export function Wordmark() {
  return (
    <span className="wordmark" aria-label="reviewiro">
      rev<span className="wm-i">ı</span>ew<span className="wm-i">ı</span>ro
    </span>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <LogoTile />
      <Wordmark />
    </span>
  );
}
