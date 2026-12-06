import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { loadSnapshot, saveSnapshot } from './storage';
import { api, isDemo } from './api';
import type { Snapshot } from '../types';
import { useStore } from '../store';
import { OrderError } from './domain';
export function useSnapshot() {
  return useQuery({
    queryKey: ['snapshot'],
    queryFn: async () => {
      if (isDemo) return loadSnapshot();
      const { data } = await api.get<Snapshot>('/pos/snapshot');
      return data;
    },
    staleTime: 30000,
  });
}
export function useUpdateSnapshot() {
  const queryClient = useQueryClient();
  return useMutation({
    scope: { id: 'workspace-write' },
    mutationFn: async (update: (current: Snapshot) => Snapshot) => {
      const current = queryClient.getQueryData<Snapshot>(['snapshot']);
      if (!current) throw new Error('Data is still loading.');
      const next = update(structuredClone(current));
      if (!isDemo) await api.put('/pos/snapshot', next);
      await saveSnapshot(next);
      return next;
    },
    onSuccess: (data) => queryClient.setQueryData(['snapshot'], data),
    onError: (error) =>
      useStore
        .getState()
        .notify(
          error instanceof OrderError
            ? error.message
            : 'Could not save your changes. Please try again.',
        ),
  });
}
