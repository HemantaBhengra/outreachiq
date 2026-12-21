export type StatusVariant =
  | 'draft'
  | 'active'
  | 'queued'
  | 'paused'
  | 'completed'
  | 'sent'
  | 'pending'
  | 'processing'
  | 'failed'
  | 'retrying'
  | 'dlq';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}
