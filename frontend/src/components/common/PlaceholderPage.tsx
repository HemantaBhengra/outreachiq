import type { LucideIcon } from 'lucide-react';
import { Clock } from 'lucide-react';
import { Card } from './Card';

interface PlaceholderPageProps {
  title: string;
  description: string;
  phaseLabel: string;
  icon: LucideIcon;
  plannedFeatures: string[];
}

export function PlaceholderPage({
  title,
  description,
  phaseLabel,
  icon: Icon,
  plannedFeatures,
}: PlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="mt-0.5 text-xs text-[#64748B]">{description}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5F9] px-2.5 py-1 text-xs font-medium text-slate-700">
          <Clock className="h-3.5 w-3.5 text-[#64748B]" />
          {phaseLabel}
        </span>
      </div>

      <Card className="p-6">
        <div className="flex max-w-xl flex-col items-start">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F1F5F9] text-slate-700">
            <Icon className="h-4.5 w-4.5" />
          </div>
          <h2 className="mt-4 text-sm font-semibold text-slate-900">
            Module scheduled for upcoming phase
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
            This section is part of the OutreachIQ application shell and will be
            implemented in the corresponding phase.
          </p>

          <div className="mt-5 w-full border-t border-[#E2E8F0] pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Planned capabilities
            </p>
            <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {plannedFeatures.map((feature) => (
                <li
                  key={feature}
                  className="flex items-center gap-2 text-xs text-slate-700"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#635BFF]" />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}
