import { Badge } from './ui';

/** Derived availability as the server states it (ADR0020 D1); restricted is the one badge. */
export function Availability({ value }: { value: 'vacant' | 'occupied' | 'restricted' }) {
  if (value === 'restricted') return <Badge>Restricted</Badge>;
  if (value === 'vacant') return <span className="font-label text-sage-ink">Vacant</span>;
  return <span className="text-ink">Occupied</span>;
}
