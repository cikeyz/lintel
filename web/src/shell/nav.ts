// Role-aware navigation (docs/04-ui/role-visibility.md, NFR-USE-004).
// Only pages that exist are linked; hiding a link is not authorization.
import type { Role } from '../api/types';

export interface NavItem {
  to: string;
  label: string;
  roles: Role[];
}

export const NAV: NavItem[] = [
  { to: '/properties', label: 'Properties', roles: ['admin', 'landlord'] },
  { to: '/occupancy', label: 'Occupancy', roles: ['admin', 'landlord'] },
];

export function navFor(role: Role): NavItem[] {
  return NAV.filter(item => item.roles.includes(role));
}

/** Where a role lands after sign-in. */
export function homeFor(role: Role): string {
  return role === 'tenant' ? '/account' : '/properties';
}
