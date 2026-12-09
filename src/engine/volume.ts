/**
 * Weight moved: reps × load, added up as a workout is done. Kept in kg; shown in your unit.
 * Conservative on purpose: a rep range counts its low end, timed work counts 0,
 * and bodyweight counts only the weight you add (a vest or a bell).
 */
import { convert, loadKg, type Load } from './config';
import type { WeightUnit } from '@/data/bells';
import type { Phase } from './timer';
import type { Block } from './types';

/** Reps actually done for a target: "8" → 8, "5/side" → 10, "6–8" → 6, "30s" → 0. */
export function repCount(reps?: string): number {
  if (!reps || /s$/.test(reps.trim())) return 0;
  const m = reps.match(/\d+/);
  if (!m) return 0;
  return Number(m[0]) * (reps.includes('/side') ? 2 : 1);
}

export function volumeKg(reps: string | undefined, load: Load | undefined): number {
  return load ? repCount(reps) * loadKg(load) : 0;
}

/** Volume for one finished work phase (an AMRAP phase counts by rounds instead). */
export function phaseVolumeKg(phase: Phase): number {
  return phase.kind === 'work' ? volumeKg(phase.reps, phase.load) : 0;
}

/** One trip through a block's movements — an AMRAP round. */
export function roundVolumeKg(block: Block): number {
  return block.exercises.reduce((a, e) => a + volumeKg(e.reps, e.load), 0);
}

/** Total so far: every phase already finished, minus timed work that was skipped. */
export function sessionVolumeKg(phases: Phase[], index: number, done: boolean, skipped: ReadonlySet<number>): number {
  const end = done ? phases.length : index;
  let total = 0;
  for (let i = 0; i < end; i++) if (!skipped.has(i)) total += phaseVolumeKg(phases[i]);
  return total;
}

/** "2,048 lb" */
export function formatVolume(kg: number, unit: WeightUnit): string {
  return `${Math.round(convert(kg, 'kg', unit)).toLocaleString('en-US')} ${unit}`;
}
