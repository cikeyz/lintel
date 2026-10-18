import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cx } from './cx';

type Variant = 'primary' | 'secondary' | 'quiet' | 'danger';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'md' | 'sm';
  loading?: boolean;
  /** Label while loading, same verb as the action ("Recording payment"). */
  loadingLabel?: string;
}

const base =
  'inline-flex items-center justify-center whitespace-nowrap rounded-control font-label select-none ' +
  'transition-[background-color,border-color,color] duration-100 disabled:cursor-not-allowed';

const variants: Record<Variant, string> = {
  primary:
    'bg-beam text-on-beam border border-beam hover:bg-beam-hover hover:border-beam-hover active:bg-ink ' +
    'disabled:bg-concrete disabled:border-concrete disabled:text-ink-2',
  secondary:
    'bg-surface text-beam border border-line-strong hover:bg-beam-tint active:bg-concrete ' +
    'disabled:text-ink-2 disabled:border-concrete disabled:bg-surface',
  quiet: 'bg-transparent text-beam border border-transparent underline-offset-3 hover:underline active:text-ink disabled:text-ink-2',
  danger:
    'bg-danger text-surface border border-danger hover:bg-ink hover:border-ink disabled:bg-concrete disabled:border-concrete disabled:text-ink-2',
};

const sizes = { md: 'h-36 px-16 text-md', sm: 'h-30 px-12 text-sm' };

/** Button look for a router link whose job is to go somewhere (a link, not a button, for assistive tech). */
export function buttonClass(variant: Variant = 'secondary', size: 'md' | 'sm' = 'md', className?: string): string {
  return cx(base, variants[variant], sizes[size], 'no-underline', className);
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', loading = false, loadingLabel, disabled, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(base, variants[variant], sizes[size], className)}
      {...rest}
    >
      {loading ? (loadingLabel ?? children) : children}
    </button>
  );
});
