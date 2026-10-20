// The place a statement bills (contract 1.13.0, ADR0033 D3 to D5): the
// property address and the space of the bill's own stay, by the grain of the
// stay's one leg. Labels are the server's room and bed labels; a whole-unit
// stay is named by its unit code because units carry no label (ADR0033 open
// item). Every value comes from the Statement; nothing is derived or guessed.
import type { Statement } from '../api/types';

export type Stay = Statement['stay'];

/** "Synthetic address, Synthetic city" */
export function addressText(s: Pick<Statement, 'propertyAddressLine' | 'propertyCity'>): string {
  return `${s.propertyAddressLine}, ${s.propertyCity}`;
}

/**
 * The space in words, split so the unit and its code can be kept on one line
 * (a code never breaks at its hyphens): lead "B1 in BR1, " and unit "unit U-1205".
 */
export function stayParts(stay: Stay): { lead: string; unit: string } {
  if (stay.kind === 'bed') return { lead: `${stay.spaceLabel} in ${stay.roomLabel}, `, unit: `unit ${stay.unitCode}` };
  if (stay.kind === 'room') return { lead: `${stay.roomLabel}, `, unit: `unit ${stay.unitCode}` };
  return { lead: 'Whole ', unit: `unit ${stay.unitCode}` };
}

/** The space in words, finest level first: "B1 in BR1, unit U-1205"; "BR1, unit U-1205"; "Whole unit U-1205". */
export function stayText(stay: Stay): string {
  const { lead, unit } = stayParts(stay);
  return lead + unit;
}

/** The code of the finest level, the code staff use on the occupancy screens. */
export function stayCode(stay: Stay): string {
  if (stay.kind === 'bed') return stay.spaceCode;
  if (stay.kind === 'room') return stay.roomCode;
  return stay.unitCode;
}
