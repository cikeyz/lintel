import type { Statement } from '../api/types';
import { allocationTrace } from '../lib/trace';
import { formatCentavos } from '../lib/format';
import { BillStatus } from './BillStatus';
import { DateText, Money, Panel, Table, Td, Th } from './ui';

const KIND = { regular: 'Regular', final: 'Final' } as const;
const LINE = { rent: 'Rent', utility: 'Utility', damage: 'Damage', adjustment: 'Adjustment' } as const;

/**
 * One statement: the total due is the single large figure; lines carry their
 * own trace; every figure is the server's (SUM-derived, ADR0020 D4).
 * When the lines do not add up to the billed total the page says so instead
 * of presenting a total (NFR-USE-003 mismatch rule).
 */
export function StatementView({ s }: { s: Statement }) {
  const lineSum = s.items.reduce((n, i) => n + i.amountCentavos, 0);
  const mismatch = lineSum !== s.billedCentavos;
  return (
    <div className="grid grid-cols-1 gap-24 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <p className="text-sm text-ink-2">Total due</p>
        {mismatch ? (
          <p role="alert" className="mt-4 text-md font-strong text-danger">
            The lines add up to {formatCentavos(lineSum)} but the bill says {formatCentavos(s.billedCentavos)}. Do not rely on or print this statement; tell the administrator.
          </p>
        ) : (
          <p className="lt-display mt-2 text-2xl font-heavy tabular-nums text-ink">{formatCentavos(s.totalDueCentavos)}</p>
        )}
        <div className="mt-8">
          <BillStatus value={s.status} />
        </div>
        <dl className="mt-24 grid grid-cols-[max-content_1fr] gap-x-24 gap-y-6 text-md">
          <dt className="text-ink-2">Due</dt>
          <dd>
            <DateText date={s.dueDate} />
          </dd>
          <dt className="text-ink-2">Issued</dt>
          <dd>
            <DateText date={s.issueDate} />
          </dd>
          <dt className="text-ink-2">Billing cycle</dt>
          <dd>{s.cycleCode}</dd>
          <dt className="text-ink-2">Stay</dt>
          <dd>{s.tenancyCode}</dd>
          <dt className="text-ink-2">Kind</dt>
          <dd>{KIND[s.kind]}</dd>
        </dl>
      </div>
      <div className="flex flex-col gap-24 lg:col-span-8">
        <Panel title="Lines" flush>
          <Table caption={`Lines of ${s.billNumber}`}>
            <thead>
              <tr>
                <Th>Line</Th>
                <Th numeric className="w-[136px]">Amount</Th>
              </tr>
            </thead>
            <tbody>
              {s.items.map(item => (
                <tr key={item.itemKey}>
                  <Td>
                    <span className="block text-md text-ink">{item.description}</span>
                    <span className="mt-2 block text-sm text-ink-2">
                      {item.kind === 'utility'
                        ? allocationTrace(item)
                        : item.kind === 'damage'
                          ? `${LINE.damage}, inspection ${item.inspectionCode}`
                          : LINE[item.kind]}
                    </span>
                  </Td>
                  <Td numeric className="align-top text-md">
                    <Money centavos={item.amountCentavos} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Panel>
        <Panel title="Totals" flush>
          <Table caption={`Totals of ${s.billNumber}`}>
            <tbody>
              <TotalRow label="Billed" centavos={s.billedCentavos} />
              <TotalRow label="Paid" centavos={-s.paidCentavos} />
              {s.depositAppliedCentavos ? <TotalRow label="Deposit applied" centavos={-s.depositAppliedCentavos} /> : null}
              <TotalRow label="Balance of this bill" centavos={s.balanceCentavos} strong />
              <TotalRow label="Previous balance" centavos={s.previousBalanceCentavos} hint="Unpaid balance of earlier bills of this stay, shown for the total only" />
              <TotalRow label="Total due" centavos={s.totalDueCentavos} strong />
            </tbody>
          </Table>
        </Panel>
      </div>
    </div>
  );
}

function TotalRow({ label, centavos, strong, hint }: { label: string; centavos: number; strong?: boolean; hint?: string }) {
  return (
    <tr>
      <Td className={strong ? 'font-strong text-md' : 'text-md'}>
        {label}
        {hint ? <span className="mt-2 block text-sm font-regular text-ink-2">{hint}</span> : null}
      </Td>
      <Td numeric className={strong ? 'w-[136px] align-top font-strong text-md' : 'w-[136px] align-top text-md'}>
        <Money centavos={centavos} />
      </Td>
    </tr>
  );
}
