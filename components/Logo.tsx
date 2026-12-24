type Props = { className?: string; animated?: boolean };

/** The marker G and the name. Keep the shapes in step with app/icon.svg. */
export function Logo({ className = "", animated = false }: Props) {
  return (
    <span className={`logo inline-flex items-center gap-[.4em] font-display font-extrabold tracking-tight ${animated ? "logo-animated" : ""} ${className}`}>
      <svg viewBox="0 0 64 64" className="size-[1.5em] flex-none" aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="#2f48f5" />
        <path className="logo-g" pathLength={1} d="M45.4 21.4A17 17 0 1 0 46.7 40.6" fill="none" stroke="#fff" strokeWidth="8.5" />
        <path className="logo-bar" d="M31 29.5H64V41H29z" fill="#ffd83d" />
      </svg>
      <span className="logo-name">GenCopy</span>
    </span>
  );
}
