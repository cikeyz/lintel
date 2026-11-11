import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { type ApiProblem } from '../api/client';
import { useBill, useCreditRefunds, usePayments } from '../api/queries';
import type { CreditRefund } from '../api/types';
import { AdjustmentDialog } from '../components/AdjustmentDialog';
import { PaymentDialog, PaymentList } from '../components/BillPayments';
import { PayoutDialog } from '../components/RefundPayoutDialog';
import { StatementView } from '../components/StatementView';
import { Button, Dialog, EmptyState, Loading, Money, Panel, ProblemNotice, Table, Td, Th } from '../components/ui';
import { formatDateTime } from '../lib/format';
import { PageHeader } from '../shell/PageHeader';

export function BillDetailPage() {
  const { billNumber = '' } = useParams();
  const bill = useBill(billNumber);
  const payments = usePayments(billNumber);
  const [open, setOpen] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  // ADR0022: refunds exist only for an ended stay; read them on its final bill or when one is owed.
  const refundsWanted = !!bill.data && (bill.data.kind === 'final' || bill.data.creditRefundOwedCentavos > 0);
  const refunds = useCreditRefunds(bill.data?.tenancyCode ?? '', refundsWanted);
  const [paying, setPaying] = useState<CreditRefund | null>(null);
  // One focal point: on a bill with nothing due and a refund owed, the payout is the next action, not a payment.
  const refundFocus = !!bill.data && bill.data.balanceCentavos === 0 && bill.data.creditRefundOwedCentavos > 0;
  const firstOwed = refunds.data?.find(r => r.status === 'owed')?.refundCode;
  // With nothing left due, recording a payment is not the next action, so it is never the filled button.
  const paymentFocus = !!bill.data && bill.data.balanceCentavos > 0;
  const crumbs = [{ to: '/bills', label: 'Bills' }];

  if (bill.error) {
    const problem = bill.error as ApiProblem;
    return (
      <>
        <PageHeader title={problem.code === 'NOT_FOUND' ? 'Bill not found' : billNumber} crumbs={crumbs} />
        <ProblemNotice problem={problem} action={<Link to="/bills" className="lt-link">Back to bills</Link>} />
      </>
    );
  }
  if (!bill.data) return <Loading label="Loading bill" />;
  const b = bill.data;

  const refundPanel = refundsWanted ? (
    <div className={refundFocus ? 'mb-24' : 'mt-24'}>
            <Panel title="Credit refunds for this stay" flush>
              {refunds.isPending ? <Loading label="Loading credit refunds" /> : null}
              {refunds.error ? (
                <div className="p-16">
                  <ProblemNotice problem={refunds.error as ApiProblem} />
                </div>
              ) : null}
              {refunds.data && refunds.data.length === 0 ? (
                <EmptyState
                  title="No credit refund"
                  body="A refund appears here when credit is still left after the stay's bills are paid and the deposit settlement is posted."
                />
              ) : null}
              {refunds.data && refunds.data.length > 0 ? (
                <Table caption={`Credit refunds of ${b.tenancyCode}`}>
                  <thead>
                    <tr>
                      <Th>Refund</Th>
                      <Th>Payout</Th>
                      <Th numeric className="w-[136px]">Amount</Th>
                      {firstOwed ? (
                        <Th className="w-[152px]">
                          <span className="sr-only">Action</span>
                        </Th>
                      ) : null}
                    </tr>
                  </thead>
                  <tbody>
                    {refunds.data.map(r => (
                      <tr key={r.refundCode}>
                        <Td className="whitespace-nowrap">{r.refundCode}</Td>
                        <Td>
                          {r.status === 'paid' && r.paidAt ? (
                            <>
                              Paid, reference <span className="whitespace-nowrap">{r.transactionReference}</span>
                              <span className="mt-2 block text-sm tabular-nums text-ink-2">{formatDateTime(r.paidAt)}</span>
                            </>
                          ) : (
                            <span className="text-ink">Owed to the tenant</span>
                          )}
                        </Td>
                        <Td numeric size="md">
                          <Money centavos={r.amountCentavos} />
                        </Td>
                        {firstOwed ? (
                        <Td className="text-right">
                          {r.status === 'owed' ? (
                            <Button size="sm" variant={refundFocus && r.refundCode === firstOwed ? 'primary' : 'secondary'} onClick={() => setPaying(r)}>
                              Record payout
                            </Button>
                          ) : null}
                        </Td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </Table>
              ) : null}
            </Panel>
            <Dialog open={paying !== null} onOpenChange={next => (next ? null : setPaying(null))}>
              {paying ? <PayoutDialog refund={paying} onDone={() => setPaying(null)} /> : null}
            </Dialog>
    </div>
  ) : null;

  return (
    <>
      <PageHeader
        title={b.billNumber}
        crumbs={crumbs}
        actions={
          <>
            <Link to={`/stays/${encodeURIComponent(b.tenancyCode)}/deposit`} className="lt-link text-sm">
              Deposit for this stay
            </Link>
            <Link to={`/bills/${encodeURIComponent(b.billNumber)}/print`} className="lt-link ml-16 text-sm">
              Print statement
            </Link>
          </>
        }
      />
      <StatementView
        s={b}
        showCodes
        viewer="staff"
        action={
          // The bill's two actions. At lg the facts column is a third of 1024 and both buttons do not fit
          // side by side, so they stack at the column's full width; from xl, and below lg where the column
          // is the page width, they sit on one line.
          <div className="flex flex-wrap items-center gap-8 lg:flex-col lg:items-stretch xl:flex-row xl:items-center">
            <Dialog open={open} onOpenChange={setOpen}>
              <Button variant={paymentFocus ? 'primary' : 'secondary'} onClick={() => setOpen(true)}>
                Record payment
              </Button>
              {open ? <PaymentDialog bill={b} onDone={() => setOpen(false)} /> : null}
            </Dialog>
            <Dialog open={adjusting} onOpenChange={setAdjusting}>
              <Button variant="quiet" onClick={() => setAdjusting(true)}>
                Post adjustment
              </Button>
              {adjusting ? <AdjustmentDialog bill={b} onDone={() => setAdjusting(false)} /> : null}
            </Dialog>
          </div>
        }
      />
      <div className="mt-24 lg:ml-[calc((100%+24px)/3)]">
        {refundFocus ? refundPanel : null}
        <Panel title="Payments on this bill" flush>
          {payments.isPending ? <Loading label="Loading payments" /> : null}
          {payments.error ? (
            <div className="p-16">
              <ProblemNotice problem={payments.error as ApiProblem} />
            </div>
          ) : null}
          {payments.data && payments.data.length === 0 ? (
            <EmptyState title="No payments recorded" body="Record a payment when the tenant pays. The balance updates from the payments recorded here." />
          ) : null}
          {payments.data && payments.data.length > 0 ? <PaymentList billNumber={b.billNumber} payments={payments.data} /> : null}
        </Panel>
        {refundFocus ? null : refundPanel}
      </div>
    </>
  );
}
