import { Users } from 'lucide-react';
import { PlaceholderPage } from '../components/common/PlaceholderPage';

export function Leads() {
  return (
    <PlaceholderPage
      title="Leads"
      description="Manage recipient contacts, companies, and campaign assignments."
      phaseLabel="Phase 3"
      icon={Users}
      plannedFeatures={[
        'Add, edit, and delete leads',
        'Search & status filtering',
        'Bulk CSV import',
        'Campaign assignment',
      ]}
    />
  );
}
