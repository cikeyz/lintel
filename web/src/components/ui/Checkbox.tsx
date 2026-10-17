import { useId, type ReactNode } from 'react';
import { cx } from './cx';

/**
 * A native checkbox with its label and an optional second line. The box takes
 * the beam color through accent-color; focus uses the shared ring.
 */
export function Checkbox({
  label,
  detail,
  checked,
  onChange,
  invalid,
  disabled,
}: {
  label: ReactNode;
  detail?: ReactNode;
  checked: boolean;
  onChange(checked: boolean): void;
  invalid?: boolean;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className={cx('flex items-start gap-8 rounded-control px-8 py-6', invalid ? 'bg-danger-tint/60' : 'hover:bg-beam-tint/60')}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={detail ? `${id}-detail` : undefined}
        onChange={e => onChange(e.target.checked)}
        className="mt-3 h-16 w-16 shrink-0 cursor-pointer accent-beam disabled:cursor-not-allowed"
      />
      <div className="min-w-0">
        <label htmlFor={id} className="cursor-pointer text-md font-label text-ink">
          {label}
        </label>
        {detail ? (
          <p id={`${id}-detail`} className="text-sm text-ink-2">
            {detail}
          </p>
        ) : null}
      </div>
    </div>
  );
}
