import { Fragment } from 'react';
import { Link, useParams } from 'react-router';
import type { ApiProblem } from '../api/client';
import { useOccupancy, useUnit } from '../api/queries';
import { Availability } from '../components/Availability';
import { CapacityMeter } from '../components/CapacityMeter';
import { Badge, EmptyState, Loading, Panel, ProblemNotice, Table, Td, Th } from '../components/ui';
import { plural } from '../lib/format';
import { PageHeader } from '../shell/PageHeader';

const KIND = { studio: 'Studio', bedroom: 'Bedroom' } as const;

export function UnitDetailPage() {
  const { unitCode = '' } = useParams();
  const unit = useUnit(unitCode);
  const occupancy = useOccupancy(unitCode);
  const error = (unit.error ?? occupancy.error) as ApiProblem | null;

  if (error) {
    return (
      <>
        <PageHeader title={unitCode} crumbs={[{ to: '/properties', label: 'Properties' }]} />
        <ProblemNotice problem={error} action={<Link to="/properties" className="lt-link">Back to properties</Link>} />
      </>
    );
  }
  if (!unit.data) return <Loading label="Loading unit" />;

  const u = unit.data;
  const occByRoom = new Map((occupancy.data ?? []).map(o => [o.roomCode, o.occupants]));
  const beds = u.rooms.reduce((n, r) => n + r.bedSpaces.length, 0);
  const summary =
    `${u.occupants} of ${plural(u.capacity, 'place')} taken in ${plural(u.rooms.length, 'room')}` +
    (beds ? ` with ${plural(beds, 'bed space')}.` : '.');

  return (
    <>
      <PageHeader
        title={`Unit ${u.unitCode}`}
        crumbs={[
          { to: '/properties', label: 'Properties' },
          { to: `/properties/${encodeURIComponent(u.propertyCode)}`, label: u.propertyCode },
        ]}
        summary={summary}
        actions={<Availability value={u.availability} />}
      />
      <Panel title="Rooms and bed spaces" flush>
        {u.rooms.length === 0 ? (
          <EmptyState title="This unit has no rooms" body="A unit takes stays once it has at least one room. Rooms appear here after they are added." />
        ) : (
          <Table caption={`Rooms and bed spaces of unit ${u.unitCode}`}>
            <thead>
              <tr>
                <Th>Room or bed space</Th>
                <Th>Code</Th>
                <Th>Kind</Th>
                <Th>Air conditioning</Th>
                <Th numeric>Capacity</Th>
                <Th>Taken</Th>
                <Th>Availability</Th>
              </tr>
            </thead>
            <tbody>
              {u.rooms.map(r => {
                const taken = occByRoom.get(r.roomCode);
                const restricted = r.restrictionState === 'restricted';
                return (
                  <Fragment key={r.roomCode}>
                    <tr className="bg-plaster/60">
                      <Td className="font-strong">{r.roomLabel}</Td>
                      <Td className="font-label">{r.roomCode}</Td>
                      <Td>{KIND[r.roomKind]}</Td>
                      <Td>{r.hasAc ? 'Yes' : 'No'}</Td>
                      <Td numeric>{r.capacity}</Td>
                      <Td>
                        {taken === undefined ? (
                          <span className="text-ink-2">{occupancy.isPending ? 'Loading' : 'Not reported'}</span>
                        ) : (
                          <span className="inline-flex items-center gap-12">
                            <CapacityMeter capacity={r.capacity} occupants={taken} restricted={restricted} />
                            <span className="tabular-nums text-ink-2">
                              {taken} of {r.capacity}
                            </span>
                          </span>
                        )}
                      </Td>
                      <Td>{restricted ? <Badge>Restricted</Badge> : null}</Td>
                    </tr>
                    {r.bedSpaces.map(b => (
                      <tr key={b.spaceCode}>
                        <Td className="pl-32">{b.spaceLabel}</Td>
                        <Td className="font-label">{b.spaceCode}</Td>
                        <Td className="text-ink-2">Bed space</Td>
                        <Td />
                        <Td numeric />
                        <Td />
                        <Td>
                          <Availability value={b.availability} />
                        </Td>
                      </tr>
                    ))}
                  </Fragment>
                );
              })}
            </tbody>
          </Table>
        )}
      </Panel>
      <p className="mt-12 max-w-[72ch] text-sm text-ink-2">
        Taken counts current stays on the room or one of its beds. A stay on the whole unit is counted in the unit total only.
      </p>
    </>
  );
}
