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
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !ref.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', outside);
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('pointerdown', outside);
      window.removeEventListener('keydown', escape);
    };
  }, []);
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
