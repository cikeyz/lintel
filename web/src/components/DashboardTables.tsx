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
import { Link } from 'react-router';
import type { Dashboard, Inspection, MaintenanceTask } from '../api/types';
import { INSPECTION_KIND } from '../lib/care';
import { formatDate, formatDayOf } from '../lib/format';
import { DateText, Money, RowList, Table, Td, Th, Tr } from './ui';

import { lastDayOf } from '../lib/dashboard';
const enc = encodeURIComponent;

type Cycle = NonNullable<Dashboard['billing']['latestCycle']>;

/** ADR0030 D6: the latest posted cycle as one row; billed and collected are the server's sums. */
export function LatestRun({ cycle, narrow }: { cycle: Cycle; narrow: boolean }) {
  const period = `${formatDate(cycle.periodStart)} to ${formatDate(lastDayOf(cycle.periodEnd))}`;
  if (narrow) {
    return (
      <RowList
        label="Latest billing run"
        items={[
          {
            key: cycle.cycleCode,
            title: <span className="break-all">{cycle.cycleCode}</span>,
            facts: [
              ['Period', period],
              ['Due', <DateText date={cycle.dueDate} />],
              ['Bills', String(cycle.bills)],
              ['Billed', <Money centavos={cycle.billedCentavos} />],
              ['Collected', <Money centavos={cycle.collectedCentavos} />],
              ['Net balance', <Money centavos={cycle.billedCentavos - cycle.collectedCentavos} />],
            ],
          },
        ]}
      />
    );
  }
  return (
    <Table caption="Latest billing run">
      <thead>
        <tr>
          <Th>Cycle</Th>
          <Th className="w-[128px]">Due</Th>
          <Th numeric className="w-[72px]">Bills</Th>
          <Th numeric className="w-[136px]">Billed</Th>
          <Th numeric>Collected</Th>
          <Th numeric>Net balance</Th>
        </tr>
      </thead>
      <tbody>
        <Tr>
          <Td>
            <span className="block whitespace-nowrap">{cycle.cycleCode}</span>
            <span className="block whitespace-nowrap text-xs text-ink-2">{period}</span>
          </Td>
          <Td>
            <DateText date={cycle.dueDate} />
          </Td>
          <Td numeric>{cycle.bills}</Td>
          <Td numeric>
            <Money centavos={cycle.billedCentavos} />
          </Td>
          <Td numeric>
            <Money centavos={cycle.collectedCentavos} />
          </Td>
          <Td numeric><Money centavos={cycle.billedCentavos - cycle.collectedCentavos} /></Td>
        </Tr>
      </tbody>
    </Table>
  );
}

export function PendingInspections({ rows, narrow, names }: { rows: Inspection[]; narrow: boolean; names?: Map<string, string> }) {
  if (narrow) {
    return (
      <RowList
        label="Inspections to perform"
        items={rows.map(i => ({
          key: i.inspectionCode,
          title: (
            <Link to={`/inspections/${enc(i.inspectionCode)}`} className="lt-link break-all">
              {i.inspectionCode}
            </Link>
          ),
          facts: [
            ['Kind', INSPECTION_KIND[i.kind]],
            ['Tenant', <Link to={`/stays/${enc(i.tenancyCode)}`} className="lt-link">{names?.get(i.tenancyCode) ?? i.tenancyCode}</Link>],
            ['Requested', formatDayOf(i.requestedAt)],
          ],
        }))}
      />
    );
  }
  return (
    <Table caption="Inspections to perform">
      <thead>
        <tr>
          <Th>Inspection</Th>
          <Th className="w-[112px]">Kind</Th>
          <Th className="w-[136px]">Stay</Th>
          <Th className="w-[128px]">Requested</Th>
        </tr>
      </thead>
      <tbody>
        {rows.map(i => (
          <Tr key={i.inspectionCode} interactive>
            <Td>
              <Link to={`/inspections/${enc(i.inspectionCode)}`} className="lt-link whitespace-nowrap">
                {i.inspectionCode}
              </Link>
            </Td>
            <Td>{INSPECTION_KIND[i.kind]}</Td>
            <Td><Link to={`/stays/${enc(i.tenancyCode)}`} className="lt-link">{names?.get(i.tenancyCode) ?? i.tenancyCode}</Link></Td>
            <Td className="whitespace-nowrap tabular-nums">{formatDayOf(i.requestedAt)}</Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}

export function PendingTasks({ rows, narrow, names, link }: { rows: MaintenanceTask[]; narrow: boolean; names?: Map<string, string>; link(task: MaintenanceTask): string }) {
  // Due first: the server's derived overdue flag decides the colored word, never a badge column.
  const sorted = [...rows].sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.taskCode.localeCompare(b.taskCode));
  const due = (t: MaintenanceTask) => (t.overdue ? <span className="font-label text-amber-ink">Overdue</span> : 'Pending');
  if (narrow) {
    return (
      <RowList
        label="Maintenance tasks"
        items={sorted.map(t => ({
          key: t.taskCode,
          title: (
            <Link to={link(t)} className="lt-link break-all">
              {t.taskCode}
            </Link>
          ),
          facts: [
            ['Asset', <span className="break-all">{t.assetCode}</span>],
            ['Due', <DateText date={t.dueDate} />],
            ['Status', due(t)],
          ],
        }))}
      />
    );
  }
  return (
    <Table caption="Pending maintenance tasks">
      <thead>
        <tr>
          <Th className="w-[200px]">Task</Th>
          <Th>Asset</Th>
          <Th className="w-[128px]">Due</Th>
          <Th className="w-[112px]">Status</Th>
        </tr>
      </thead>
      <tbody>
        {sorted.map(t => (
          <Tr key={t.taskCode} interactive>
            <Td className="whitespace-nowrap">
              <Link to={link(t)} className="lt-link">
                {names?.get(t.assetCode) ?? t.assetCode}<span className="block text-xs font-regular text-ink-2">{t.taskCode}</span>
              </Link>
            </Td>
            <Td className="whitespace-nowrap">{t.assetCode}</Td>
            <Td>
              <DateText date={t.dueDate} />
            </Td>
            <Td>{due(t)}</Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}
