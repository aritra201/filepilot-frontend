import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { dashboardApi } from '../api/dashboard';

const POLL_MS = 2500;
const POLL_MAX = 180;

function latestScannedAt(data) {
  return Math.max(0, ...(data?.devices || []).map((d) => Date.parse(d.scanned_at) || 0));
}

function pollUntilDevices(serverId, qc, baseline = 0, attempt = 0, stable = 0) {
  if (attempt >= POLL_MAX) return;

  window.setTimeout(async () => {
    try {
      const data = await dashboardApi.get(serverId);
      qc.setQueryData(['dashboard', serverId], data);
      const latest = latestScannedAt(data);
      // Devices update one by one; stop after updates settle.
      const nextStable = latest > baseline && latest === pollUntilDevices.last ? stable + 1 : 0;
      pollUntilDevices.last = latest;
      if (nextStable >= 6) return;
      pollUntilDevices(serverId, qc, baseline, attempt + 1, nextStable);
    } catch {
      pollUntilDevices(serverId, qc, baseline, attempt + 1, stable);
    }
  }, POLL_MS);
}

export function useDashboard(serverId) {
  return useQuery({
    queryKey: ['dashboard', serverId],
    queryFn: () => dashboardApi.get(serverId),
    enabled: Boolean(serverId),
    staleTime: 0,
  });
}

export function useRefreshDashboard(serverId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => dashboardApi.refresh(serverId),
    onSuccess: (data) => {
      if (data?.devices?.length) {
        qc.setQueryData(['dashboard', serverId], data);
      }
      if (data?.queued) {
        pollUntilDevices(serverId, qc, latestScannedAt(data));
      }
      qc.invalidateQueries({ queryKey: ['dashboard', serverId] });
    },
  });
}
