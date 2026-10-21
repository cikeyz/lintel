// Printable tenant statement and payment receipt (FR-005 statement; FR-003
// payment; page-map.md "Statements / payment / deposit"). Print pages sit
// outside the app shell so the paper carries only the document. The brand
// area is the plain "lintel" wordmark in text: the logo is not chosen yet
// (docs/06-brand/identity/README.md), so no mark is drawn. Money is PHP with
// tabular figures; dates are on the Asia/Manila clock. Every figure is the
// server's (GET /v1/bills/{id} or GET /v1/statements/{id}, GET /v1/payments).
// Contract 1.9.0 (ADR0029): the statement prints the tenant's name and the
// property for staff and tenant alike; the staff receipt adds both names, the
// OR number and the payment method, "Not recorded" when the payment has none.
// Contract 1.13.0 (ADR0033): the printed statement also carries the property
// address and the space of the bill's own stay, for staff and tenant alike, so
// the paper identifies the place on its own.
// Contract 1.14.0 (ADR0034): the receipt is an acknowledgement receipt, not a
// BIR official receipt or invoice, and says so on the paper (D7, D8). Staff
// print it from the bill; a tenant prints its own from /payments (D9), read
// from its own GET /v1/payments?billId and GET /v1/statements/{id}.
import '../styles/print.css';
import type { ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import type { ApiProblem } from '../api/client';
import { useBill, usePayments, useStatement } from '../api/queries';
import type { Payment, Statement } from '../api/types';
import { BillStatus } from '../components/BillStatus';
import { StayText } from '../components/StayText';
import { Button, Loading, Money, ProblemNotice, Select } from '../components/ui';
import { cx } from '../components/ui/cx';
import { formatCentavos, formatDate, formatDateTime } from '../lib/format';
import { methodText, officialReceiptText } from '../lib/payment';
import { addressText } from '../lib/place';
import { allocationTrace } from '../lib/trace';

const KIND = { regular: 'Regular', final: 'Final' } as const;

/** Plain wordmark in text: the brand area stays neutral until a logo is chosen. */
export function PrintWordmark({ small = false }: { small?: boolean }) {
  return <p className={cx('lt-display font-heavy leading-none text-ink', small ? 'text-lg' : 'text-xl')}>lintel</p>;
}

function printedAt(): string {
  return `Printed ${formatDateTime(new Date().toISOString())}, Asia/Manila time.`;
}

/** Screen-only toolbar above the paper: the way back, the paper choice and the one Print action. */
function PrintFrame({ back, children, canPrint, paper }: { back: { to: string; label: string }; children: ReactNode; canPrint: boolean; paper?: ReactNode }) {
  return (
    <div className="lt-print-root min-h-screen px-16 py-16 lg:px-24">
      {/* A landmark of its own, so the way back and the paper choice are not loose content outside main (axe region). */}
      <header className="lt-no-print mb-16 flex max-w-[210mm] flex-wrap items-center justify-between gap-12">
        <Link to={back.to} className="lt-link">
          {back.label}
        </Link>
        <div className="flex items-center gap-12">
          {paper}
          {canPrint ? (
            <Button variant="primary" onClick={() => window.print()}>
              Print
            </Button>
          ) : null}
        </div>
      </header>
      <main id="main">{children}</main>
    </div>
  );
}

/**
 * A print page that has no paper to show (a refusal, an unknown reference) still sits outside the
 * app shell, so it carries its own main landmark, as every shell screen does; otherwise its heading
 * and the way back are loose content outside any landmark (axe landmark-one-main, region).
 */
function PrintMessage({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="px-16 py-24 lg:px-24">
      {children}
    </main>
  );
}

function failure(problem: ApiProblem, back: { to: string; label: string }, what: string, notFoundCopy?: string) {
  const copy = problem.code === 'NOT_FOUND' ? notFoundCopy : undefined;
  return (
    <PrintMessage>
      <h1 className="mb-16 text-ink">{problem.code === 'NOT_FOUND' ? `${what} not found` : what}</h1>
      <ProblemNotice problem={problem} copy={copy} action={<Link to={back.to} className="lt-link">{back.label}</Link>} />
    </PrintMessage>
  );
}

/** Staff: /bills/:billNumber/print. Tenant: /statements/:billNumber/print (own statements only, server scoped). */
export function StatementPrintPage({ viewer }: { viewer: 'staff' | 'tenant' }) {
  const { billNumber = '' } = useParams();
  const staff = useBill(viewer === 'staff' ? billNumber : '');
  const tenant = useStatement(viewer === 'tenant' ? billNumber : '');
  const q = viewer === 'staff' ? staff : tenant;
  const base = viewer === 'staff' ? '/bills' : '/statements';
  const back = { to: `${base}/${encodeURIComponent(billNumber)}`, label: viewer === 'staff' ? 'Back to bill' : 'Back to statement' };
  if (q.error) return failure(q.error as ApiProblem, { to: base, label: viewer === 'staff' ? 'Back to bills' : 'Back to statements' }, 'Statement');
  if (!q.data) return <Loading label="Loading statement" />;
  const s = q.data;
  const lineSum = s.items.reduce((n, i) => n + i.amountCentavos, 0);
  const mismatch = lineSum !== s.billedCentavos;
  return (
    <PrintFrame back={back} canPrint={!mismatch}>
      <article aria-label={`Statement ${s.billNumber}`} className="lt-sheet lt-sheet-a4">
        <PrintedStatement s={s} showCodes={viewer === 'staff'} mismatch={mismatch} lineSum={lineSum} />
      </article>
    </PrintFrame>
  );
}

function PrintedStatement({ s, showCodes, mismatch, lineSum }: { s: Statement; showCodes: boolean; mismatch: boolean; lineSum: number }) {
  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-16 border-b-2 border-ink pb-12">
        <PrintWordmark />
        <div className="text-right">
          <h1 className="text-xl text-ink">Statement of account</h1>
          <p className="mt-2 text-md font-label tabular-nums">{s.billNumber}</p>
        </div>
      </header>
      <dl className="mt-16 grid grid-cols-[max-content_1fr] gap-x-24 gap-y-4 text-md md:grid-cols-[max-content_1fr_max-content_1fr]">
        <dt className="text-ink-2">Billed to</dt>
        <dd className="break-words font-strong">{s.tenantName}</dd>
        <dt className="text-ink-2">Property</dt>
        <dd className="break-words">{s.propertyName}</dd>
        <dt className="text-ink-2">Address</dt>
        <dd className="break-words md:col-span-3">{addressText(s)}</dd>
        <dt className="text-ink-2">Space</dt>
        <dd className="break-words md:col-span-3">
          <StayText stay={s.stay} />
        </dd>
        <dt className="text-ink-2">Stay</dt>
        <dd>{s.tenancyCode}</dd>
        <dt className="text-ink-2">Issued</dt>
        <dd className="tabular-nums">{formatDate(s.issueDate)}</dd>
        <dt className="text-ink-2">Billing cycle</dt>
        <dd>{s.cycleCode}</dd>
        <dt className="text-ink-2">Due</dt>
        <dd className="tabular-nums">{formatDate(s.dueDate)}</dd>
        <dt className="text-ink-2">Kind</dt>
        <dd>{KIND[s.kind]}</dd>
        <dt className="text-ink-2">Status</dt>
        <dd>
          <BillStatus value={s.status} plain />
        </dd>
      </dl>
      {mismatch ? (
        <p role="alert" className="mt-24 text-md font-strong text-danger">
          The lines add up to {formatCentavos(lineSum)} but the bill says {formatCentavos(s.billedCentavos)}. Do not rely on or print this statement; tell the administrator.
        </p>
      ) : (
        <table className="mt-24 w-full border-collapse text-md">
          <caption className="sr-only">Lines and totals of {s.billNumber}</caption>
          <thead>
            <tr className="border-b border-ink text-left text-sm text-ink-2">
              <th scope="col" className="py-6 pr-12 font-label">
                Line
              </th>
              <th scope="col" className="w-[112px] py-6 text-right font-label md:w-[136px]">
                Amount
              </th>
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
                <tr key={item.itemKey} className="border-b border-concrete align-top">
                  <td className="py-6 pr-12">
                    {item.description}
                    {note ? <span className="block text-sm text-ink-2">{note}</span> : null}
                  </td>
                  <td className="py-6 text-right">
                    <Money centavos={item.amountCentavos} />
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tbody>
            <PrintTotal label="Billed" centavos={s.billedCentavos} first />
            <PrintTotal label="Paid" centavos={-s.paidCentavos} />
            {s.creditForwardedCentavos ? <PrintTotal label="Carried forward as credit" centavos={s.creditForwardedCentavos} hint="Paid above this bill's due, for the next bill of this stay" /> : null}
            {s.depositAppliedCentavos ? <PrintTotal label="Deposit applied" centavos={-s.depositAppliedCentavos} /> : null}
            {s.creditAppliedCentavos ? <PrintTotal label="Credit applied" centavos={-s.creditAppliedCentavos} hint="From earlier payments of this stay" /> : null}
            <PrintTotal label="Balance of this bill" centavos={s.balanceCentavos} strong />
            <PrintTotal label="Previous balance" centavos={s.previousBalanceCentavos} hint="Unpaid balance of earlier bills of this stay" />
          </tbody>
          <tfoot>
            <tr className="border-y-2 border-ink">
              <th scope="row" className="py-8 pr-12 text-left text-lg font-strong">
                Total due by <span className="whitespace-nowrap">{formatDate(s.dueDate)}</span>
              </th>
              <td className="py-8 text-right text-lg font-strong">
                <Money centavos={s.totalDueCentavos} />
              </td>
            </tr>
          </tfoot>
        </table>
      )}
      {s.creditRefundOwedCentavos > 0 ? (
        <p className="mt-16 text-md">
          Refund owed to the tenant: <Money centavos={s.creditRefundOwedCentavos} className="font-strong" />. Credit left after this stay's bills and deposit were settled; it is not part of the total due.
        </p>
      ) : null}
      <footer className="mt-32 border-t border-concrete pt-8 text-xs text-ink-2">
        <p>Amounts in Philippine pesos. Dates on the Asia/Manila calendar.</p>
        <p className="tabular-nums">{printedAt()}</p>
      </footer>
    </>
  );
}

