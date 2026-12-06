import { Coffee } from 'lucide-react';
export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? 'brand-compact' : ''}`}>
      <span className="brand-mark">
        <Coffee size={compact ? 25 : 32} strokeWidth={1.6} />
      </span>
      <div>
        <span className="brand-name">
          TeaTime<span className="brand-period">.</span>
        </span>
        <span className="brand-sub">RESTAURANT</span>
      </div>
    </div>
  );
}
