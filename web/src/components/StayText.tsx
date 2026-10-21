import { stayParts, type Stay } from '../lib/place';

/** The space of a statement's stay in words (ADR0033), with "unit <code>" kept on one line. */
export function StayText({ stay }: { stay: Stay }) {
  const { lead, unit } = stayParts(stay);
  return (
    <span>
      {lead}
      <span className="whitespace-nowrap">{unit}</span>
    </span>
  );
}
