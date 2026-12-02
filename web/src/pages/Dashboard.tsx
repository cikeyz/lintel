import { useTenancyNames } from '../api/tenancy-names';
import { useAssetNames } from '../api/asset-names';
import { LatestRun, PendingInspections, PendingTasks } from '../components/DashboardTables';
export { lastDayOf } from '../lib/dashboard';
// Staff property dashboard (FR-016 basic dashboards; page-map.md "Reports").
// One sentence about the property (places free, money still owed), then the
// three figures that decide the next action (overdue bills: every bill past
// its due date with money still owed, partly paid or not, ADR0030 D5; inspections to
// perform, maintenance tasks pending), then tables (the latest billing run,
// inspections, maintenance tasks, occupancy).
// Every figure is the server's: GET /v1/dashboard/summary for the counts,
// per-unit occupancy and the ADR0030 billing figures (contract 1.10.0),
// GET /v1/inspections and GET /v1/maintenance-tasks
// (propertyCode) for the rows behind the counts. No stat banner
// (design-language.md, Plan review 3). The pending maintenance tasks link to
// the maintenance task list, where Complete lives: the dashboard keeps one
// filled action (the inspection), and the complete write, its confirmation
// and its refusals stay on one screen.
import { Link, useSearchParams } from 'react-router';
import type { ApiProblem } from '../api/client';
import { useDashboard, useInspections, useMaintenanceTasks, useProperties } from '../api/queries';
import type { Dashboard } from '../api/types';
import { CapacityMeter } from '../components/CapacityMeter';
import { EmptyState, Loading, Money, Panel, ProblemNotice, RowList, Select, Table, Td, Th, Tr, buttonClass } from '../components/ui';
import { formatCentavos, plural } from '../lib/format';
import { useNarrow } from '../lib/media';
import { PageHeader } from '../shell/PageHeader';

const enc = encodeURIComponent;

/** The header sentence: where the property stands, in words built from the summary numbers. */
export function dashboardSentence(d: Dashboard): string {
  const capacity = d.occupancy.reduce((n, u) => n + u.capacity, 0);
  const taken = d.occupancy.reduce((n, u) => n + u.occupants, 0);
  const free = Math.max(capacity - taken, 0);
  const units = plural(d.occupancy.length, 'unit');
  const places =
    capacity === 0
      ? `No places are set up yet across ${units}.`
      : free === 0
        ? `Every one of the ${plural(capacity, 'place')} across ${units} is taken.`
        : `${free} of ${plural(capacity, 'place')} ${free === 1 ? 'is' : 'are'} free across ${units}.`;
  const restricted = d.restrictedSpaces ? ` ${plural(d.restrictedSpaces, 'room or bed is', 'rooms or beds are')} restricted.` : '';
  return places + restricted;
}

/** ADR0030 D4: the money still owed on the property's bills, in words; the amount and count are the server's. */
export function billingSentence(b: Dashboard['billing']): string {
  if (b.outstandingBills === 0) return 'Nothing is owed on this property\'s bills.';
  return `${formatCentavos(b.outstandingCentavos)} is still owed on ${plural(b.outstandingBills, 'bill')}.`;
}

