import { forwardRef, type ReactNode, type CSSProperties } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Search } from 'lucide-react';
import { useLocalDay } from '../../lib/staff-queries';

const headingDate = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});

export type SummaryItem = {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  icon: LucideIcon;
  tone?: 'red' | 'amber' | 'green' | 'blue' | 'orange';
};
export function SummaryCards({ items }: { items: SummaryItem[] }) {
  return (
    <div
      className="summary-cards dashboard-metrics"
      style={{ '--summary-count': items.length } as CSSProperties}
    >
      {items.map(({ label, value, detail, icon: Icon, tone = 'red' }) => (
        <div className="summary-card metric-card" key={label}>
          <Icon size={24} className={`metric-${tone}`} />
          <div>
            <span>{label}</span>
            <strong>{value}</strong>
            {detail && <small>{detail}</small>}
          </div>
        </div>
      ))}
    </div>
  );
}

type HeadingMetric = Pick<SummaryItem, 'label' | 'value'> & Partial<SummaryItem>;

export function WorkspaceHeading({ title, items }: { title: string; items: HeadingMetric[] }) {
  const [today] = useLocalDay();
  return (
    <header className="workspace-heading">
      <div className="sale-title">
        <h1>{title}</h1>
        <p>{headingDate.format(new Date(`${today}T12:00:00`))}</p>
      </div>
      <dl className="sale-stats">
        {items.map(({ label, value, detail, icon: Icon }) => (
          <div key={label}>
            <dt>
              {Icon && <Icon size={13} />}
              {label}
            </dt>
            <dd>
              {value}
              {detail && <small>{detail}</small>}
            </dd>
          </div>
        ))}
      </dl>
    </header>
  );
}

export function SectionTabs({
  tabs,
  value,
  onChange,
  label = 'Sections',
}: {
  tabs: { value: string; label: string; count?: number; icon?: LucideIcon }[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
}) {
  return (
    <div className="common-tabs" role="group" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          className={value === tab.value ? 'active' : ''}
          aria-pressed={value === tab.value}
          onClick={() => onChange(tab.value)}
        >
          {tab.icon && <tab.icon size={15} aria-hidden="true" />}
          {tab.label}
          {tab.count !== undefined && <span>{tab.count}</span>}
        </button>
      ))}
    </div>
  );
}

export type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  shortcut?: boolean;
};
export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(
  ({ value, onChange, label, placeholder = 'Search…', shortcut }, ref) => (
    <div className="common-search">
      <Search size={15} />
      <input
        ref={ref}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        placeholder={placeholder}
      />
      {shortcut && <kbd>/</kbd>}
    </div>
  ),
);
SearchField.displayName = 'SearchField';

export function PanelHeader({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon?: LucideIcon;
  children?: ReactNode;
}) {
  return (
    <div className="common-panel-heading">
      <h2>
        {Icon && <Icon size={17} />}
        {title}
      </h2>
      <div>{children}</div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="common-empty">
      <Icon size={28} strokeWidth={1.5} />
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {children}
    </div>
  );
}
