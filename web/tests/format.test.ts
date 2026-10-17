// Money and date formatting: PHP with exact centavos, Asia/Manila calendar days.
import { describe, expect, it } from 'vitest';
import { formatCentavos, formatDate, formatDateTime, parsePesos } from '../src/lib/format';

describe('formatCentavos', () => {
  it('renders the 5550 statement total exactly', () => {
    expect(formatCentavos(555000)).toBe('₱5,550.00');
  });
  it('keeps centavos without floating point drift', () => {
    expect(formatCentavos(1)).toBe('₱0.01');
    expect(formatCentavos(123456789)).toBe('₱1,234,567.89');
    expect(formatCentavos(-25050)).toBe('-₱250.50');
  });
});

describe('parsePesos', () => {
  it('reads peso text into integer centavos', () => {
    expect(parsePesos('1,250.5')).toBe(125050);
    expect(parsePesos('₱600')).toBe(60000);
    expect(parsePesos('0.07')).toBe(7);
  });
  it('rejects malformed amounts', () => {
    for (const bad of ['', 'abc', '1.234', '-5', '1e3']) expect(parsePesos(bad)).toBeNull();
  });
});

describe('dates', () => {
  it('renders a contract Date as the same calendar day', () => {
    expect(formatDate('2026-09-01')).toBe('1 Sept 2026'.replace('Sept', new Intl.DateTimeFormat('en-GB', { month: 'short' }).format(new Date(Date.UTC(2026, 8, 1)))));
  });
  it('renders a DateTime on the Asia/Manila clock', () => {
    // 16:30 UTC is 00:30 the next day in Manila (UTC+08:00).
    expect(formatDateTime('2026-10-16T16:30:00Z')).toMatch(/^17 Oct 2026, 00:30$/);
  });
});
