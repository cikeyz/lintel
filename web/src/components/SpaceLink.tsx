import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { api } from '../api/client';
import type { Tenancy } from '../api/types';
import { RecordLink } from './RecordLink';

/** Resolve a bed/room through existing scoped reads; never infer ancestry from a code. */
export function SpaceLink({ space, children }: { space: Tenancy['space']; children: ReactNode }) {
  const unit = useQuery({
    queryKey: ['space-unit', space],
    queryFn: async () => {
      if (space.kind === 'unit') return space.unitCode;
      const roomCode = space.kind === 'room' ? space.roomCode : (await api.get(`/v1/bed-spaces/${encodeURIComponent(space.spaceCode)}`, 'BedSpace')).roomCode;
      return (await api.get(`/v1/rooms/${encodeURIComponent(roomCode)}`, 'RoomDetail')).unitCode;
    },
    enabled: space.kind !== 'unit',
  });
  const code = space.kind === 'unit' ? space.unitCode : unit.data;
  return code ? <RecordLink to={`/units/${encodeURIComponent(code)}`}>{children}</RecordLink> : <>{children}</>;
}
