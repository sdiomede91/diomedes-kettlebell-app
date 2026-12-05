import { WORKOUT_NAMES } from '@/data/names';

import { mulberry32 } from './random';

/** One Greek or Latin name per workout, fixed by its seed. The word list lives in data/names.ts. */
export function workoutName(seed: number): string {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  return WORKOUT_NAMES[Math.floor(rng() * WORKOUT_NAMES.length)].name;
}
