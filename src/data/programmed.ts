/**
 * Hand-programmed workouts, by date (YYYY-MM-DD). On a date listed here, the
 * Today workout is this one instead of a generated one. Add a new entry to
 * program another day.
 */
import type { Load } from '@/engine/config';
import type { BlockFormat, TrainingDayType } from '@/engine/types';

export type ProgrammedExercise = { exerciseId: string; reps?: string; load?: Load };
export type ProgrammedBlock = {
  title: string;
  format: Exclude<BlockFormat, 'WARMUP' | 'COOLDOWN'>;
  /** EMOM: minutes. INTERVAL / SETS: rounds. AMRAP: 1. */
  rounds: number;
  workSec?: number;
  restSec?: number;
  /** Target effort, e.g. "6–7". */
  rpe?: string;
  exercises: ProgrammedExercise[];
};
export type ProgrammedWorkout = {
  name: string;
  dayType: TrainingDayType;
  about: string[];
  blocks: ProgrammedBlock[];
};

export const PROGRAMMED: Record<string, ProgrammedWorkout> = {
  '2026-12-09': {
    name: 'Tetraktys',
    dayType: 'full',
    about: [
      'Warm up first. The dog walk counts — add a few halos and hip hinges before you start.',
      'Every minute on the minute, cycle through the four: swing, squat, push-up, row. Finish the reps, rest whatever is left of the minute. Six rounds, 24 minutes. Short on time? Stop after round five.',
      'The swings are light, so make every rep a hard hip snap, not a lift.',
      'If you finish with under 15 seconds left, break the set up. Too easy by round three? Swings to 25, squats to 12, push-ups to 15.',
    ],
    blocks: [
      {
        title: 'Full Body',
        format: 'EMOM',
        rounds: 24,
        rpe: '6–7',
        exercises: [
          { exerciseId: 'two-hand-swing', reps: '20', load: { kind: 'bell', value: 35, unit: 'lb' } },
          { exerciseId: 'dumbbell-front-squat', reps: '10', load: { kind: 'bell', value: 30, unit: 'lb', count: 2 } },
          { exerciseId: 'bw-push-up', reps: '12', load: { kind: 'bw', unit: 'lb' } },
          { exerciseId: 'dumbbell-row', reps: '10', load: { kind: 'bell', value: 30, unit: 'lb', count: 2 } },
        ],
      },
    ],
  },
};
