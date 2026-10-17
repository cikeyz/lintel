/**
 * The Lintel mark: a beam resting on two posts (brand guide, logo direction).
 * The beam is the only brick element in the shell.
 */
export function Mark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable="false">
      <rect x="2" y="5" width="20" height="4" fill="var(--lt-brick)" />
      <rect x="5" y="9" width="3" height="11" fill="currentColor" />
      <rect x="16" y="9" width="3" height="11" fill="currentColor" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-8 text-on-beam">
      <Mark />
      <span className="lt-display text-[21px] leading-none font-heavy tracking-[-0.01em]">lintel</span>
    </span>
  );
}
