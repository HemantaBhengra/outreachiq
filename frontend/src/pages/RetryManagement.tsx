import { RefreshCw } from 'lucide-react';
import { PlaceholderPage } from '../components/common/PlaceholderPage';

export function RetryManagement() {
  return (
    <PlaceholderPage
      title="Retry Management"
      description="Track retry attempts, backoff schedules, and transient failures."
      phaseLabel="Phase 4"
      icon={RefreshCw}
      plannedFeatures={[
        'Retry attempt history',
        'Backoff & delay visibility',
        'Error classification',
        'Manual retry triggers',
      ]}
    />
  );
}
