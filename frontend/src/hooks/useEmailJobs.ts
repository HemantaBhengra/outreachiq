import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { emailJobService } from '../services/emailJobService';

const EMAIL_JOBS_KEY = ['email-jobs'] as const;
const RETRIES_KEY = ['email-jobs', 'retries'] as const;
const DLQ_KEY = ['email-jobs', 'dlq'] as const;

export function useEmailJobs() {
  return useQuery({ queryKey: EMAIL_JOBS_KEY, queryFn: emailJobService.getAll, refetchInterval: 5000 });
}

export function useRetries() {
  return useQuery({ queryKey: RETRIES_KEY, queryFn: emailJobService.getRetries, refetchInterval: 5000 });
}

export function useDeadLetters() {
  return useQuery({ queryKey: DLQ_KEY, queryFn: emailJobService.getDeadLetters, refetchInterval: 5000 });
}

export function useRetryEmailJob() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: emailJobService.retry,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: EMAIL_JOBS_KEY });
      void client.invalidateQueries({ queryKey: RETRIES_KEY });
    },
  });
}

export function useRecoverDeadLetter() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: emailJobService.recover,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: EMAIL_JOBS_KEY });
      void client.invalidateQueries({ queryKey: RETRIES_KEY });
      void client.invalidateQueries({ queryKey: DLQ_KEY });
    },
  });
}
