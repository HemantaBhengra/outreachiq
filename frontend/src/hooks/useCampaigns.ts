import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { campaignService } from '../services/campaignService';
import type { CreateCampaignDto, UpdateCampaignDto } from '../types/campaign';
import { DASHBOARD_QUERY_KEY } from './useDashboard';

export const CAMPAIGNS_QUERY_KEY = ['campaigns'] as const;

export function useCampaigns() {
  return useQuery({
    queryKey: CAMPAIGNS_QUERY_KEY,
    queryFn: () => campaignService.getAll(1, 50),
  });
}

export function useCreateCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateCampaignDto) => campaignService.create(dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CAMPAIGNS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });
}

export function useUpdateCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateCampaignDto }) =>
      campaignService.update(id, dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CAMPAIGNS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });
}

export function useDeleteCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => campaignService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CAMPAIGNS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });
}

export function useLaunchCampaign() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => campaignService.launch(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CAMPAIGNS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });
}
