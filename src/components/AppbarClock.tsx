import { useEffect, useState } from 'react';
import { Clock3 } from 'lucide-react';

const timeFormat = new Intl.DateTimeFormat('en-IN', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: true,
});
const dateFormat = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

export function AppbarClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = window.setInterval(update, 1000);
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return (
    <div className="appbar-clock" aria-label="Current local time" aria-live="off">
      <Clock3 size={16} aria-hidden="true" />
      <div>
        <time dateTime={now.toISOString()}>{timeFormat.format(now)}</time>
        <span className="appbar-clock-date">{dateFormat.format(now)}</span>
      </div>
    </div>
  );
}
