import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { api } from '../api/client';
import { brand } from '../brand';
import { BrandMark } from '../components/BrandMark';
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from '../components/ui';
import { useNarrow } from '../lib/media';
import { useSession } from '../session/session';
import { homeFor, navFor, sectionOf } from './nav';

const ROLE_LABEL = { admin: 'Administrator', landlord: 'Landlord', tenant: 'Tenant' } as const;

export function AppShell() {
  const me = useSession(s => s.me);
  const signedOut = useSession(s => s.signedOut);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pathname } = useLocation();
  const narrow = useNarrow();
  // After a client-side navigation, start keyboard and screen reader users at the new page's content
  // (the link they used is often gone); the first load keeps the browser's own start point.
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [pathname]);
  if (!me) return null;
  const items = navFor(me.user.role);
  const active = sectionOf(items, pathname);
  // On a phone the staff sections move into the account menu; a tenant's one link stays in the beam.
  const inMenu = narrow && items.length > 1;

  async function signOut() {
    try {
      await api.post('/v1/auth/logout', null);
    } finally {
      queryClient.clear();
      signedOut();
      navigate('/sign-in', { replace: true });
    }
  }

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-8 focus:top-8 focus:z-50 focus:rounded-control focus:bg-surface focus:px-12 focus:py-6">
        Skip to content
      </a>
      <header className="lt-no-print bg-beam text-on-beam">
        <div className="mx-auto flex h-48 max-w-[1248px] items-stretch gap-16 px-16 lg:gap-32 lg:px-24">
          <NavLink to={homeFor(me.user.role)} className="flex items-center rounded-control" aria-label={`${brand.name} home`}>
            <BrandMark />
          </NavLink>
          <nav aria-label="Sections" className="flex min-w-0 flex-1 items-stretch gap-4">
            {inMenu && active ? (
              <span className="relative flex items-center whitespace-nowrap px-8 text-md font-label text-on-beam after:absolute after:inset-x-8 after:bottom-0 after:h-3 after:bg-brick">
                {active.label}
              </span>
            ) : null}
            {(inMenu ? [] : items).map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                aria-current={active === item ? 'page' : undefined}
                className={[
                  'relative flex items-center whitespace-nowrap px-8 text-md font-label',
                  active === item ? 'text-on-beam after:absolute after:inset-x-8 after:bottom-0 after:h-3 after:bg-brick' : 'text-on-beam-2 hover:text-on-beam',
                ].join(' ')}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <Menu>
            <MenuTrigger className="my-auto flex h-32 max-w-[40vw] items-center gap-8 rounded-control px-8 text-sm text-on-beam-2 hover:text-on-beam data-[state=open]:text-on-beam">
              <span className="truncate">{inMenu ? 'Menu' : me.user.email}</span>
              <svg aria-hidden width="10" height="6" viewBox="0 0 10 6" fill="none">
                <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </MenuTrigger>
            <MenuContent label={inMenu ? 'Sections and account' : 'Account'}>
              {inMenu ? (
                <>
                  {items.map(item => (
                    <MenuItem key={item.to} current={active === item} onSelect={() => navigate(item.to)}>
                      {item.label}
                    </MenuItem>
                  ))}
                  <MenuSeparator />
                  <MenuLabel>{me.user.email}</MenuLabel>
                </>
              ) : null}
              <MenuLabel>{ROLE_LABEL[me.user.role]}</MenuLabel>
              <MenuItem onSelect={() => navigate('/account')}>Account</MenuItem>
              <MenuSeparator />
              <MenuItem onSelect={() => void signOut()}>Sign out</MenuItem>
            </MenuContent>
          </Menu>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-[1248px] px-16 pb-48 pt-24 outline-none focus:shadow-none lg:px-24 lg:pt-32">
        <Outlet />
      </main>
    </div>
  );
}
