import { getFinisher, type Finisher } from '@/data/finishers';

import { aboutFor } from './about';
import { buildTimeline, timelineDuration } from './timer';
import type { Block, Workout } from './types';

/** "auto" keeps the day's own finisher, "none" drops it, anything else is a finisher id. */
export type FinisherChoice = string;

/** The finisher is the last as-many-rounds-as-possible block. */
export function finisherIndex(w: Workout): number {
  for (let i = w.blocks.length - 1; i >= 0; i--) if (w.blocks[i].format === 'AMRAP') return i;
  return -1;
}

export function finisherBlock(f: Finisher, id = 'amrap'): Block {
  return {
    id,
    title: 'Finisher',
    format: 'AMRAP',
    scheme: `AMRAP ${f.minutes} min`,
    rounds: 1,
    workSec: f.minutes * 60,
    restSec: 0,
    exercises: f.exercises.map((e) => ({ ...e })),
    note: f.note,
    rpe: f.rpe,
  };
}

/** The workout with its finisher swapped, removed or added. Recomputes the length and the About text. */
export function applyFinisher(w: Workout, choice: FinisherChoice): Workout {
  if (choice === 'auto') return w;
  const at = finisherIndex(w);
  const blocks = [...w.blocks];
  if (choice === 'none') {
    if (at < 0) return w;
    blocks.splice(at, 1);
  } else {
    const f = getFinisher(choice);
    if (!f) return w;
    // Keep the block id, so reps and weights chosen for it stay attached.
    const b = finisherBlock(f, at >= 0 ? blocks[at].id : 'amrap');
    if (at >= 0) blocks[at] = b;
    else blocks.push(b);
  }
  const out: Workout = { ...w, blocks };
  out.totalSec = timelineDuration(buildTimeline(out));
  // Hand-programmed workouts keep their own words.
  if (!w.id.startsWith('prog-') && !w.id.startsWith('quick-')) out.about = aboutFor(out);
  return out;
}
