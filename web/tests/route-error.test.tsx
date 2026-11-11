// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { appRoutes } from '../src/App';
import { signInAs } from './helpers-ui';

vi.mock('../src/pages/Dashboard', () => ({ DashboardPage: () => { throw new Error('private SQL stack detail'); } }));
vi.mock('../src/pages/Print', () => ({ StatementPrintPage: () => { throw new Error('private print detail'); }, ReceiptPrintPage: () => null }));
vi.mock('../src/pages/SignIn', () => ({ SignIn: () => { throw new Error('private sign-in detail'); } }));
afterEach(() => vi.restoreAllMocks());

function open(path: string) {
  signInAs('admin');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(<QueryClientProvider client={new QueryClient()}><RouterProvider router={router} /></QueryClientProvider>);
  return router;
}

describe('TC-NFR-USE-002-WEB-02 unexpected route errors', () => {
  it('keeps navigation, hides technical details and recovers by navigating to a working page', async () => {
    const router = open('/dashboard');
    expect(await screen.findByRole('heading', { name: 'This page could not be displayed' })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Sections' })).toBeTruthy();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(document.body.textContent).not.toContain('private SQL');
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeTruthy();
    // Account is a working route outside the failed page.
    expect(screen.getByRole('link', { name: 'Go to your start page' }).getAttribute('href')).toBe('/dashboard');
    await router.navigate('/account');
    expect(await screen.findByRole('heading', { name: 'Account' })).toBeTruthy();
    expect(screen.queryByText('This page could not be displayed')).toBeNull();
  });

  it.each(['/sign-in', '/bills/BILL-1/print'])('contains a failure on the bare route %s in one main landmark', async path => {
    open(path);
    expect(await screen.findByRole('heading', { name: 'This page could not be displayed' })).toBeTruthy();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(document.body.textContent).not.toContain('private');
  });
});