function PrintTotal({ label, centavos, strong, hint, first }: { label: string; centavos: number; strong?: boolean; hint?: string; first?: boolean }) {
  return (
    <tr className={cx('align-top', first && 'border-t border-ink')}>
      <th scope="row" className={cx('py-4 pr-12 text-left', strong ? 'font-strong' : 'font-regular')}>
        {label}
        {hint ? <span className="block text-sm font-regular text-ink-2">{hint}</span> : null}
      </th>
      <td className={cx('py-4 text-right', strong && 'font-strong')}>
        <Money centavos={centavos} />
      </td>
    </tr>
  );
}

export type Paper = '80mm' | 'a4';

/** ADR0034 D7, D8: the title and the notice printed on every receipt, staff and tenant alike. */
export const RECEIPT_TITLE = 'Acknowledgement receipt';
export const NOT_BIR_RECEIPT = 'Acknowledgement of payment received. This is not a BIR official receipt or invoice.';

/**
 * Staff: /bills/:billNumber/receipts/:reference, 80 mm thermal by default, A4 on request (?paper=a4).
 * Tenant: /payments/:billNumber/receipts/:reference (own payments only, server scoped), A4 by default,
 * the 80 mm roll on request (?paper=80mm): a tenant prints on a home or office sheet printer.
 */
