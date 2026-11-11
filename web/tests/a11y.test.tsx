// @vitest-environment jsdom
// Accessibility and phone-width polish (design-language.md quality floor, traced
// to NFR-USE-001 usable pages): the bills list on a phone, the bill filter tabs
// controlling a real tab panel, dialog focus return, and the non-modal account menu.
// The live scans run in web/e2e/a11y.mjs (axe-core and keyboard checks on the real API).
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button, Dialog, DialogClose, DialogContent, Menu, MenuContent, MenuItem, MenuTrigger } from '../src/components/ui';
import { BillsPage } from '../src/pages/Bills';

const bill = (billNumber: string, tenancyCode: string) => ({
  billNumber, cycleCode: 'CYC-2026-09', tenancyCode, kind: 'regular', issueDate: '2026-10-01', dueDate: '2026-10-05',
  items: [{ kind: 'rent', itemKey: 'rent', description: 'Rent', amountCentavos: 555000, currency: 'PHP' }],
  billedCentavos: 555000, paidCentavos: 0, depositAppliedCentavos: 0, balanceCentavos: 555000, creditAppliedCentavos: 0, creditForwardedCentavos: 0, creditRefundOwedCentavos: 0, creditBalanceCentavos: 0, previousBalanceCentavos: 0, totalDueCentavos: 555000, currency: 'PHP', status: 'overdue', propertyName: 'Synthetic Lintel Property', tenantName: 'Synthetic Tenant 4', propertyAddressLine: 'Synthetic address', propertyCity: 'Synthetic city', stay: { kind: 'bed' as const, unitCode: 'U-1205', roomCode: 'U-1205-BR1', roomLabel: 'BR1', spaceCode: 'U-1205-BR1-B4', spaceLabel: 'B4' },
});
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function setWidth(narrow: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: narrow && query.includes('max-width'), media: query, addEventListener() {}, removeEventListener() {} }));
}

function renderBills() {
  const items = [bill('BILL-TEN-1205-01', 'TEN-1205-01'), bill('FINAL-CYC-2026-09-TEN-1205-02', 'TEN-1205-02')];
  vi.stubGlobal('fetch', vi.fn(async () => json(200, { items, page: 1, limit: 100, total: items.length })));
  const router = createMemoryRouter([{ path: '/bills', element: <BillsPage /> }, { path: '/bills/:billNumber', element: <p>bill page</p> }], { initialEntries: ['/bills'] });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('TC-NFR-USE-001-WEB-02 bills at phone width', () => {
  it('lists each bill as a block with the code whole on its own line below 768px', async () => {
    setWidth(true);
    renderBills();
    const list = await screen.findByRole('list', { name: 'Bills' });
    expect(screen.queryByRole('table')).toBeNull();
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(within(items[1]).getByRole('link', { name: /FINAL-CYC-2026-09-TEN-1205-02/ })).toBeTruthy();
    expect(within(items[1]).getByText('TEN-1205-02')).toBeTruthy();
    expect(within(items[1]).getByText('Balance', { exact: false })).toBeTruthy();
  });

  it('keeps the table at desktop width with the bill and stay codes unbroken', async () => {
    setWidth(false);
    renderBills();
    const link = await screen.findByRole('link', { name: 'BILL-TEN-1205-01' });
    expect(screen.getByRole('table', { name: 'Bills' })).toBeTruthy();
    expect(link.closest('td')?.className).toContain('whitespace-nowrap');
    expect(screen.getByText('TEN-1205-01').className).toContain('whitespace-nowrap');
  });

  it('gives the active status tab a real panel to control', async () => {
    setWidth(false);
    renderBills();
    await screen.findByRole('table', { name: 'Bills' });
    const tab = screen.getByRole('tab', { name: 'All' });
    const panel = screen.getByRole('tabpanel');
    expect(tab.getAttribute('aria-controls')).toBe(panel.id);
    expect(within(panel).getByRole('table')).toBeTruthy();
  });
});

function DialogHarness({ removeTriggerOnSave }: { removeTriggerOnSave?: boolean }) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  return (
    <main id="main" tabIndex={-1}>
      {saved && removeTriggerOnSave ? <p>Recorded</p> : <Button onClick={() => setOpen(true)}>Record condition</Button>}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Record condition">
          <DialogClose asChild>
            <Button>Cancel</Button>
          </DialogClose>
          <Button
            onClick={() => {
              setSaved(true);
              setOpen(false);
            }}
          >
            Save
          </Button>
        </DialogContent>
      </Dialog>
    </main>
  );
}

describe('TC-NFR-USE-001-WEB-03 dialog focus', () => {
  it('moves focus into the dialog and returns it to the button that opened it', async () => {
    render(<DialogHarness />);
    const opener = screen.getByRole('button', { name: 'Record condition' });
    opener.focus();
    fireEvent.click(opener);
    const dialog = await screen.findByRole('dialog', { name: 'Record condition' });
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Record condition' })));
  });

  it('sends focus to the page content when the opening button is gone after the write', async () => {
    render(<DialogHarness removeTriggerOnSave />);
    const opener = screen.getByRole('button', { name: 'Record condition' });
    opener.focus();
    fireEvent.click(opener);
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await screen.findByText('Recorded');
    await waitFor(() => expect(document.activeElement?.id).toBe('main'));
  });
});

describe('TC-NFR-USE-001-WEB-04 account menu', () => {
  it('is open without hiding the page from assistive technology and stays in the trigger landmark', async () => {
    render(
      <div id="root">
        <header>
          <Menu open onOpenChange={() => {}}>
            <MenuTrigger>Account menu</MenuTrigger>
            <MenuContent label="Account">
              <MenuItem onSelect={() => {}}>Sign out</MenuItem>
            </MenuContent>
          </Menu>
        </header>
        <main>
          <a href="/x">Page link</a>
        </main>
      </div>,
    );
    const menu = await screen.findByRole('menu');
    expect(document.getElementById('root')?.getAttribute('aria-hidden')).toBeNull();
    expect(menu.closest('header')).toBeTruthy();
  });
});
