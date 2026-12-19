import { useQuery } from '@tanstack/react-query';
import { campaignService } from '../services/campaignService';

export const DASHBOARD_QUERY_KEY = ['dashboard', 'overview'] as const;

export function useDashboard() {
  return useQuery({
    queryKey: DASHBOARD_QUERY_KEY,
    queryFn: () => campaignService.getDashboardOverview(),
  });
}
