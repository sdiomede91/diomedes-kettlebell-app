/**
 * Low ceiling: trade every movement that needs standing headroom for one that
 * doesn't. Runs on a finished workout, so it covers generated days, Quick
 * sessions, hand-programmed days and finishers alike. Pure functions only.
 */
import { getExercise } from '@/data/exercises';

import type { BlockExercise, Workout } from './types';

type StandIn = { id: string; /** Reps when the original's don't carry over. */ reps?: string };

/** What takes over, best match first. The next one is used when the first is already in the workout. */
export const STAND_INS: Record<string, StandIn[]> = {
  'military-press': [{ id: 'half-kneeling-press' }, { id: 'tall-kneeling-press' }, { id: 'floor-press' }, { id: 'push-up' }],
  'push-press': [{ id: 'tall-kneeling-press' }, { id: 'half-kneeling-press' }, { id: 'floor-press' }, { id: 'push-up' }],
  'bottoms-up-press': [{ id: 'half-kneeling-press' }, { id: 'tall-kneeling-press' }, { id: 'floor-press' }, { id: 'push-up' }],
  thruster: [{ id: 'goblet-squat' }, { id: 'front-squat' }, { id: 'prying-goblet-squat' }],
  snatch: [{ id: 'high-pull' }, { id: 'one-hand-swing' }, { id: 'clean' }],
  'turkish-get-up': [{ id: 'half-get-up', reps: '2/side' }, { id: 'dead-bug', reps: '6' }, { id: 'russian-twist', reps: '10' }],
  windmill: [{ id: 'kneeling-windmill' }, { id: 'arm-bar' }, { id: 'dead-bug', reps: '6' }],
  'overhead-carry': [{ id: 'rack-carry' }, { id: 'farmer-carry' }],
};

/** Keep the target, but say "/side" only for one-sided movements. Timed work stays timed. */
function carryReps(reps: string | undefined, unilateral: boolean): string | undefined {
  if (!reps || /s$/.test(reps)) return reps;
  const base = reps.replace('/side', '');
  return unilateral ? `${base}/side` : base;
}

export function applyLowCeiling(w: Workout): Workout {
  const isOverhead = (id: string) => !!getExercise(id)?.overhead;
  const all = w.blocks.flatMap((b) => b.exercises.map((e) => e.exerciseId));
  if (!all.some(isOverhead)) return w;

  const used = new Set(all.filter((id) => !isOverhead(id)));
  const traded = new Map<string, string>();
  const blocks = w.blocks.map((b) => {
    // Slots are keyed by movement, so one section must never hold the same one twice.
    const inBlock = new Set(b.exercises.map((e) => e.exerciseId));
    return {
      ...b,
      exercises: b.exercises.map((e): BlockExercise => {
        if (!isOverhead(e.exerciseId)) return e;
        const options = STAND_INS[e.exerciseId] ?? [];
        const pick = options.find((o) => !used.has(o.id)) ?? options.find((o) => !inBlock.has(o.id));
        const next = pick && getExercise(pick.id);
        if (!next) return e;
        used.add(next.id);
        inBlock.add(next.id);
        traded.set(getExercise(e.exerciseId)!.name, next.name);
        return {
          exerciseId: next.id,
          reps: e.reps && pick.reps ? pick.reps : carryReps(e.reps, next.unilateral),
          load: next.bodyweight ? undefined : e.load,
          insteadOf: e.exerciseId,
        };
      }),
    };
  });
  if (!traded.size) return w;
  const list = [...traded].map(([from, to]) => `${to} for ${from}`).join(', ');
  return { ...w, blocks, about: [`Low ceiling is on: ${list}.`, ...w.about] };
}
