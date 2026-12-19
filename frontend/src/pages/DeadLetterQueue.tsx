import { AlertOctagon } from 'lucide-react';
import { PlaceholderPage } from '../components/common/PlaceholderPage';

export function DeadLetterQueue() {
  return (
    <PlaceholderPage
      title="Dead Letter Queue"
      description="Review permanently failed jobs and trigger manual recovery."
      phaseLabel="Phase 4"
      icon={AlertOctagon}
      plannedFeatures={[
        'Exhausted job inspection',
        'Failure payload & stack details',
        'Manual job requeue & recovery',
        'Purge & archive controls',
      ]}
    />
  );
}
