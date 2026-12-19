import { MailCheck } from 'lucide-react';
import { PlaceholderPage } from '../components/common/PlaceholderPage';

export function EmailJobs() {
  return (
    <PlaceholderPage
      title="Email Jobs"
      description="Inspect asynchronous Bull 4 email queue jobs in real time."
      phaseLabel="Phase 4"
      icon={MailCheck}
      plannedFeatures={[
        'Waiting & active job inspection',
        'Completed job delivery logs',
        'Failed job error traces',
        'Per-campaign queue filtering',
      ]}
    />
  );
}
