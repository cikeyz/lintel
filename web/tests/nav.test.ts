// Role-aware navigation (role-visibility.md, NFR-USE-004).
import { describe, expect, it } from 'vitest';
import { homeFor, navFor, sectionOf } from '../src/shell/nav';

describe('TC-FR-008-WEB-01 navigation by role', () => {
  it('gives tenants their statements and no staff sections', () => {
    expect(navFor('tenant').map(i => i.to)).toEqual(['/statements']);
    expect(homeFor('tenant')).toBe('/statements');
  });
  it('gives landlords and admins the Ledger space and bill sections', () => {
    for (const role of ['admin', 'landlord'] as const) {
      expect(navFor(role).map(i => i.to)).toEqual(['/properties', '/occupancy', '/bills']);
      expect(homeFor(role)).toBe('/properties');
    }
  });
  it('marks Properties active on a unit page', () => {
    expect(sectionOf(navFor('landlord'), '/units/U-1205')?.label).toBe('Properties');
    expect(sectionOf(navFor('landlord'), '/unitsX')).toBeUndefined();
  });
});
