import { Card, CardTitle } from '@/components/ui/Card';
import { SelectInput } from '@/components/ui/Field';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { repos } from '@/data';
import type { UnitSystem, WeekStartDay } from '@/data/types';
import { useSettings } from '@/hooks/settingsContext';
import { WEEKDAY_NAMES } from '@/lib/dates';

const UNIT_OPTIONS = [
  { value: 'imperial', label: 'Imperial (lb, ft)' },
  { value: 'metric', label: 'Metric (kg, cm)' },
] as const satisfies readonly { value: UnitSystem; label: string }[];

export function PreferencesCard() {
  const settings = useSettings();
  return (
    <Card>
      <CardTitle>Preferences</CardTitle>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-muted">Units</span>
          <SegmentedControl
            label="Units"
            value={settings.units}
            options={UNIT_OPTIONS}
            onChange={(units) => void repos.settings.update({ units })}
          />
        </div>
        <SelectInput
          label="First day of the week"
          hint="Used for weekly weight averages and workout summaries."
          value={settings.weekStartsOn}
          onChange={(e) => void repos.settings.update({ weekStartsOn: Number(e.target.value) as WeekStartDay })}
        >
          {WEEKDAY_NAMES.map((name, i) => (
            <option key={name} value={i}>
              {name}
            </option>
          ))}
        </SelectInput>
      </div>
    </Card>
  );
}
