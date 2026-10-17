// Plain-language trace of how a utility share was computed, read only from the
// stored allocation inputs (FR-005 statement trace). Nothing is recomputed.
import type { BillItem } from '../api/types';
import { formatCentavos, plural } from './format';

type Utility = Extract<BillItem, { kind: 'utility' }>;

export function allocationTrace(item: Utility, withCodes = true): string {
  const a = item.allocation;
  const i = a.inputs;
  const base = (() => {
    switch (a.method) {
      case 'equal':
        return i.occupantCount ? `Equal share among ${plural(i.occupantCount, 'occupant')}` : 'Equal share';
      case 'room_based':
        return i.occupantCount ? `Room share among ${plural(i.occupantCount, 'occupant')}` : 'Room share';
      case 'occupancy_day':
        return i.daysPresent !== null && i.daysTotal ? `Share for ${i.daysPresent} of ${plural(i.daysTotal, 'day')} present` : 'Share by days present';
      case 'fixed':
        if (i.fixedAmountCentavos !== null) return `Fixed amount of ${formatCentavos(i.fixedAmountCentavos)}`;
        if (i.fixedPctBasisPoints !== null) return `Fixed ${(i.fixedPctBasisPoints / 100).toFixed(2).replace(/\.00$/, '')}% of the charge`;
        return 'Fixed share';
      case 'included':
        return 'Included in rent';
    }
  })();
  return withCodes ? `${base}, charge ${a.chargeCode}, rule ${a.ruleCode}` : base;
}
