import { Link, useParams } from 'react-router';
import type { ApiProblem } from '../api/client';
import { useStatement, useStatements } from '../api/queries';
import { BillStatus } from '../components/BillStatus';
import { StatementView } from '../components/StatementView';
import { DateText, EmptyState, Loading, Money, Panel, ProblemNotice, Table, Td, Th, Tr } from '../components/ui';
import { formatCentavos, formatDate, plural } from '../lib/format';
import { PageHeader } from '../shell/PageHeader';

/** A tenant's own statements (GET /v1/statements answers a tenant with its own bills only). */
export function StatementsPage() {
  const q = useStatements();
  // Newest first: issue date, then bill number, both from the server.
  const list = [...(q.data ?? [])].sort((a, b) => b.issueDate.localeCompare(a.issueDate) || b.billNumber.localeCompare(a.billNumber));
  const open = list.filter(s => s.status !== 'paid');
  const latest = list[0];
  const summary = q.data
    ? list.length === 0
      ? undefined
      : open.length === 0
        ? 'Every statement is paid.'
        : `${plural(open.length, 'statement')} still open. The latest total due is ${formatCentavos(latest.totalDueCentavos)}, due ${formatDate(latest.dueDate)}.`
    : undefined;
  return (
    <>
      <PageHeader title="Statements" summary={summary} />
      {q.isPending ? <Loading label="Loading statements" /> : null}
      {q.error ? <ProblemNotice problem={q.error as ApiProblem} /> : null}
      {q.data ? (
        <Panel flush>
          {list.length === 0 ? (
            <EmptyState title="No statements yet" body="Your first statement appears here after the billing date of your stay." />
          ) : (
            <Table caption="Your statements">
              <thead>
                <tr>
                  <Th>Statement</Th>
                  <Th className="hidden md:table-cell">Issued</Th>
                  <Th>Due</Th>
                  <Th numeric>Total due</Th>
                  <Th className="hidden md:table-cell">Status</Th>
                </tr>
              </thead>
              <tbody>
                {list.map(s => (
                  <Tr key={s.billNumber} interactive>
                    <Td>
                      <Link to={`/statements/${encodeURIComponent(s.billNumber)}`} className="lt-link break-all">
                        {s.billNumber}
                      </Link>
                      <span className="mt-2 block md:hidden">
                        <BillStatus value={s.status} />
                      </span>
                    </Td>
                    <Td className="hidden md:table-cell">
                      <DateText date={s.issueDate} />
                    </Td>
                    <Td>
                      <DateText date={s.dueDate} />
                    </Td>
                    <Td numeric>
                      <Money centavos={s.totalDueCentavos} />
                    </Td>
                    <Td className="hidden md:table-cell">
                      <BillStatus value={s.status} />
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </Panel>
      ) : null}
    </>
  );
}

export function StatementDetailPage() {
  const { billNumber = '' } = useParams();
  const q = useStatement(billNumber);
  const crumbs = [{ to: '/statements', label: 'Statements' }];
  if (q.error) {
    const problem = q.error as ApiProblem;
    return (
      <>
        <PageHeader title={problem.code === 'NOT_FOUND' ? 'Statement not found' : billNumber} crumbs={crumbs} />
        <ProblemNotice problem={problem} action={<Link to="/statements" className="lt-link">Back to statements</Link>} />
      </>
    );
  }
  if (!q.data) return <Loading label="Loading statement" />;
  return (
    <>
      <PageHeader title={`Statement ${q.data.billNumber}`} crumbs={crumbs} />
      <StatementView s={q.data} />
    </>
  );
}
