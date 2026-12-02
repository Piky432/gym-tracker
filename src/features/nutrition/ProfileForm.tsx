import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Card, CardTitle } from '@/components/ui/Card';
import { Toggle } from '@/components/ui/Field';
import { NumberField } from '@/components/ui/NumberField';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { repos } from '@/data';
import type { ActivityLevel, BulkRate, CutRate, Goal, Profile, Sex, WeightEntry } from '@/data/types';
import { useSettings } from '@/hooks/settingsContext';
import { fromISODate } from '@/lib/dates';
import { ACTIVITY_LEVELS } from '@/lib/nutrition';
import { cmToFtIn, formatWeight, fromDisplayWeight, ftInToCm, roundTo, toDisplayWeight, weightUnit } from '@/lib/units';
import { latestSevenDayAverage } from '@/lib/weightStats';
import { cn } from '@/utils/cn';

interface FormState {
  sex: Sex;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  useTrackerWeight: boolean;
  activity: ActivityLevel;
  goal: Goal;
  cutRate: CutRate;
  bulkRate: BulkRate;
  bodyFatPct: number | null;
  bmrFormula: 'mifflin' | 'katch';
}

function initialState(p: Profile | null): FormState {
  return {
    sex: p?.sex ?? 'male',
    age: p?.age ?? null,
    heightCm: p?.heightCm ?? null,
    weightKg: p?.weightKg ?? null,
    useTrackerWeight: p?.useTrackerWeight ?? true,
    activity: p?.activity ?? 1.55,
    goal: p?.goal ?? 'maintain',
    cutRate: p?.cutRate ?? 'moderate',
    bulkRate: p?.bulkRate ?? 'lean',
    bodyFatPct: p?.bodyFatPct ?? null,
    bmrFormula: p?.bmrFormula ?? 'mifflin',
  };
}

const GOALS = [
  { value: 'cut', label: 'Lose fat' },
  { value: 'maintain', label: 'Maintain' },
  { value: 'bulk', label: 'Build muscle' },
] as const satisfies readonly { value: Goal; label: string }[];
const CUT_RATES = [
  { value: 'mild', label: 'Mild −250' },
  { value: 'moderate', label: 'Moderate −500' },
  { value: 'aggressive', label: 'Aggr. −750' },
] as const satisfies readonly { value: CutRate; label: string }[];
const BULK_RATES = [
  { value: 'lean', label: 'Lean +250' },
  { value: 'standard', label: 'Standard +500' },
] as const satisfies readonly { value: BulkRate; label: string }[];