export function ReceiptPrintPage({ viewer = 'staff' }: { viewer?: 'staff' | 'tenant' }) {
  const { billNumber = '', reference = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const tenant = viewer === 'tenant';
  const defaultPaper: Paper = tenant ? 'a4' : '80mm';
  const asked = params.get('paper');
  const paper: Paper = asked === 'a4' || asked === '80mm' ? asked : defaultPaper;
  const staffBill = useBill(tenant ? '' : billNumber);
  const ownStatement = useStatement(tenant ? billNumber : '');
  const bill = tenant ? ownStatement : staffBill;
  const payments = usePayments(billNumber);
  const back = tenant ? { to: '/payments', label: 'Back to payments' } : { to: `/bills/${encodeURIComponent(billNumber)}`, label: 'Back to bill' };
  const error = (bill.error ?? payments.error) as ApiProblem | null;
  // A tenant has no properties: its 404 is a bill or payment that is not one of its own (ADR0034 D3).
  if (error) return failure(error, tenant ? back : { to: '/bills', label: 'Back to bills' }, 'Receipt', tenant ? 'This receipt is not one of your payments. Open it from your payments list.' : undefined);
  if (!bill.data || !payments.data) return <Loading label="Loading receipt" />;
  const payment = payments.data.find(p => p.transactionReference === reference);
  if (!payment) {
    return (
      <PrintMessage>
        <h1 className="mb-8 text-ink">Receipt not found</h1>
        <p className="mb-16 text-md text-ink-2">No payment with reference {reference} is recorded on {billNumber}.</p>
        <Link to={back.to} className="lt-link">
          {back.label}
        </Link>
      </PrintMessage>
    );
  }
  return (
    <PrintFrame
      back={back}
      canPrint
      paper={
        <Select
          label="Paper"
          hideLabel
          value={paper}
          onChange={v => setParams(v === defaultPaper ? {} : { paper: v }, { replace: true })}
          options={[
            { value: '80mm', label: '80 mm receipt roll' },
            { value: 'a4', label: 'A4 sheet' },
          ]}
        />
      }
    >
      <article aria-label={`Receipt ${payment.transactionReference}`} className={cx('lt-sheet', paper === 'a4' ? 'lt-sheet-a4' : 'lt-sheet-80')}>
        <PrintedReceipt payment={payment} bill={bill.data} paper={paper} />
      </article>
    </PrintFrame>
  );
}

function PrintedReceipt({ payment, bill, paper }: { payment: Payment; bill: Statement; paper: Paper }) {
  const roll = paper === '80mm';
  const rows: [string, ReactNode][] = [
    ['Received from', <span className="break-words">{bill.tenantName}</span>],
    ['Method', <span className={payment.paymentMethod ? undefined : 'text-ink-2'}>{methodText(payment.paymentMethod)}</span>],
    ['Reference', <span className="break-words">{payment.transactionReference}</span>],
    ['Received', <span className="tabular-nums">{formatDateTime(payment.paidAt)}</span>],
    ['Bill', <span className="break-words">{bill.billNumber}</span>],
    ['Stay', bill.tenancyCode],
    ['Billing cycle', bill.cycleCode],
  ];
  return (
    <>
      {/* The issuing property sits under the wordmark and the OR number with the title (ADR0029 D11, D14). */}
      {/* A4 on a phone screen stacks the title under the wordmark; on paper and from md up they sit side by side. */}
      <header className={cx('border-b-2 border-ink', roll ? 'pb-6 text-center' : 'flex flex-col gap-12 pb-12 md:flex-row md:items-start md:justify-between md:gap-16 print:flex-row print:items-start print:justify-between print:gap-16')}>
        <div>
          <PrintWordmark small={roll} />
          <p className={cx('break-words', roll ? 'mt-2 text-sm' : 'mt-4 text-md')}>{bill.propertyName}</p>
        </div>
        <div className={roll ? 'mt-6' : 'md:text-right print:text-right'}>
          <h1 className={cx('text-ink', roll ? 'text-md' : 'text-xl')}>{RECEIPT_TITLE}</h1>
          <p className={cx('mt-2', roll ? 'text-sm' : 'text-md')}>
            <span className="text-ink-2">OR number on file </span>
            <span className={payment.officialReceiptNumber ? 'font-label tabular-nums text-ink' : 'text-ink-2'}>{officialReceiptText(payment.officialReceiptNumber)}</span>
          </p>
        </div>
      </header>
      <p className={cx('lt-receipt-notice font-strong text-ink', roll ? 'mt-6 text-center text-xs' : 'mt-12 text-sm')}>{NOT_BIR_RECEIPT}</p>
      <dl className={cx('grid grid-cols-[max-content_1fr] gap-y-2', roll ? 'mt-8 gap-x-8' : 'mt-16 max-w-[120mm] gap-x-24 text-md')}>
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-ink-2">{k}</dt>
            <dd className="text-right">{v}</dd>
          </div>
        ))}
      </dl>
      <div className={cx('border-y-2 border-ink', roll ? 'mt-8 py-6' : 'mt-24 max-w-[120mm] py-8')}>
        <div className="flex items-baseline justify-between gap-8">
          <p className={cx('font-strong', roll ? '' : 'text-lg')}>Amount received</p>
          <p className={cx('font-strong tabular-nums', roll ? 'text-lg' : 'text-2xl lt-display')}>{formatCentavos(payment.amountCentavos)}</p>
        </div>
        {payment.creditForwardedCentavos > 0 ? (
          <div className="mt-2 flex items-baseline justify-between gap-8">
            <p>Carried forward as credit to the next bill</p>
            <Money centavos={payment.creditForwardedCentavos} />
          </div>
        ) : null}
      </div>
      <div className={cx('flex items-baseline justify-between gap-8', roll ? 'mt-6' : 'mt-12 max-w-[120mm] text-md')}>
        <p>Balance of this bill when printed</p>
        <Money centavos={bill.balanceCentavos} className="font-label" />
      </div>
      <footer className={cx('border-t border-concrete text-ink-2', roll ? 'mt-12 pt-6 text-center text-xs' : 'mt-32 pt-8 text-xs')}>
        <p>Amounts in Philippine pesos. The OR number on file is the number staff recorded from a receipt issued outside Lintel.</p>
        <p className="tabular-nums">{printedAt()}</p>
      </footer>
    </>
  );
}
