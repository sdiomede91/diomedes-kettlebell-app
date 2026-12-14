/**
 * Finishers: short, hard blocks to end a session. Any of these can replace the
 * finisher on any day (Swap finisher on the workout screen). Add one here to
 * make it available everywhere.
 */
export type Finisher = {
  id: string;
  name: string;
  /** Length in minutes. Done as many rounds as possible. */
  minutes: number;
  rpe?: string;
  /** One line on how to run it. */
  note: string;
  exercises: { exerciseId: string; reps: string }[];
};

export const FINISHERS: Finisher[] = [
  {
    id: 'leg-lifts-butterfly',
    name: 'Leg Lifts & Butterfly Kicks',
    minutes: 5,
    rpe: '8–9',
    note: 'Alternate for five minutes: 20 leg lifts, then 50 butterfly kicks. Back flat the whole time.',
    exercises: [
      { exerciseId: 'leg-lift', reps: '20' },
      { exerciseId: 'butterfly-kick', reps: '50' },
    ],
  },
  {
    id: 'swing-push',
    name: 'Swings & Push-Ups',
    minutes: 5,
    rpe: '8–9',
    note: 'Alternate: 15 hard swings, then 10 push-ups. Rest only when you must.',
    exercises: [
      { exerciseId: 'two-hand-swing', reps: '15' },
      { exerciseId: 'bw-push-up', reps: '10' },
    ],
  },
  {
    id: 'core-trio',
    name: 'Core Trio',
    minutes: 6,
    rpe: '7–8',
    note: 'Slow and controlled. Dead bugs, twists, leg lifts — repeat.',
    exercises: [
      { exerciseId: 'dead-bug', reps: '8' },
      { exerciseId: 'russian-twist', reps: '10' },
      { exerciseId: 'leg-lift', reps: '10' },
    ],
  },
  {
    id: 'goblet-halo',
    name: 'Goblet & Halo',
    minutes: 6,
    rpe: '8',
    note: 'Ten goblet squats, five halos each way. One bell, no setting it down if you can help it.',
    exercises: [
      { exerciseId: 'goblet-squat', reps: '10' },
      { exerciseId: 'halo', reps: '5' },
    ],
  },
  {
    id: 'snatch-five',
    name: 'Five-Minute Snatch',
    minutes: 5,
    rpe: '9',
    note: 'Five snatches a side, switch, repeat. Clean lockouts only.',
    exercises: [{ exerciseId: 'snatch', reps: '5/side' }],
  },
];

/** Finishers set ahead of time for a date. Swapping on the day still overrides it. */
export const FINISHER_BY_DATE: Record<string, string> = {
  '2026-12-14': 'leg-lifts-butterfly',
};

export function getFinisher(id: string): Finisher | undefined {
  return FINISHERS.find((f) => f.id === id);
}
