// Role-aware navigation (docs/04-ui/role-visibility.md, NFR-USE-004).
// Only pages that exist are linked; hiding a link is not authorization.
import type { Role } from '../api/types';

export interface NavItem {
  to: string;
  label: string;
  roles: Role[];
  /** Path prefixes that belong to this section (a unit page sits under Properties). */
  owns: string[];
}

export const NAV: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', roles: ['admin', 'landlord'], owns: ['/dashboard'] },
  { to: '/properties', label: 'Properties', roles: ['admin', 'landlord'], owns: ['/properties', '/units'] },
  { to: '/occupancy', label: 'Occupancy', roles: ['admin', 'landlord'], owns: ['/occupancy'] },
  { to: '/bills', label: 'Bills', roles: ['admin', 'landlord'], owns: ['/bills', '/stays'] },
  { to: '/inspections', label: 'Inspections', roles: ['admin', 'landlord'], owns: ['/inspections'] },
  { to: '/maintenance', label: 'Maintenance', roles: ['admin', 'landlord'], owns: ['/maintenance'] },
  { to: '/statements', label: 'Statements', roles: ['tenant'], owns: ['/statements'] },
  { to: '/payments', label: 'Payments', roles: ['tenant'], owns: ['/payments'] },
];

export function sectionOf(items: NavItem[], pathname: string): NavItem | undefined {
  return items.find(item => item.owns.some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`)));
}

export function navFor(role: Role): NavItem[] {
  return NAV.filter(item => item.roles.includes(role));
}

/** Where a role lands after sign-in. */
export function homeFor(role: Role): string {
  return role === 'tenant' ? '/statements' : '/dashboard';
}
