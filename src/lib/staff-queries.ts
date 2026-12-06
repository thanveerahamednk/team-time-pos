import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { loadStaffWorkspace, localDay } from './employees';

export const staffQueryKey = ['employees'];
export function useStaffWorkspace(enabled = true) {
  return useQuery({
    queryKey: staffQueryKey,
    queryFn: loadStaffWorkspace,
    staleTime: 30000,
    enabled,
  });
}
export function useLocalDay() {
  const [today, setToday] = useState(() => localDay());
  useEffect(() => {
    const updateDay = () => setToday(localDay());
    const timer = window.setInterval(updateDay, 1000);
    window.addEventListener('focus', updateDay);
    document.addEventListener('visibilitychange', updateDay);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', updateDay);
      document.removeEventListener('visibilitychange', updateDay);
    };
  }, []);
  return [today, setToday] as const;
}
