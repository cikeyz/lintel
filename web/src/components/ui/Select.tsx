import * as RS from '@radix-ui/react-select';
import { useId } from 'react';
import { FieldShell } from './Field';
import { cx } from './cx';

export interface Option {
  value: string;
  label: string;
}

interface SelectProps {
  label: string;
  value: string;
  options: Option[];
  onChange(value: string): void;
  placeholder?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
  /** Visually hide the label when a page heading already names the choice. */
  hideLabel?: boolean;
  /** Stretch the trigger to the width of its column (form fields in a dialog). */
  fullWidth?: boolean;
}

export function Select({ label, value, options, onChange, placeholder = 'Choose one', hint, error, disabled, hideLabel, fullWidth }: SelectProps) {
  const id = useId();
  const describedBy = hideLabel ? undefined : error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const trigger = (
    <RS.Root value={value} onValueChange={onChange} disabled={disabled}>
      <RS.Trigger
        id={id}
        aria-label={hideLabel ? label : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cx(
          fullWidth && 'w-full',
          'inline-flex min-h-36 min-w-0 max-w-full text-left items-center justify-between gap-12 rounded-control border border-line-strong bg-surface px-12 text-md text-ink',
          'hover:border-ink data-[placeholder]:text-ink-2 data-[disabled]:cursor-not-allowed data-[disabled]:bg-plaster data-[disabled]:text-ink-2',
          'aria-[invalid=true]:border-danger',
        )}
      >
        <span className="min-w-0 break-words py-6"><RS.Value placeholder={placeholder} /></span>
        <RS.Icon aria-hidden className="text-ink-2">
          <svg width="10" height="6" viewBox="0 0 10 6" fill="none">
            <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </RS.Icon>
      </RS.Trigger>
      <RS.Portal>
        <RS.Content position="popper" sideOffset={4} className="lt-float-in z-50 min-w-[var(--radix-select-trigger-width)] rounded-panel border border-concrete bg-surface p-4 shadow-float">
          <RS.Viewport>
            {options.map(o => (
              <RS.Item
                key={o.value}
                value={o.value}
                className="flex h-32 cursor-default items-center rounded-control px-8 text-md text-ink outline-none data-[highlighted]:bg-beam-tint data-[state=checked]:font-strong"
              >
                <RS.ItemText>{o.label}</RS.ItemText>
              </RS.Item>
            ))}
          </RS.Viewport>
        </RS.Content>
      </RS.Portal>
    </RS.Root>
  );
  if (hideLabel) return trigger;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      {trigger}
    </FieldShell>
  );
}
