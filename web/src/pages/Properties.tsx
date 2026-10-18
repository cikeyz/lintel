import { Link } from 'react-router';
import { useProperties } from '../api/queries';
import { EmptyState, Loading, Panel, ProblemNotice, RowList, Table, Td, Th, Tr } from '../components/ui';
import { formatDateTime, plural } from '../lib/format';
import { useNarrow } from '../lib/media';
import { PageHeader } from '../shell/PageHeader';
import { useSession } from '../session/session';

export function PropertiesPage() {
  const role = useSession(s => s.me?.user.role);
  const q = useProperties();
  const narrow = useNarrow();
  const summary = q.data
    ? role === 'admin'
      ? `${plural(q.data.length, 'property')} in Lintel.`
      : `${plural(q.data.length, 'property', 'properties')} granted to your account.`
    : undefined;
  return (
    <>
      <PageHeader title="Properties" summary={summary} />
      {q.isPending ? <Loading label="Loading properties" /> : null}
      {q.error ? <ProblemNotice problem={q.error as never} /> : null}
      {q.data ? (
        <Panel flush>
          {q.data.length === 0 ? (
            <EmptyState
              title="No properties yet"
              body={role === 'admin' ? 'Properties appear here once an administrator adds them. Property setup is not part of this version of the screens.' : 'Your account has no property grants. Ask an administrator to grant you a property.'}
            />
          ) : narrow ? (
            <RowList
              label="Properties"
              items={q.data.map(p => ({
                key: p.propertyCode,
                title: (
                  <Link to={`/properties/${encodeURIComponent(p.propertyCode)}`} className="lt-link">
                    {p.propertyName}
                  </Link>
                ),
                facts: [
                  ['Code', p.propertyCode],
                  ['Address', p.addressLine],
                  ['City', p.city],
                  ['Added', formatDateTime(p.createdAt)],
                ],
              }))}
            />
          ) : (
            <Table caption="Properties">
              <thead>
                <tr>
                  <Th>Property</Th>
                  <Th>Code</Th>
                  <Th>Address</Th>
                  <Th>City</Th>
                  <Th>Added</Th>
                </tr>
              </thead>
              <tbody>
                {q.data.map(p => (
                  <Tr key={p.propertyCode} interactive>
                    <Td>
                      <Link to={`/properties/${encodeURIComponent(p.propertyCode)}`} className="lt-link">
                        {p.propertyName}
                      </Link>
                    </Td>
                    <Td className="whitespace-nowrap">{p.propertyCode}</Td>
                    <Td>{p.addressLine}</Td>
                    <Td>{p.city}</Td>
                    <Td className="whitespace-nowrap tabular-nums text-ink-2">{formatDateTime(p.createdAt)}</Td>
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
