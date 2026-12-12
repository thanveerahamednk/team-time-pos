import { useEffect, useId, useRef, useState } from 'react';
import { CalendarDays, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { Button } from '../ui/button';

type FilterField = {
  key: string;
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
};
/** Closes a popover on outside pointer down or Escape. */
function useDismiss<T extends HTMLElement>(close: () => void) {
  const ref = useRef<T>(null);
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !ref.current?.contains(event.target)) latest.current();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') latest.current();
    };
    window.addEventListener('pointerdown', outside);
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('pointerdown', outside);
      window.removeEventListener('keydown', escape);
    };
  }, []);
  return ref;
}

export function FilterMenu({
  fields,
  active,
  onReset,
}: {
  fields: FilterField[];
  active: boolean;
  onReset: () => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useDismiss<HTMLDivElement>(() => setOpen(false));
  return (
    <div ref={ref} className="common-filter-wrap">
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={id}
      >
        <SlidersHorizontal size={15} />
        Filters{active && <span className="filter-active-dot" />}
      </Button>
      {open && (
        <div id={id} className="common-filter-popover">
          {fields.map((field) => (
            <div className="field" key={field.key}>
              <label htmlFor={`${id}-${field.key}`}>{field.label}</label>
              <select
                id={`${id}-${field.key}`}
                value={field.value}
                onChange={(event) => field.onChange(event.target.value)}
              >
                {field.options.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </div>
          ))}
          <div className="filter-actions">
            <button onClick={onReset}>Reset filters</button>
            <Button size="sm" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function DateControl({
  value,
  onChange,
  today,
  label = 'Select date',
}: {
  value: string;
  onChange: (value: string) => void;
  today: string;
  label?: string;
}) {
  return (
    <label className="dashboard-date common-date">
      <CalendarDays size={16} />
      <span>{value === today ? 'Today' : 'Date'}</span>
      <span className="date-divider">·</span>
      <input
        aria-label={label}
        type="date"
        value={value}
        onChange={(event) => {
          if (event.target.value) onChange(event.target.value);
        }}
      />
      <ChevronDown size={13} />
    </label>
  );
}

export type DateRange = { from: string; to: string };
export type DateRangePreset = DateRange & { label: string };
const rangeDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const rangeLabel = ({ from, to }: DateRange, today: string) => {
  const format = (day: string) =>
    day === today ? 'Today' : rangeDate.format(new Date(`${day}T12:00:00`));
  return from === to ? format(from) : `${format(from)} – ${format(to)}`;
};

/** One control showing the selected range; opens From/To pickers with optional presets. */
export function DateRangeControl({
  value,
  onChange,
  today,
  presets = [],
  label = 'Date range',
}: {
  value: DateRange;
  onChange: (value: DateRange) => void;
  today: string;
  presets?: DateRangePreset[];
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const id = useId();
  const ref = useDismiss<HTMLDivElement>(() => setOpen(false));
  const toggle = () => {
    setDraft(value);
    setOpen(!open);
  };
  const apply = (next: DateRange) => {
    onChange(next.from <= next.to ? next : { from: next.to, to: next.from });
    setOpen(false);
  };
  const active = presets.find((preset) => preset.from === value.from && preset.to === value.to);
  return (
    <div ref={ref} className="common-filter-wrap date-range-wrap">
      <button
        type="button"
        className="dashboard-date common-date date-range-trigger"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={id}
        aria-label={`${label}: ${rangeLabel(value, today)}`}
      >
        <CalendarDays size={16} />
        <span className="date-range-text">{rangeLabel(value, today)}</span>
        <ChevronDown size={13} />
      </button>
      {open && (
        <div
          id={id}
          className="common-filter-popover date-range-popover"
          role="dialog"
          aria-label={label}
        >
          {presets.length > 0 && (
            <div className="date-range-presets" role="group" aria-label="Quick ranges">
              {presets.map((preset) => (
                <button
                  type="button"
                  key={preset.label}
                  className={active?.label === preset.label ? 'active' : ''}
                  aria-pressed={active?.label === preset.label}
                  onClick={() => apply(preset)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}
          <div className="date-range-fields">
            <div className="field">
              <label htmlFor={`${id}-from`}>From</label>
              <input
                id={`${id}-from`}
                type="date"
                value={draft.from}
                max={today}
                onChange={(event) =>
                  event.target.value && setDraft({ ...draft, from: event.target.value })
                }
              />
            </div>
            <div className="field">
              <label htmlFor={`${id}-to`}>To</label>
              <input
                id={`${id}-to`}
                type="date"
                value={draft.to}
                max={today}
                onChange={(event) =>
                  event.target.value && setDraft({ ...draft, to: event.target.value })
                }
              />
            </div>
          </div>
          <div className="filter-actions">
            <button type="button" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <Button size="sm" onClick={() => apply(draft)}>
              Apply
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
