import type { Focus, Level } from '@/data/exercises';

import type { Load } from './config';
import type { WorkoutStyle } from './styles';

export type DayType = 'upper' | 'lower' | 'full' | 'mobility' | 'rest';
export type TrainingDayType = Exclude<DayType, 'rest'>;
/** Index 0 = Sunday … 6 = Saturday (matches Date#getDay). */
export type Rotation = [DayType, DayType, DayType, DayType, DayType, DayType, DayType];
export type SessionLength = 15 | 20 | 30 | 45;

/** SETS = self-paced strength: do the reps, tap done, rest between rounds. */
export type BlockFormat = 'WARMUP' | 'EMOM' | 'INTERVAL' | 'AMRAP' | 'COOLDOWN' | 'SETS';

export type BlockExercise = {
  exerciseId: string;
  /** Rep target, e.g. "8", "5/side", "30s". Undefined = work for the whole interval. */
  reps?: string;
  /** Load chosen on the setup screen (set by applyConfig). */
  load?: Load;
  /** The overhead movement this one stands in for when Low ceiling is on. */
  insteadOf?: string;
};

export type Block = {
  id: string;
  title: string;
  format: BlockFormat;
  /** Short human description, e.g. "EMOM 10 min" or "3 rounds · 40s on / 20s off". */
  scheme: string;
  rounds: number;
  workSec: number;
  restSec: number;
  exercises: BlockExercise[];
  note?: string;
  /** Target effort, e.g. "7–8" (RPE 10 = nothing left). */
  rpe?: string;
  /** Rest guidance for self-paced sets, e.g. "1–2 min between rounds". */
  rest?: string;
};

export type Workout = {
  id: string;
  dateKey: string;
  dayType: TrainingDayType;
  title: string;
  /** Greek or Latin name, e.g. "Aretē" or "Amor Fati". */
  name: string;
  blocks: Block[];
  /** Paragraphs for the preview's About box: warm-up, rest and effort guidance. */
  about: string[];
  totalSec: number;
  seed: number;
  /** How the day is built (generated workouts only). */
  style?: WorkoutStyle;
};

export type GenerateOptions = {
  dateKey: string;
  dayType: TrainingDayType;
  minutes: SessionLength;
  maxLevel: Level;
  /** Bump to reshuffle the same day. */
  shuffle?: number;
  /** Defaults to classic. Ignored on mobility days. */
  style?: WorkoutStyle;
};

export const DAY_LABEL: Record<DayType, string> = {
  upper: 'Upper Body',
  lower: 'Lower Body',
  full: 'Full Body',
  mobility: 'Mobility',
  rest: 'Rest',
};

export const DAY_SHORT: Record<DayType, string> = {
  upper: 'Upper',
  lower: 'Lower',
  full: 'Full',
  mobility: 'Mobility',
  rest: 'Rest',
};

export function focusForDay(day: TrainingDayType): Focus | null {
  return day === 'mobility' ? null : day;
}
