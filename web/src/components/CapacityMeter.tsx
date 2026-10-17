import { useId } from 'react';

/**
 * Capacity meter: one cell per place, slate when taken, outlined when vacant,
 * amber-hatched when restricted. Values come straight from the API (derived
 * capacity and occupants, ADR0020 D1). Above 12 places it draws one
 * proportional bar so the row never wraps. Text equivalent for assistive tech.
 */
export function CapacityMeter({ capacity, occupants, restricted = false }: { capacity: number; occupants: number; restricted?: boolean }) {
  const pattern = useId().replace(/:/g, '');
  const label = restricted
    ? `${occupants} of ${capacity} taken, restricted`
    : `${occupants} of ${capacity} taken`;
  if (capacity <= 0) {
    return <span className="text-sm text-ink-2">No places</span>;
  }
  const cell = 12;
  const gap = 3;
  const defs = (
    <defs>
      <pattern id={pattern} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="4" height="4" fill="var(--lt-amber)" />
        <rect width="1.5" height="4" fill="var(--lt-amber-ink)" />
      </pattern>
    </defs>
  );
  if (capacity > 12) {
    const width = 12 * (cell + gap) - gap;
    const taken = Math.min(occupants, capacity) / capacity;
    return (
      <span className="inline-flex items-center" role="img" aria-label={label}>
        <svg width={width} height={cell} viewBox={`0 0 ${width} ${cell}`}>
          {defs}
          <rect x="0.5" y="0.5" width={width - 1} height={cell - 1} fill={restricted ? `url(#${pattern})` : 'var(--lt-surface)'} stroke={restricted ? 'var(--lt-amber-ink)' : 'var(--lt-line-strong)'} />
          <rect x="0" y="0" width={Math.round(width * taken)} height={cell} fill="var(--lt-slate)" />
        </svg>
      </span>
    );
  }
  const width = capacity * (cell + gap) - gap;
  return (
    <span className="inline-flex items-center" role="img" aria-label={label}>
      <svg width={width} height={cell} viewBox={`0 0 ${width} ${cell}`}>
        {defs}
        {Array.from({ length: capacity }, (_, i) => {
          const x = i * (cell + gap);
          if (i < occupants) return <rect key={i} x={x} y={0} width={cell} height={cell} fill="var(--lt-slate)" />;
          if (restricted)
            return <rect key={i} x={x + 0.5} y={0.5} width={cell - 1} height={cell - 1} fill={`url(#${pattern})`} stroke="var(--lt-amber-ink)" />;
          return <rect key={i} x={x + 0.5} y={0.5} width={cell - 1} height={cell - 1} fill="var(--lt-surface)" stroke="var(--lt-line-strong)" />;
        })}
      </svg>
    </span>
  );
}
