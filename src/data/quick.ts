/**
 * The Quick catalog: short, hand-built sessions for days with little time.
 * Each opens on the workout screen like any other day (edit reps, weight,
 * swap movements, swap the finisher). Add one here to list it.
 */
import type { ProgrammedWorkout } from '@/data/programmed';

export type QuickFocus = 'full' | 'upper' | 'lower' | 'core' | 'mobility';

export type QuickWorkout = ProgrammedWorkout & {
  id: string;
  /** Rough length, shown on the card. */
  minutes: number;
  focus: QuickFocus;
  /** One line for the catalog card. */
  blurb: string;
};

export const QUICK_FOCUS_LABEL: Record<QuickFocus, string> = {
  full: 'Full body',
  upper: 'Upper',
  lower: 'Lower',
  core: 'Core',
  mobility: 'Mobility',
};

export const QUICK: QuickWorkout[] = [
  {
    id: 'swing-ladder',
    name: 'Kratos',
    minutes: 10,
    focus: 'full',
    dayType: 'full',
    blurb: 'Ten minutes of swings. Nothing else.',
    about: [
      'Every minute on the minute: 15 two-hand swings. Rest what is left of the minute.',
      'Every rep is a hard hip snap. If 15 feels easy by minute five, go to 20.',
    ],
    blocks: [{ title: 'Swings', format: 'EMOM', rounds: 10, rpe: '7', exercises: [{ exerciseId: 'two-hand-swing', reps: '15' }] }],
  },
  {
    id: 'press-pull',
    name: 'Atlas',
    minutes: 12,
    focus: 'upper',
    dayType: 'upper',
    blurb: 'Press, row, push-up. Shoulders and back.',
    about: ['Three movements, 40 seconds on and 20 off, four rounds.', 'Keep the ribs down on the press and the hips square on the row.'],
    blocks: [
      {
        title: 'Press & Pull',
        format: 'INTERVAL',
        rounds: 4,
        workSec: 40,
        restSec: 20,
        rpe: '7',
        exercises: [{ exerciseId: 'military-press' }, { exerciseId: 'bent-row' }, { exerciseId: 'bw-push-up' }],
      },
    ],
  },
  {
    id: 'hinge-squat',
    name: 'Herakles',
    minutes: 12,
    focus: 'lower',
    dayType: 'lower',
    blurb: 'Swing, squat, lunge. Legs done in twelve.',
    about: ['Every minute on the minute, cycle the three. Four rounds.', 'Finish the reps, then rest whatever is left of the minute.'],
    blocks: [
      {
        title: 'Hinge & Squat',
        format: 'EMOM',
        rounds: 12,
        rpe: '7',
        exercises: [
          { exerciseId: 'two-hand-swing', reps: '15' },
          { exerciseId: 'goblet-squat', reps: '10' },
          { exerciseId: 'reverse-lunge', reps: '6/side' },
        ],
      },
    ],
  },
  {
    id: 'core-eight',
    name: 'Aegis',
    minutes: 8,
    focus: 'core',
    dayType: 'full',
    blurb: 'Eight minutes of core. Leg lifts, kicks, dead bugs, twists.',
    about: ['Four movements, 30 seconds on and 15 off, three rounds.', 'Lower back stays on the floor for the leg lifts and kicks.'],
    blocks: [
      {
        title: 'Core',
        format: 'INTERVAL',
        rounds: 3,
        workSec: 30,
        restSec: 15,
        rpe: '7–8',
        exercises: [{ exerciseId: 'leg-lift' }, { exerciseId: 'butterfly-kick' }, { exerciseId: 'dead-bug' }, { exerciseId: 'russian-twist' }],
      },
    ],
  },
  {
    id: 'full-amrap',
    name: 'Nike',
    minutes: 15,
    focus: 'full',
    dayType: 'full',
    blurb: 'As many rounds as you can in fifteen.',
    about: ['One block, as many rounds as possible. Count your rounds with +1 round.', 'Pace it. The last five minutes should still look clean.'],
    blocks: [
      {
        title: 'The Grind',
        format: 'AMRAP',
        rounds: 1,
        workSec: 900,
        rpe: '8',
        exercises: [
          { exerciseId: 'two-hand-swing', reps: '10' },
          { exerciseId: 'goblet-squat', reps: '8' },
          { exerciseId: 'bw-push-up', reps: '8' },
          { exerciseId: 'dumbbell-row', reps: '8' },
        ],
      },
    ],
  },
  {
    id: 'mobility-flow',
    name: 'Hestia',
    minutes: 10,
    focus: 'mobility',
    dayType: 'mobility',
    blurb: 'Range and breath. For rest days and stiff mornings.',
    about: ['Slow and controlled. 40 seconds each, 10 seconds to move on.', 'Breathe through the nose. Nothing here should hurt.'],
    blocks: [
      {
        title: 'Flow',
        format: 'INTERVAL',
        rounds: 2,
        workSec: 40,
        restSec: 10,
        exercises: [
          { exerciseId: 'halo' },
          { exerciseId: 'prying-goblet-squat' },
          { exerciseId: 'hip-hinge-drill' },
          { exerciseId: 'cossack-squat' },
          { exerciseId: 'arm-bar' },
          { exerciseId: 'windmill' },
        ],
      },
    ],
  },
  {
    id: 'snatch-ten',
    name: 'Ares',
    minutes: 10,
    focus: 'full',
    dayType: 'full',
    blurb: 'Snatches on the minute. Lungs and grip.',
    about: ['Every minute on the minute: 8 snatches, 4 each hand. Ten minutes.', 'Punch through at the top so the bell doesn’t flip onto the wrist.'],
    blocks: [{ title: 'Snatch', format: 'EMOM', rounds: 10, rpe: '8', exercises: [{ exerciseId: 'snatch', reps: '4/side' }] }],
  },
  {
    id: 'no-bell',
    name: 'Spartan',
    minutes: 12,
    focus: 'full',
    dayType: 'full',
    blurb: 'No bell needed. Floor and bodyweight only.',
    about: ['Four movements, 40 seconds on and 20 off, three rounds.', 'Hotel room, garage, back yard. No excuses.'],
    blocks: [
      {
        title: 'Bodyweight',
        format: 'INTERVAL',
        rounds: 3,
        workSec: 40,
        restSec: 20,
        rpe: '7',
        exercises: [{ exerciseId: 'bw-push-up' }, { exerciseId: 'reverse-lunge', load: { kind: 'bw', unit: 'kg' } }, { exerciseId: 'leg-lift' }, { exerciseId: 'butterfly-kick' }],
      },
    ],
  },
];

export const QUICK_BY_ID: Record<string, QuickWorkout> = Object.fromEntries(QUICK.map((q) => [q.id, q]));
