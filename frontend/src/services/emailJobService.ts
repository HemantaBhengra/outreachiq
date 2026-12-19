import { api } from './api';

/**
 * Email job & DLQ service placeholder for Phase 4.
 * Will connect to Bull 4 job monitoring and recovery endpoints once available.
 */
export const emailJobService = {
  basePath: '/email-jobs',
  client: api,
};
