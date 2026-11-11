import type { ReactNode } from 'react';
import type { CreditRefund, Statement } from '../api/types';
import { formatCentavos, formatDayOf } from '../lib/format';
import { stayCode } from '../lib/place';
import { allocationTrace } from '../lib/trace';
import { BillStatus } from './BillStatus';
import { RecordLink } from './RecordLink';
import { RefundList } from './RefundList';
import { StayText } from './StayText';
import { DateText, Money, Panel, Table, Td, Th } from './ui';
import { cx } from './ui/cx';

const KIND = { regular: 'Regular', final: 'Final' } as const;

/** Codes such as CHG-WA-UNIT break at their hyphens on a phone; keep each one on one line. */
function wholeCodes(text: string): ReactNode {
  return text.split(/([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+)/).map((part, i) =>
    i % 2 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/**
 * One statement: the total due is the single large figure; lines carry their
 * own trace; every figure is the server's (SUM-derived, ADR0020 D4).
 * Credit (contract 1.3.0, ADR0021) is shown only when present: what this
 * bill's payments carried forward and what earlier credit this bill used;
 * both are already inside the server's balance.
 * A refund owed (contract 1.4.0, ADR0022) is money the landlord owes the
 * tenant once a stay's bills and deposit are settled; it is shown apart from
 * the total due and never subtracted from it. Tenants see it here; staff see
 * it in the bill page's refund panel, where the payout is recorded, so the
 * figure is not repeated. With contract 1.5.0 a tenant also reads the stay's
 * refunds (refunds), so a paid refund stays visible with its payout date and
 * reference instead of disappearing once nothing is owed. A single owed
 * refund is not listed again under its own figure.
 * When the lines do not add up to the billed total the page says so instead
 * of presenting a total (NFR-USE-003 mismatch rule).
 * Staff see the charge and rule codes behind each utility share; tenants see
 * the share in words.
 * Contract 1.9.0 (ADR0029 D13, D14): staff see the tenant's name and the
 * property; a tenant sees the property of its own stay. The tenant's own name
 * is not repeated on its own screen (the printed statement carries both).
 * Contract 1.13.0 (ADR0033): both viewers see the property address and the
 * space of the bill's own stay (unit, room label, bed label); staff also see
 * the code of the finest level, the code used on the occupancy screens.
 * Contract 1.18.0 (ADR0038): the stay's unused credit, when there is some,
 * under the facts and apart from the totals (UnusedCredit).
 */
export function StatementView({ s, showCodes = false, viewer = 'tenant', action, refunds }: { s: Statement; showCodes?: boolean; viewer?: 'tenant' | 'staff'; action?: ReactNode; refunds?: CreditRefund[] }) {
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
        <p className="mt-6 text-md font-label">Due by <DateText date={s.dueDate} /></p>
        <div className="mt-8">
          <BillStatus value={s.status} />
        </div>
        {action ? <div className="mt-16">{action}</div> : null}
        <dl className="mt-24 grid grid-cols-[max-content_1fr] gap-x-24 gap-y-6 text-md">
          {viewer === 'staff' ? (
            <>
              <dt className="text-ink-2">Tenant</dt>
              <dd className="break-words"><RecordLink to={`/stays/${encodeURIComponent(s.tenancyCode)}`}>{s.tenantName}</RecordLink></dd>
            </>
          ) : null}
          <dt className="text-ink-2">Property</dt>
          <dd className="break-words">{s.propertyName}</dd>
          <dt className="text-ink-2">Address</dt>
          <dd className="break-words">
            {s.propertyAddressLine}
            <span className="block">{s.propertyCity}</span>
          </dd>
          <dt className="text-ink-2">Space</dt>
          <dd className="break-words">
            {viewer === 'staff' ? <RecordLink to={`/units/${encodeURIComponent(s.stay.unitCode)}`}><StayText stay={s.stay} /></RecordLink> : <StayText stay={s.stay} />}
            {viewer === 'staff' ? <span className="mt-2 block whitespace-nowrap text-sm tabular-nums text-ink-2">{stayCode(s.stay)}</span> : null}
          </dd>
          <dt className="text-ink-2">Due</dt>
          <dd>
            <DateText date={s.dueDate} />
          </dd>
          <dt className="text-ink-2">Issued</dt>
          <dd>
            <DateText date={s.issueDate} />
          </dd>
          {viewer === 'staff' ? <>
          <dt className="text-ink-2">Billing cycle</dt>
          <dd>{s.cycleCode}</dd>
          <dt className="text-ink-2">Stay</dt>
          <dd>{s.tenancyCode}</dd>
          <dt className="text-ink-2">Kind</dt>
          <dd>{KIND[s.kind]}</dd>
          </> : null}
        </dl>
        {viewer === 'tenant' ? (
          <details className="mt-16 text-sm text-ink-2">
            <summary className="cursor-pointer text-beam">Statement reference</summary>
            <dl className="mt-8 grid grid-cols-[max-content_1fr] gap-8">
              <dt>Bill</dt><dd className="break-all">{s.billNumber}</dd>
              <dt>Billing cycle</dt><dd className="break-all">{s.cycleCode}</dd>
              <dt>Stay</dt><dd>{s.tenancyCode}</dd>
              <dt>Kind</dt><dd>{KIND[s.kind]}</dd>
            </dl>
          </details>
        ) : null}
        {s.creditForwardedCentavos > 0 ? (
          <section aria-label="Credit carried forward" className="mt-24 border-t border-concrete pt-16">
            <h2 className="text-md font-label">Carried forward as credit</h2>
            <p className="mt-4 font-label"><Money centavos={s.creditForwardedCentavos} /></p>
            <p className="mt-4 text-sm text-ink-2">This part of the payment goes to credit for this stay rather than this bill. It is not an additional charge.</p>
          </section>
        ) : null}
        <UnusedCredit s={s} viewer={viewer} />
        {viewer === 'tenant' ? <TenantRefunds s={s} refunds={refunds ?? []} /> : null}
      </div>
      <div className="lg:col-span-8">
        <Panel title="Lines and totals" flush>
          <Table caption={`Lines and totals of ${s.billNumber}`}>
            <thead>
              <tr>
                <Th>Line</Th>
                <Th numeric className="w-[136px]">
                  Amount
                </Th>
              </tr>
            </thead>
            <tbody>
              {s.items.map(item => {
                const note =
                  item.kind === 'utility'
                    ? allocationTrace(item, showCodes)
                    : item.kind === 'damage'
                      ? `Damage charge, inspection ${item.inspectionCode}`
                      : item.kind === 'adjustment'
                        ? 'Adjustment'
                        : null;
                return (
                  <tr key={item.itemKey}>
                    <Td size="md">
                      {item.description}
                      {note ? <span className="mt-2 block text-sm text-ink-2">{wholeCodes(note)}</span> : null}
                    </Td>
                    <Td numeric size="md" className="align-top">
                      <Money centavos={item.amountCentavos} />
                    </Td>
                  </tr>
                );
              })}
            </tbody>
            <tbody className="border-t-2 border-concrete">
              <TotalRow label="Billed" centavos={s.billedCentavos} />
              <TotalRow
                label={s.creditForwardedCentavos ? 'Paid toward this bill' : 'Paid'}
                centavos={-(s.paidCentavos - s.creditForwardedCentavos)}
                hint={s.creditForwardedCentavos ? `${formatCentavos(s.paidCentavos)} received; ${formatCentavos(s.creditForwardedCentavos)} reserved as credit below` : undefined}
              />
              {s.depositAppliedCentavos ? <TotalRow label="Deposit applied" centavos={-s.depositAppliedCentavos} /> : null}
              {s.creditAppliedCentavos ? (
                <TotalRow label="Credit applied" centavos={-s.creditAppliedCentavos} hint="From earlier payments of this stay" />
              ) : null}
              <TotalRow label="Balance of this bill" centavos={s.balanceCentavos} strong />
              <TotalRow label="Previous balance" centavos={s.previousBalanceCentavos} hint="Unpaid balance of earlier bills of this stay, shown for the total only" />
              <TotalRow label="Total due" centavos={s.totalDueCentavos} strong last />
            </tbody>
          </Table>
        </Panel>
      </div>
    </div>
  );
}

function TotalRow({ label, centavos, strong, hint, last }: { label: string; centavos: number; strong?: boolean; hint?: string; last?: boolean }) {
  return (
    <tr>
      <Td size="md" className={cx(strong && 'font-strong', last && 'border-b-0')}>
        {label}
        {hint ? <span className="mt-2 block text-sm font-regular text-ink-2">{hint}</span> : null}
      </Td>
      <Td numeric size="md" className={cx('w-[136px] align-top', strong && 'font-strong', last && 'border-b-0')}>
        <Money centavos={centavos} />
      </Td>
    </tr>
  );
}

/**
 * Contract 1.18.0 (ADR0038 D5): the unused credit of the bill's stay at the
 * time of the read, only when there is some. It is not part of any total, so
 * it sits apart from the lines and totals, for staff and the tenant alike.
 */
function UnusedCredit({ s, viewer }: { s: Statement; viewer: 'tenant' | 'staff' }) {
  if (s.creditBalanceCentavos <= 0) return null;
  return (
    <section aria-labelledby="unused-credit" className="mt-24 border-t border-concrete pt-16">
      {/* h2: it comes before the Lines and totals panel heading (h2), straight under the page h1. */}
      <h2 id="unused-credit" className="font-text text-sm font-regular text-ink-2 [font-variation-settings:normal]">
        Unused credit on this stay
      </h2>
      <p className="mt-2 text-lg font-strong tabular-nums text-ink">{formatCentavos(s.creditBalanceCentavos)}</p>
      <p className="mt-4 text-sm text-ink-2">
        {viewer === 'tenant'
          ? 'Paid above your bills and not yet used by a later bill or refunded to you. It is not part of the total due.'
          : "Paid above this stay's bills and not yet used by a later bill or refunded. It is not part of the total due."}
      </p>
    </section>
  );
}

/**
 * The tenant's refund section: an owed figure is the focus while anything is
 * owed; once a single refund is paid its figure stays, with the payout day and
 * reference; several refunds are listed. A single owed refund is not listed
 * again under its own figure.
 */
function TenantRefunds({ s, refunds }: { s: Statement; refunds: CreditRefund[] }) {
  const owed = s.creditRefundOwedCentavos;
  if (owed === 0 && refunds.length === 0) return null;
  const onePaid = owed === 0 && refunds.length === 1 ? refunds[0] : null;
  const heading = owed > 0 ? 'Refund owed to you' : refunds.length > 1 ? 'Refunds paid to you' : 'Refund paid to you';
  const listed = refunds.length > 1 || (owed > 0 && refunds.some(r => r.status === 'paid'));
  return (
    <section aria-labelledby="refund-owed" className="mt-24 border-t border-concrete pt-16">
      <h3 id="refund-owed" className="font-text text-sm font-regular text-ink-2 [font-variation-settings:normal]">
        {heading}
      </h3>
      {owed > 0 || onePaid ? <p className="mt-2 text-lg font-strong tabular-nums text-ink">{formatCentavos(owed > 0 ? owed : (onePaid as CreditRefund).amountCentavos)}</p> : null}
      {onePaid ? (
        <p className="mt-2 text-md">
          Paid {onePaid.paidAt ? formatDayOf(onePaid.paidAt) : null}
          <span className="mt-2 block text-sm text-ink-2">
            Reference <span className="whitespace-nowrap">{onePaid.transactionReference}</span>
          </span>
        </p>
      ) : null}
      <p className="mt-4 text-sm text-ink-2">
        {owed > 0
          ? "Credit left after this stay's bills and deposit were settled. The landlord pays it back to you; it is not part of the total due."
          : "Credit left after this stay's bills and deposit were settled, paid back to you. It is not part of the total due."}
      </p>
      {listed ? (
        <div className="mt-12">
          <RefundList refunds={refunds} caption={`Credit refunds of ${s.tenancyCode}`} />
        </div>
      ) : null}
    </section>
  );
}