export function DashboardPage() {
  const [params, setParams] = useSearchParams();
  const properties = useProperties();
  const selected = params.get('property') ?? properties.data?.[0]?.propertyCode;
  const summary = useDashboard(selected);
  const inspections = useInspections({ propertyCode: selected }, !!selected);
  const tasks = useMaintenanceTasks(selected);
  const narrow = useNarrow();
  const assets = useAssetNames();
  const names = useTenancyNames();
  const property = properties.data?.find(p => p.propertyCode === selected);
  const error = (properties.error ?? summary.error) as ApiProblem | null;

  const picker =
    properties.data && properties.data.length > 1 ? (
      <Select
        label="Property"
        hideLabel
        value={selected ?? ''}
        onChange={v => setParams({ property: v })}
        options={properties.data.map(p => ({ value: p.propertyCode, label: p.propertyName }))}
      />
    ) : null;

  if (properties.data && properties.data.length === 0) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <Panel flush>
          <EmptyState title="No properties in your access" body="The dashboard appears once your account holds a property grant. Ask an administrator for one." />
        </Panel>
      </>
    );
  }
  if (error) {
    return (
      <>
        <PageHeader title="Dashboard" actions={picker} />
        <ProblemNotice problem={error} action={<Link to="/properties" className="lt-link">Go to properties</Link>} />
      </>
    );
  }
  if (!summary.data || !property) return <Loading label="Loading dashboard" />;

  const d = summary.data;
  const pending = (inspections.data ?? []).filter(i => i.status === 'pending');
  const openTasks = (tasks.data ?? []).filter(t => t.status === 'pending');
  const overdue = openTasks.filter(t => t.overdue).length;
  const inspectionsLink = `/inspections?propertyCode=${enc(d.propertyCode)}`;
  const tasksLink = `/maintenance?propertyCode=${enc(d.propertyCode)}`;
  const overdueLink = `/bills?pastDue=true&propertyCode=${enc(d.propertyCode)}`;
  const next = d.pendingInspections === 1 && pending.length === 1 ? pending[0] : undefined;

  return (
    <>
      <PageHeader title={property.propertyName} summary={`${dashboardSentence(d)} ${billingSentence(d.billing)}`} actions={picker} />
      <div className="grid grid-cols-1 gap-24 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Panel title="Waiting on you">
            <ul className="flex flex-col gap-12">
              <li className="flex items-start gap-14 rounded-control border border-concrete/80 bg-plaster/60 p-14">
                <p className="lt-display flex h-36 w-36 shrink-0 items-center justify-center rounded-control border border-concrete bg-beam-tint/65 text-lg font-heavy tabular-nums text-beam">{d.billing.overdueBills}</p>
                <div className="min-w-0 pt-2 text-md text-ink">
                  {d.billing.overdueBills === 1 ? 'past-due bill' : 'past-due bills'}
                  {d.billing.overdueBills > 0 ? (
                    <>
                      <span className="mt-2 block text-sm font-label text-amber-ink">
                        <Money centavos={d.billing.overdueCentavos} /> still owed
                      </span>
                      <div className="mt-10">
                        {/* Payments are recorded on each bill; the list opens on this property's past-due bills (ADR0030 D12), the same bills as the figure. */}
                        <Link to={overdueLink} className={buttonClass('secondary', 'sm')}>
                          Go to past-due bills
                        </Link>
                      </div>
                    </>
                  ) : (
                    <span className="mt-2 block text-sm text-ink-2">A bill appears here when its due date passes with money still owed on it.</span>
                  )}
                </div>
              </li>
              <li className="flex items-start gap-14 rounded-control border border-concrete/80 bg-plaster/60 p-14">
                <p className="lt-display flex h-36 w-36 shrink-0 items-center justify-center rounded-control border border-concrete bg-beam-tint/65 text-lg font-heavy tabular-nums text-beam">{d.pendingInspections}</p>
                <div className="min-w-0 pt-2 text-md text-ink">
                  {d.pendingInspections === 1 ? 'inspection to perform' : 'inspections to perform'}
                  {d.pendingInspections > 0 ? (
                    <div className="mt-10">
                      {/* One pending inspection: go straight to it; several: the property's inspection list. */}
                      <Link to={next ? `/inspections/${enc(next.inspectionCode)}` : inspectionsLink} className={buttonClass('primary', 'sm')}>
                        {next ? 'Perform the inspection' : 'Go to inspections'}
                      </Link>
                    </div>
                  ) : (
                    <span className="mt-2 block text-sm text-ink-2">Move-in and move-out inspections appear here when a stay starts or ends.</span>
                  )}
                </div>
              </li>
              <li className="flex items-start gap-14 rounded-control border border-concrete/80 bg-plaster/60 p-14">
                <p className="lt-display flex h-36 w-36 shrink-0 items-center justify-center rounded-control border border-concrete bg-beam-tint/65 text-lg font-heavy tabular-nums text-beam">{d.pendingMaintenanceTasks}</p>
                <div className="min-w-0 pt-2 text-md text-ink">
                  {d.pendingMaintenanceTasks === 1 ? 'maintenance task pending' : 'maintenance tasks pending'}
                  {tasks.data && overdue > 0 ? <span className="mt-2 block text-sm font-label text-amber-ink">{plural(overdue, 'is', 'are')} past the due date</span> : null}
                  {d.pendingMaintenanceTasks > 0 ? (
                    <div className="mt-10">
                      {/* Complete lives on the task list: one write, one confirmation, one place for its refusals. */}
                      <Link to={tasksLink} className={buttonClass('secondary', 'sm')}>
                        Go to maintenance tasks
                      </Link>
                    </div>
                  ) : (
                    <span className="mt-2 block text-sm text-ink-2">Tasks appear here when a maintenance schedule generates them.</span>
                  )}
                </div>
              </li>
            </ul>
          </Panel>
        </div>
        <div className="flex flex-col gap-24 lg:col-span-8">
          <Panel title="Latest billing run" flush aside={<Link to="/bills" className="lt-link text-sm">All bills</Link>}>
            {d.billing.latestCycle ? (
              <LatestRun cycle={d.billing.latestCycle} narrow={narrow} />
            ) : (
              <EmptyState title="No billing cycle is posted yet" body="The billed and collected amounts appear here once a billing run posts a cycle for this property." />
            )}
          </Panel>
          {(!inspections.data || pending.length > 0) ? <Panel title="Inspections to perform" flush aside={<Link to={inspectionsLink} className="lt-link text-sm">All inspections</Link>}>
            {inspections.isPending ? <Loading label="Loading inspections" /> : null}
            {inspections.error ? (
              <div className="p-16">
                <ProblemNotice problem={inspections.error as ApiProblem} />
              </div>
            ) : null}
            {inspections.data && pending.length === 0 ? (
              <EmptyState title="No inspection is waiting" body="A move-in or move-out inspection appears here when a stay starts or ends at this property." />
            ) : null}
            {pending.length > 0 ? <PendingInspections rows={pending} narrow={narrow} names={names} /> : null}
          </Panel> : null}
        </div>
      </div>
      <div className="mt-24">
        <Panel title="Maintenance tasks" flush aside={<Link to={tasksLink} className="lt-link text-sm">All maintenance tasks</Link>}>
          {tasks.isPending ? <Loading label="Loading maintenance tasks" /> : null}
          {tasks.error ? (
            <div className="p-16">
              <ProblemNotice problem={tasks.error as ApiProblem} />
            </div>
          ) : null}
          {tasks.data && openTasks.length === 0 ? (
            <EmptyState title="No maintenance task is pending" body="Tasks appear here when a maintenance schedule generates them for this property's assets." />
          ) : null}
          {openTasks.length > 0 ? <PendingTasks rows={openTasks} narrow={narrow} names={assets.data} link={t => `${tasksLink}&assetCode=${enc(t.assetCode)}`} /> : null}
        </Panel>
      </div>
      <div className="mt-24">
        <Panel
          title="Occupancy by unit"
          flush
          aside={
            <Link to={`/occupancy?property=${enc(d.propertyCode)}`} className="lt-link text-sm">
              Room occupancy
            </Link>
          }
        >
          {d.occupancy.length === 0 ? (
            <EmptyState title="No units in this property" body="Units appear here once they are added to the property." />
          ) : narrow ? (
            <RowList
              label={`Occupancy by unit of ${property.propertyName}`}
              items={d.occupancy.map(u => ({
                key: u.unitCode,
                title: (
                  <Link to={`/units/${enc(u.unitCode)}`} className="lt-link">
                    {u.unitCode}
                  </Link>
                ),
                facts: [
                  ['Taken', `${u.occupants} of ${u.capacity}`],
                  ['Free', String(Math.max(u.capacity - u.occupants, 0))],
                ],
              }))}
            />
          ) : (
            <Table caption={`Occupancy by unit of ${property.propertyName}`}>
              <thead>
                <tr>
                  <Th className="w-[160px]">Unit</Th>
                  <Th numeric className="w-[104px]">Capacity</Th>
                  <Th numeric className="w-[104px]">Occupants</Th>
                  <Th numeric className="w-[88px]">Free</Th>
                  <Th className="pl-24">Places</Th>
                </tr>
              </thead>
              <tbody>
                {d.occupancy.map(u => (
                  <Tr key={u.unitCode} interactive>
                    <Td>
                      <Link to={`/units/${enc(u.unitCode)}`} className="lt-link">
                        {u.unitCode}
                      </Link>
                    </Td>
                    <Td numeric>{u.capacity}</Td>
                    <Td numeric>{u.occupants}</Td>
                    <Td numeric>{Math.max(u.capacity - u.occupants, 0)}</Td>
                    <Td className="pl-24">
                      <CapacityMeter capacity={u.capacity} occupants={u.occupants} />
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </Panel>
      </div>
    </>
  );
}
