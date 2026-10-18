// Shared test harness for the missing-screens tests: a memory router, a fresh
// query client, the toast host, a signed-in session and a fetch stub that
// records every call. Radix Select needs pointer capture and scrollIntoView,
// which jsdom does not implement.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { vi } from 'vitest';
import { ToastHost } from '../src/components/ui';
import { useSession } from '../src/session/session';

export const T = '2026-10-17T03:00:00.000Z';
export const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });
export const problem = (status: number, code: string, detail: string, details: { path: string; message: string }[] = []) =>
  json(status, { type: 'about:blank', title: code, status, detail, instance: '/v1', code, retryable: false, details });

export interface Call {
  method: string;
  url: string;
  body: Record<string, unknown> | null;
  headers: Record<string, string>;
}

export function stubFetch(answer: (call: Call) => Response | Promise<Response>): Call[] {
  const calls: Call[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    const call = { method: init.method ?? 'GET', url, body: init.body ? JSON.parse(init.body as string) : null, headers: (init.headers ?? {}) as Record<string, string> };
    calls.push(call);
    return answer(call);
  }));
  return calls;
}

export function polyfillRadix() {
  const proto = Element.prototype as unknown as Record<string, unknown>;
  proto.hasPointerCapture ??= () => false;
  proto.setPointerCapture ??= () => {};
  proto.releasePointerCapture ??= () => {};
  proto.scrollIntoView ??= () => {};
}

export function signInAs(role: 'admin' | 'landlord' | 'tenant', email = `${role}@example.test`) {
  useSession.setState({
    status: 'signed-in',
    me: {
      user: { id: '00000000-0000-4000-8000-000000000009', email, role, status: 'active', tenantCode: role === 'tenant' ? 'T-0003' : null, createdAt: T },
      propertyScope: role === 'admin' ? { kind: 'all' } : role === 'tenant' ? { kind: 'self', tenantCode: 'T-0003' } : { kind: 'properties', propertyCodes: ['PROP-001'] },
      csrfToken: 'csrf-test-token',
    } as never,
  });
}

export function renderRoute(path: string, pattern: string, element: ReactElement) {
  const router = createMemoryRouter([{ path: pattern, element }], { initialEntries: [path] });
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ToastHost>
        <RouterProvider router={router} />
      </ToastHost>
    </QueryClientProvider>,
  );
}
