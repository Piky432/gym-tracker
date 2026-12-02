import { useId, useState, type InputHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';
import { parseNumber } from '@/lib/units';

/**
 * Numeric text input that keeps the user's raw text while typing and reports
 * parsed numbers (or null) upward. Uses inputmode=decimal for the phone keypad.
 */
export function NumberField({
  label,
  value,
  onValueChange,
  suffix,
  hint,
  className,
  inputClassName,
  hideLabel,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  label: string;
  value: number | null;
  onValueChange: (value: number | null) => void;
  suffix?: string;
  hint?: string;
  inputClassName?: string;
  hideLabel?: boolean;
}) {
  const id = useId();
  const [text, setText] = useState(value === null ? '' : String(value));
  const [prevValue, setPrevValue] = useState(value);
  // When the value prop changes, adopt it unless it already matches what's typed
  // (so our own keystrokes, which propagate up and back down, never reset the caret).
  if (value !== prevValue) {
    setPrevValue(value);
    if (parseNumber(text) !== value) setText(value === null ? '' : String(value));
  }

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className={cn('text-sm font-medium text-muted', hideLabel && 'sr-only')}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            onValueChange(parseNumber(e.target.value));
          }}
          onFocus={(e) => e.target.select()}
          className={cn(
            'w-full rounded-xl bg-surface-2 border border-border px-3 h-11 text-base text-text outline-none focus:border-accent tabular-nums',
            suffix && 'pr-12',
            inputClassName,
          )}
          {...rest}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">
            {suffix}
          </span>
        )}
      </div>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}
