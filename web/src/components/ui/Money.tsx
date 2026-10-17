import { formatCentavos, formatDate } from '../../lib/format';
import { cx } from './cx';

export function Money({ centavos, className }: { centavos: number; className?: string }) {
  return <span className={cx('tabular-nums whitespace-nowrap', className)}>{formatCentavos(centavos)}</span>;
}

export function DateText({ date }: { date: string }) {
  return (
    <time dateTime={date} className="whitespace-nowrap tabular-nums">
      {formatDate(date)}
    </time>
  );
}
