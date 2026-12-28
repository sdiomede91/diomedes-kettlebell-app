import { useMemo } from 'react';

import { applyLowCeiling } from '@/engine/ceiling';
import { resolveConfig, type WorkoutConfig } from '@/engine/config';
import { todayKey } from '@/engine/date';
import { FINISHER_BY_DATE } from '@/data/finishers';
import { PROGRAMMED } from '@/data/programmed';
import { QUICK_BY_ID, type QuickWorkout } from '@/data/quick';
import { applyFinisher } from '@/engine/finisher';
import { buildProgrammed, generateWorkout } from '@/engine/generate';
import { resolveDay } from '@/engine/rotation';
import { styleForDate, type WorkoutStyle } from '@/engine/styles';
import { DAY_LABEL, type DayType, type SessionLength, type TrainingDayType, type Workout } from '@/engine/types';
import { useStore } from '@/store';

/** Which workout: today's (from the rotation), a generated 15-minute quick one, one from the Quick catalog, or a chosen body part. */
export type WorkoutKind = 'today' | 'quick' | `quick:${string}` | TrainingDayType;

/** The catalog entry for a `quick:<id>` kind. */
export function quickFor(kind: WorkoutKind): QuickWorkout | undefined {
  return kind.startsWith('quick:') ? QUICK_BY_ID[kind.slice(6)] : undefined;
}

export const QUICK_MINUTES: SessionLength = 15;

export function isWorkoutKind(v: unknown): v is WorkoutKind {
  if (typeof v === 'string' && v.startsWith('quick:')) return !!QUICK_BY_ID[v.slice(6)];
  return v === 'today' || v === 'quick' || v === 'upper' || v === 'lower' || v === 'full' || v === 'mobility';
}

export function kindLabel(kind: WorkoutKind, day: DayType): string {
  if (kind === 'today') return 'Today';
  if (kind === 'quick') return `Quick · ${DAY_LABEL[day]}`;
  const q = quickFor(kind);
  if (q) return `Quick · ${q.minutes} min`;
  return DAY_LABEL[kind as TrainingDayType];
}

export type WorkoutState = {
  kind: WorkoutKind;
  today: string;
  /** Day type actually trained. */
  day: DayType;
  /** Day type the rotation schedules today. */
  scheduled: DayType;
  flexed: boolean;
  workout: Workout | null;
  /** Reps/load/swaps per slot — stored choices layered over defaults. */
  config: WorkoutConfig;
  /** Key for reshuffle(): each kind reshuffles on its own. */
  shuffleKey: string;
  /** Hand-programmed for today (data/programmed.ts): no reshuffle. */
  programmed: boolean;
  /** The finisher picked for this day: a finisher id, "auto" (the day's own) or "none". */
  finisherChoice: string;
  /** How today is built, and whether you picked it for this day. */
  style: WorkoutStyle;
  stylePicked: boolean;
};

/** `date` looks at another day's workout (e.g. tomorrow); defaults to today. */
export function useWorkout(kind: WorkoutKind = 'today', date?: string): WorkoutState {
  const today = date ?? todayKey();
  const settings = useStore((s) => s.settings);
  const flexOverrides = useStore((s) => s.flexOverrides);
  const shuffleKey = kind === 'today' ? today : `${today}:${kind}`;
  const shuffle = useStore((s) => s.shuffles[shuffleKey] ?? 0);
  // Your pick for this day, else one set ahead for the date, else the day's own.
  const finisherChoice = useStore((s) => s.finisherChoices[shuffleKey]) ?? (kind === 'today' ? FINISHER_BY_DATE[today] : undefined) ?? 'auto';
  const pickedStyle = useStore((s) => s.styleChoices[shuffleKey]);
  const style = pickedStyle ?? styleForDate(today, settings.styles);
  const sessions = useStore((s) => s.sessions);
  const configs = useStore((s) => s.configs);
  // Re-resolve when the user adds a movement, so a fresh swap shows at once.
  const custom = useStore((s) => s.customExercises);

  const r = resolveDay(settings.rotation, flexOverrides, today);
  const scheduled = r.scheduled;
  let day: DayType = r.day;
  let flexed = r.flexed;
  // A hand-programmed day replaces Today, unless you've flexed to something else.
  const quick = quickFor(kind);
  const prog = quick ?? (kind === 'today' && !r.flexed ? PROGRAMMED[today] : undefined);
  if (prog) day = prog.dayType;
  let minutes = settings.minutes;
  if (kind === 'quick') {
    day = r.day === 'rest' ? 'full' : r.day;
    minutes = QUICK_MINUTES;
  } else if (kind !== 'today' && !quick) {
    day = kind as TrainingDayType;
    flexed = kind !== scheduled;
  }

  const workout = useMemo(() => {
    const base = prog
      ? buildProgrammed(today, prog, quick ? `quick-${quick.id}` : undefined)
      : day === 'rest'
        ? null
        : generateWorkout({ dateKey: today, dayType: day, minutes, maxLevel: settings.maxLevel, shuffle, style });
    if (!base) return null;
    const full = applyFinisher(base, finisherChoice);
    return settings.lowCeiling ? applyLowCeiling(full) : full;
  }, [prog, quick, day, today, minutes, settings.maxLevel, shuffle, finisherChoice, style, settings.lowCeiling]);

  const stored = workout ? configs[workout.id]?.slots : undefined;
  const config = useMemo(
    () =>
      workout
        ? resolveConfig(workout, stored, { sessions, unit: settings.unit, bells: settings.bells[settings.unit] })
        : {},
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [workout, stored, sessions, settings.unit, settings.bells, custom],
  );

  return { kind, today, day, scheduled, flexed, workout, config, shuffleKey, programmed: !!prog, finisherChoice, style, stylePicked: !!pickedStyle };
}

/** Today's resolved day type, generated workout, and its configuration. */
export function useToday() {
  return useWorkout('today');
}
