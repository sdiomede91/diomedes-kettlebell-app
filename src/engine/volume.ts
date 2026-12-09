/**
 * Weight moved: reps × load, added up as a workout is done. Kept in kg (never
 * rounded until it's shown) and shown in your unit.
 *  - A rep range counts its low end; timed work counts 0.
 *  - Bodyweight counts as a share of your bodyweight (push-up ≈ 64%) plus any
 *    weight you add. With no bodyweight in Settings, only the added weight counts.
 */
import { bwPercentFor, getExercise } from '@/data/exercises';
import type { WeightUnit } from '@/data/bells';

import { convert, type Bodyweight, type Load } from './config';
import type { Phase } from './timer';
import type { Block } from './types';

/** A change made mid-workout to one set or minute. */
export type Override = { reps?: string; load?: Load };

/** Reps actually done for a target: "8" → 8, "5/side" → 10, "6–8" → 6, "30s" → 0. */
export function repCount(reps?: string): number {
  if (!reps || /s$/.test(reps.trim())) return 0;
  const m = reps.match(/\d+/);
  if (!m) return 0;
  return Number(m[0]) * (reps.includes('/side') ? 2 : 1);
}

/** kg moved by one rep with this load. */
export function repLoadKg(load: Load, exerciseId: string | undefined, bw?: Bodyweight): number {
  if (load.kind === 'bell') return convert(load.value, load.unit, 'kg') * (load.count ?? 1);
  const extra = convert(load.extra ?? 0, load.unit, 'kg');
  const ex = exerciseId ? getExercise(exerciseId) : undefined;
  const body = bw && ex ? (convert(bw.value, bw.unit, 'kg') * bwPercentFor(ex)) / 100 : 0;
  return body + extra;
}

export function volumeKg(reps: string | undefined, load: Load | undefined, exerciseId?: string, bw?: Bodyweight): number {
  return load ? repCount(reps) * repLoadKg(load, exerciseId, bw) : 0;
}

/** Volume for one finished work phase (an AMRAP phase counts by rounds instead). */
export function phaseVolumeKg(phase: Phase, bw?: Bodyweight, o?: Override): number {
  if (phase.kind !== 'work') return 0;
  return volumeKg(o?.reps ?? phase.reps, o?.load ?? phase.load, phase.exerciseIds[0], bw);
}

/** One trip through a block's movements — an AMRAP round. Overrides are keyed by movement index. */
export function roundVolumeKg(block: Block, bw?: Bodyweight, overrides: Record<number, Override> = {}): number {
  return block.exercises.reduce((a, e, i) => a + volumeKg(overrides[i]?.reps ?? e.reps, overrides[i]?.load ?? e.load, e.exerciseId, bw), 0);
}

/** Total so far: every phase already finished, minus timed work that was skipped. Overrides are keyed by phase index. */
export function sessionVolumeKg(
  phases: Phase[],
  index: number,
  done: boolean,
  skipped: ReadonlySet<number>,
  bw?: Bodyweight,
  overrides: Record<number, Override> = {},
): number {
  const end = done ? phases.length : index;
  let total = 0;
  for (let i = 0; i < end; i++) if (!skipped.has(i)) total += phaseVolumeKg(phases[i], bw, overrides[i]);
  return total;
}

/**
 * Apply a change from phase `from` onward: the same movement, later in the same
 * section. Finished sets keep what was done.
 */
export function overrideFrom(phases: Phase[], from: number, change: Override, current: Record<number, Override>): Record<number, Override> {
  const at = phases[from];
  const next = { ...current };
  for (let i = from; i < phases.length; i++) {
    const ph = phases[i];
    if (ph.kind !== 'work' || ph.blockIndex !== at.blockIndex || ph.exerciseIds[0] !== at.exerciseIds[0]) continue;
    next[i] = { ...next[i], ...change };
  }
  return next;
}

/** "2,048 lb" */
export function formatVolume(kg: number, unit: WeightUnit): string {
  return `${Math.round(convert(kg, 'kg', unit)).toLocaleString('en-US')} ${unit}`;
}
