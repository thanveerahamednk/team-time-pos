import { forwardRef, type ReactNode, type CSSProperties } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Search } from 'lucide-react';

export function ScreenToolbar({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="screen-toolbar">
      <h1>{title}</h1>
      <div className="screen-actions">{children}</div>
    </div>
  );
}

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

export function SectionTabs({
  tabs,
  value,
  onChange,
  label = 'Sections',
}: {
  tabs: { value: string; label: string; count?: number }[];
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
