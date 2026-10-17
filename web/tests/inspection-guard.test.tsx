// @vitest-environment jsdom
// The whole app as a tenant opens it (role-visibility.md, NFR-USE-004): the
// staff inspection pages answer "not available", no inspection or charge is
// read, and the beam has no Inspections link.
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const T = '2026-10-17T08:34:28.414Z';
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

afterEach(() => vi.unstubAllGlobals());

describe('TC-FR-018-WEB-05 tenant route guard', () => {
  it('shows a tenant "not available" on an inspection page and reads nothing from the inspection routes', async () => {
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
    window.history.pushState({}, '', '/inspections/INSP-OUT-TEN-1205-01');
    const { App } = await import('../src/App');
    render(<App />);
    expect(await screen.findByText('Not available for your account')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Inspections' })).toBeNull();
    expect(urls.filter(u => u.startsWith('/v1/inspections'))).toEqual([]);
  });
});
