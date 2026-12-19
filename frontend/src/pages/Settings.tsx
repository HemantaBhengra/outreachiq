import { Settings as SettingsIcon } from 'lucide-react';
import { PlaceholderPage } from '../components/common/PlaceholderPage';

export function Settings() {
  return (
    <PlaceholderPage
      title="Settings"
      description="Configure workspace preferences, sender defaults, and API integration."
      phaseLabel="Upcoming"
      icon={SettingsIcon}
      plannedFeatures={[
        'Account & profile management',
        'Sender identity configuration',
        'API & webhook settings',
        'Notification preferences',
      ]}
    />
  );
}
