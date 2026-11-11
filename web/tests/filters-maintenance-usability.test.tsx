// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InspectionsPage } from '../src/pages/Inspections';
import { MaintenanceSchedulesPage, MaintenanceTasksPage } from '../src/pages/Maintenance';
import { polyfillRadix } from './helpers-ui';

vi.mock('../src/api/queries', async original => ({ ...await original<typeof import('../src/api/queries')>(), useProperties: () => ({data:[]}), useInspections: () => ({data:[]}) }));
vi.mock('../src/api/asset-names', () => ({useAssetNames: () => ({data:new Map([['ASSET-ONE','Bedroom air conditioner']])})}));
vi.mock('../src/api/maintenance', async original => ({ ...await original<typeof import('../src/api/maintenance')>(), useMaintenanceSchedules: () => ({data:[]}), useMaintenanceTaskList: () => ({data:[
  {taskCode:'TASK-NEXT',assetCode:'ASSET-ONE',scheduleCode:null,dueDate:'2099-01-01',status:'pending',overdue:false},
  {taskCode:'TASK-LATE',assetCode:'ASSET-ONE',scheduleCode:null,dueDate:'2020-01-01',status:'pending',overdue:true},
]}) }));
afterEach(() => vi.unstubAllGlobals());
beforeEach(() => polyfillRadix());
function open(path: string, element: React.ReactElement) {
  const router=createMemoryRouter([{path:'*',element}],{initialEntries:[path]});
  render(<QueryClientProvider client={new QueryClient()}><RouterProvider router={router}/></QueryClientProvider>);
  return router;
}
describe('TC-FR-012-WEB-07 immediate filters and URL synchronization', () => {
  it('applies a code on blur, follows URL navigation and clears every filter', async () => {
    const router=open('/inspections',<InspectionsPage/>);
    fireEvent.change(screen.getByLabelText('Stay code'),{target:{value:' ten-one '}});
    fireEvent.blur(screen.getByLabelText('Stay code'));
    await waitFor(()=>expect(router.state.location.search).toBe('?tenancyCode=TEN-ONE'));
    await router.navigate('/inspections?assetCode=ASSET-TWO');
    await waitFor(()=>expect((screen.getByLabelText('Asset code') as HTMLInputElement).value).toBe('ASSET-TWO'));
    expect((screen.getByLabelText('Stay code') as HTMLInputElement).value).toBe('');
    fireEvent.click(within(screen.getByRole('form', {name:'Filter inspections'})).getByRole('button',{name:'Clear filters'}));
    await waitFor(()=>expect(router.state.location.search).toBe(''));
    expect((screen.getByLabelText('Asset code') as HTMLInputElement).value).toBe('');
    expect(screen.queryByRole('button',{name:'Apply filters'})).toBeNull();
  });
  it('applies a typed code on Enter even with multiple text fields', async () => {
    const router=open('/inspections',<InspectionsPage/>);
    fireEvent.change(screen.getByLabelText('Stay code'),{target:{value:'TEN-ENTER'}});
    fireEvent.keyDown(screen.getByLabelText('Stay code'),{key:'Enter'});
    await waitFor(()=>expect(router.state.location.search).toBe('?tenancyCode=TEN-ENTER'));
  });
  it('retains a malformed draft without placing it in the URL', async () => {
    const router=open('/inspections',<InspectionsPage/>);
    fireEvent.change(screen.getByLabelText('Asset code'),{target:{value:'not a code'}});
    fireEvent.blur(screen.getByLabelText('Asset code'));
    expect(await screen.findByText(/Enter the code as it is printed/)).toBeTruthy();
    expect(router.state.location.search).toBe('');
  });
});
describe('TC-FR-014-WEB-13 phone maintenance actions and names', () => {
  it('clears the Show choice as well as property and asset drafts', async () => {
    const router=open('/maintenance?show=done&assetCode=ASSET-ONE',<MaintenanceTasksPage/>);
    fireEvent.click(within(screen.getByRole('form',{name:'Filter maintenance tasks'})).getByRole('button',{name:'Clear filters'}));
    await waitFor(()=>expect(router.state.location.search).toBe(''));
    expect((screen.getByLabelText('Asset code') as HTMLInputElement).value).toBe('');
    expect(screen.getByRole('combobox',{name:'Show'}).textContent).toContain('Pending');
  });
  it('puts overdue tasks first and exposes corrections through an accessible More menu', async () => {
    vi.stubGlobal('matchMedia',()=>({matches:true,addEventListener(){},removeEventListener(){}}));
    open('/maintenance',<MaintenanceTasksPage/>);
    const rows=within(screen.getByRole('list',{name:'Maintenance tasks'})).getAllByRole('listitem');
    expect(rows[0].textContent).toContain('TASK-LATE');
    expect(rows[0].textContent).toContain('Bedroom air conditioner');
    expect(rows[0].textContent).toMatch(/\d+ days late/);
    expect(within(rows[0]).queryByRole('button',{name:'Edit due date of TASK-LATE'})).toBeNull();
    const user=userEvent.setup();
    await user.click(within(rows[0]).getByRole('button',{name:'More actions for TASK-LATE'}));
    expect(screen.getByRole('menuitem',{name:'Edit due date'})).toBeTruthy();
    await user.click(screen.getByRole('menuitem',{name:'Cancel task'}));
    expect(await screen.findByRole('dialog',{name:'Cancel task'})).toBeTruthy();
  });
});


describe('TC-FR-012-WEB-07 and TC-FR-014-WEB-13 unchanged filters preserve history', () => {
  it.each([
    ['/inspections', <InspectionsPage/>],
    ['/maintenance?show=all', <MaintenanceTasksPage/>],
    ['/maintenance/schedules', <MaintenanceSchedulesPage/>],
  ])('does not navigate on unchanged blur or Enter followed by blur on %s', async (path, element) => {
    const router = open(path, element);
    const original = router.state.location;
    const input = screen.getByLabelText('Asset code');
    fireEvent.focus(input);
    fireEvent.blur(input);
    expect(router.state.location.key).toBe(original.key);
    fireEvent.change(input, {target:{value:' asset-one '}});
    fireEvent.keyDown(input, {key:'Enter'});
    await waitFor(() => expect(router.state.location.search).toContain('assetCode=ASSET-ONE'));
    await waitFor(() => expect((input as HTMLInputElement).value).toBe('ASSET-ONE'));
    const applied = router.state.location;
    fireEvent.blur(input);
    expect(router.state.location.key).toBe(applied.key);
    await router.navigate(-1);
    await waitFor(() => expect(router.state.location.search).toBe(original.search));
    await waitFor(() => expect((input as HTMLInputElement).value).toBe(''));
    await router.navigate(1);
    await waitFor(() => expect(router.state.location.search).toBe(applied.search));
    await waitFor(() => expect((input as HTMLInputElement).value).toBe('ASSET-ONE'));
  });
});
