import { Link, useParams } from 'react-router';
import type { ApiProblem } from '../api/client';
import { useProperty, useUnits } from '../api/queries';
import { Availability } from '../components/Availability';
import { CapacityMeter } from '../components/CapacityMeter';
import { EmptyState, Loading, Panel, ProblemNotice, Table, Td, Th, Tr } from '../components/ui';
import { plural } from '../lib/format';
import { PageHeader } from '../shell/PageHeader';

export function PropertyDetailPage() {
  const { propertyCode = '' } = useParams();
  const property = useProperty(propertyCode);
  const units = useUnits(property.data?.propertyCode);
  const error = (property.error ?? units.error) as ApiProblem | null;

  if (error) {
    return (
      <>
        <PageHeader title={error.code === 'NOT_FOUND' ? 'Property not found' : propertyCode} crumbs={[{ to: '/properties', label: 'Properties' }]} />
        <ProblemNotice problem={error} action={<Link to="/properties" className="lt-link">Back to properties</Link>} />
      </>
    );
  }
  if (!property.data) return <Loading label="Loading property" />;

  const p = property.data;
  const list = units.data ?? [];
  const capacity = list.reduce((n, u) => n + u.capacity, 0);
  const occupants = list.reduce((n, u) => n + u.occupants, 0);
  const restricted = list.filter(u => u.availability === 'restricted').length;
  const summary = units.data
    ? `${occupants} of ${plural(capacity, 'place')} taken across ${plural(list.length, 'unit')}.` +
      (restricted ? ` ${plural(restricted, 'unit has', 'units have')} a restricted room or bed.` : '')
    : undefined;

  return (
    <>
      <PageHeader title={p.propertyName} crumbs={[{ to: '/properties', label: 'Properties' }]} summary={summary} />
      <dl className="mb-24 grid max-w-[720px] grid-cols-[max-content_1fr] gap-x-24 gap-y-4 text-md">
        <dt className="text-ink-2">Code</dt>
        <dd className="font-label">{p.propertyCode}</dd>
        <dt className="text-ink-2">Address</dt>
        <dd>
          {p.addressLine}, {p.city}
        </dd>
      </dl>
      <Panel title="Units" flush aside={<Link to={`/occupancy?property=${encodeURIComponent(p.propertyCode)}`} className="lt-link text-sm">Room occupancy</Link>}>
        {units.isPending ? <Loading label="Loading units" /> : null}
        {units.data && list.length === 0 ? <EmptyState title="No units in this property" body="Units appear here once they are added to the property." /> : null}
        {list.length > 0 ? (
          <Table caption={`Units of ${p.propertyName}`}>
            <thead>
              <tr>
                <Th className="w-[160px]">Unit</Th>
                <Th numeric className="w-[104px]">Capacity</Th>
                <Th numeric className="w-[104px]">Occupants</Th>
                <Th className="w-[280px] pl-24">Places</Th>
                <Th>Availability</Th>
              </tr>
            </thead>
            <tbody>
              {list.map(u => (
                <Tr key={u.unitCode} interactive>
                  <Td className="whitespace-nowrap">
                    <Link to={`/units/${encodeURIComponent(u.unitCode)}`} className="lt-link">
                      {u.unitCode}
                    </Link>
                  </Td>
                  <Td numeric>{u.capacity}</Td>
                  <Td numeric>{u.occupants}</Td>
                  <Td className="pl-24">
                    <CapacityMeter capacity={u.capacity} occupants={u.occupants} />
                  </Td>
                  <Td>
                    <Availability value={u.availability} />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        ) : null}
      </Panel>
    </>
  );
}