export function ProfileForm({ profile, entries }: { profile: Profile | null; entries: WeightEntry[] | undefined }) {
  const { units } = useSettings();
  const [f, setF] = useState<FormState>(() => initialState(profile));
  // Adopt changes saved elsewhere (e.g. tapping a goal in "Compare goals").
  const [prevProfile, setPrevProfile] = useState(profile);
  if (profile !== prevProfile) {
    setPrevProfile(profile);
    if (profile) setF(initialState(profile));
  }
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }));

  const trackerAvg = entries ? latestSevenDayAverage(entries) : null;
  const usingTracker = f.useTrackerWeight && trackerAvg !== null;
  const effectiveWeight = usingTracker ? trackerAvg.avgKg : f.weightKg;

  const valid =
    f.age !== null && f.age >= 13 && f.age <= 100 &&
    f.heightCm !== null && f.heightCm >= 100 && f.heightCm <= 250 &&
    effectiveWeight !== null && effectiveWeight >= 30 && effectiveWeight <= 350 &&
    (f.bodyFatPct === null || (f.bodyFatPct >= 3 && f.bodyFatPct <= 60));

  // Autosave whenever the form is valid (debounced).
  const serialized = JSON.stringify(f);
  useEffect(() => {
    if (!valid || effectiveWeight === null) return;
    const t = setTimeout(() => {
      void (async () => {
        const current = await repos.profile.get();
        await repos.profile.save({
          id: 'me',
          proteinGPerLb: current?.proteinGPerLb,
          fatPct: current?.fatPct,
          sex: f.sex,
          age: Math.round(f.age as number),
          heightCm: f.heightCm as number,
          // Keep a manual snapshot even when using tracker data, as a fallback.
          weightKg: f.weightKg ?? effectiveWeight,
          useTrackerWeight: f.useTrackerWeight,
          activity: f.activity,
          goal: f.goal,
          cutRate: f.cutRate,
          bulkRate: f.bulkRate,
          bodyFatPct: f.bodyFatPct ?? undefined,
          bmrFormula: f.bodyFatPct !== null ? f.bmrFormula : undefined,
        });
      })();
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serialized, valid, effectiveWeight]);

  const ftIn = f.heightCm !== null ? cmToFtIn(f.heightCm) : null;
  const [ft, setFt] = useState<number | null>(ftIn?.ft ?? null);
  const [inch, setInch] = useState<number | null>(ftIn?.in ?? null);
  const updateImperialHeight = (nf: number | null, ni: number | null) => {
    setFt(nf);
    setInch(ni);
    set('heightCm', nf !== null ? ftInToCm(nf, ni ?? 0) : null);
  };

  return (
    <Card>
      <CardTitle action={valid ? <span className="text-xs text-success">Saved automatically</span> : undefined}>
        Your profile
      </CardTitle>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-muted">Biological sex</span>
          <SegmentedControl
            label="Biological sex"
            value={f.sex}
            options={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }]}
            onChange={(v) => set('sex', v)}
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <NumberField label="Age" value={f.age} onValueChange={(v) => set('age', v)} inputMode="numeric" suffix="yr" />
          {units === 'imperial' ? (
            <>
              <NumberField label="Height" value={ft} onValueChange={(v) => updateImperialHeight(v, inch)} inputMode="numeric" suffix="ft" />
              <NumberField label="Inches" value={inch} onValueChange={(v) => updateImperialHeight(ft, v)} suffix="in" />
            </>
          ) : (
            <NumberField
              label="Height"
              className="col-span-2"
              value={f.heightCm !== null ? roundTo(f.heightCm, 1) : null}
              onValueChange={(v) => set('heightCm', v)}
              suffix="cm"
            />
          )}
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-border p-3">
          <Toggle
            label="Use my weight tracker"
            description={
              trackerAvg
                ? `7-day average: ${formatWeight(trackerAvg.avgKg, units)} (through ${format(fromISODate(trackerAvg.date), 'MMM d')})`
                : 'No weigh-ins yet — enter your weight below.'
            }
            checked={f.useTrackerWeight}
            onChange={(v) => set('useTrackerWeight', v)}
          />
          {!usingTracker && (
            <NumberField
              label="Current weight"
              value={f.weightKg !== null ? roundTo(toDisplayWeight(f.weightKg, units), 2) : null}
              onValueChange={(v) => set('weightKg', v === null ? null : fromDisplayWeight(v, units))}
              suffix={weightUnit(units)}
            />
          )}
        </div>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-medium text-muted">Activity level</legend>
          {ACTIVITY_LEVELS.map((a) => (
            <label
              key={a.value}
              className={cn(
                'flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2.5',
                f.activity === a.value ? 'border-accent bg-accent/10' : 'border-border',
              )}
            >
              <span>
                <span className="block font-medium">{a.label}</span>
                <span className="block text-xs text-muted">{a.description}</span>
              </span>
              <span className="text-sm text-muted tabular-nums">×{a.value}</span>
              <input
                type="radio"
                name="activity"
                className="sr-only"
                checked={f.activity === a.value}
                onChange={() => set('activity', a.value)}
              />
            </label>
          ))}
        </fieldset>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-muted">Goal</span>
          <SegmentedControl label="Goal" value={f.goal} options={GOALS} onChange={(v) => set('goal', v)} />
          {f.goal === 'cut' && (
            <SegmentedControl label="Cut rate" value={f.cutRate} options={CUT_RATES} onChange={(v) => set('cutRate', v)} />
          )}
          {f.goal === 'bulk' && (
            <SegmentedControl label="Bulk rate" value={f.bulkRate} options={BULK_RATES} onChange={(v) => set('bulkRate', v)} />
          )}
        </div>

        <div className="flex flex-col gap-2">
          <NumberField
            label="Body fat % (optional)"
            hint="Unlocks the Katch-McArdle formula, which can be more accurate if you know your body fat."
            value={f.bodyFatPct}
            onValueChange={(v) => set('bodyFatPct', v)}
            suffix="%"
          />
          {f.bodyFatPct !== null && (
            <SegmentedControl
              label="BMR formula"
              value={f.bmrFormula}
              options={[{ value: 'mifflin', label: 'Mifflin-St Jeor' }, { value: 'katch', label: 'Katch-McArdle' }]}
              onChange={(v) => set('bmrFormula', v)}
            />
          )}
        </div>
        {!valid && (
          <p className="text-sm text-warn">
            Fill in age (13–100), height and weight to see your targets.
          </p>
        )}
      </div>
    </Card>
  );
}
