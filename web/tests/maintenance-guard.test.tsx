// @vitest-environment jsdom
// The whole app as a tenant opens it (role-visibility.md, NFR-USE-004): the
// staff maintenance pages answer "not available", nothing is read from the
// maintenance routes, and the beam has no Maintenance link.
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const T = '2026-10-17T16:34:00+08:00';
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

afterEach(() => vi.unstubAllGlobals());

describe('TC-FR-014-WEB-07 tenant route guard on maintenance', () => {
  for (const path of ['/maintenance', '/maintenance/schedules']) {
    it(`shows a tenant "not available" on ${path} and reads nothing from the maintenance routes`, async () => {
      const urls: string[] = [];
      vi.stubGlobal('fetch', vi.fn(async (url: string) => {
        urls.push(url);
        if (url === '/v1/auth/me') {
          return json(200, {
            user: { id: '00000000-0000-4000-8000-000000000003', email: 'tenant@example.test', role: 'tenant', status: 'active', tenantCode: 'T-0003', createdAt: T },
            propertyScope: { kind: 'self', tenantCode: 'T-0003' },
            csrfToken: 'csrf-test-token',
          });
        }
        return json(404, { type: 'about:blank', title: 'Not Found', status: 404, detail: 'nope', instance: url, code: 'NOT_FOUND', retryable: false });
      }));
      vi.resetModules();
      window.history.pushState({}, '', path);
      const { App } = await import('../src/App');
      const view = render(<App />);
      expect(await screen.findByText('Not available for your account')).toBeTruthy();
      expect(screen.queryByRole('link', { name: 'Maintenance' })).toBeNull();
      expect(screen.queryByRole('button', { name: /Complete|Generate task|New schedule/ })).toBeNull();
      expect(urls.filter(u => u.startsWith('/v1/maintenance'))).toEqual([]);
      view.unmount();
    });
  }
});
