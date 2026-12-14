/**
 * Per-workout configuration: the reps and load chosen for each movement before
 * a session starts. Pure functions only — no React, no storage.
 */
import { BELLS, type WeightUnit } from '@/data/bells';
import { bwPercentFor, getExercise, type Exercise } from '@/data/exercises';

import type { BlockExercise, Workout } from './types';

export type Load =
  | { kind: 'bw'; extra?: number; unit: WeightUnit }
  /** count 2 = doubles (one bell in each hand); value is per bell. */
  | { kind: 'bell'; value: number; unit: WeightUnit; count?: 1 | 2 };

export type SlotConfig = {
  reps: number | null;
  load: Load;
  /** Replacement movement, when the user swapped the generated one. */
  exerciseId?: string;
};
export type WorkoutConfig = Record<string, SlotConfig>;
export type Bodyweight = { value: number; unit: WeightUnit };

/** Minimal shape of a logged entry, so this module doesn't depend on the store. */
export type LoggedEntry = { exerciseId: string; weight?: number; unit?: WeightUnit };

export const LB_PER_KG = 2.20462;

export function slotKey(blockId: string, exerciseId: string) {
  return `${blockId}:${exerciseId}`;
}

export function convert(value: number, from: WeightUnit, to: WeightUnit): number {
  if (from === to) return value;
  return from === 'kg' ? value * LB_PER_KG : value / LB_PER_KG;
}

/** Round for display: whole numbers, or one decimal under 10. */
export function roundWeight(v: number): number {
  return v < 10 ? Math.round(v * 10) / 10 : Math.round(v);
}

export function loadKg(load: Load): number {
  if (load.kind === 'bw') return convert(load.extra ?? 0, load.unit, 'kg');
  return convert(load.value, load.unit, 'kg') * (load.count ?? 1);
}

/** "8/side" → 8, "10" → 10, "30s" or undefined → null (time-based). */
/** A rep range such as "6–8" or "8-10/side". */
export function isRange(reps?: string): boolean {
  return !!reps && /\d\s*[–-]\s*\d/.test(reps);
}

export function parseReps(reps?: string): number | null {
  // Timed ("30s") and ranges ("6–8") have no single number: null keeps the original text.
  if (!reps || /s$/.test(reps.trim()) || isRange(reps)) return null;
  const m = reps.match(/\d+/);
  return m ? Number(m[0]) : null;
}

export function repsLabel(reps: number | null, original?: string): string {
  if (reps === null) return original && (/s$/.test(original) || isRange(original)) ? original : '—';
  return original?.includes('/side') ? `${reps}/side` : String(reps);
}

/** Reps label for a slot. A swapped-in movement decides for itself whether it's per side. */
export function slotRepsLabel(c: SlotConfig, be: BlockExercise): string {
  const swapped = c.exerciseId ? getExercise(c.exerciseId) : undefined;
  if (!swapped || c.reps === null) return repsLabel(c.reps, be.reps);
  return swapped.unilateral ? `${c.reps}/side` : String(c.reps);
}

/** Percent of bodyweight moved, for bodyweight movements. */
export function bodyweightPercent(load: Load, bw?: Bodyweight): number | null {
  if (load.kind !== 'bw' || !bw || bw.value <= 0) return null;
  const bwKg = convert(bw.value, bw.unit, 'kg');
  return Math.round(((bwKg + loadKg(load)) / bwKg) * 100);
}

/** Main label for a load in the display unit, plus an optional secondary line. */
export function formatLoad(load: Load, unit: WeightUnit, bw?: Bodyweight, exerciseId?: string): { main: string; sub?: string } {
  const other: WeightUnit = unit === 'kg' ? 'lb' : 'kg';
  if (load.kind === 'bell') {
    const v = roundWeight(convert(load.value, load.unit, unit));
    const o = roundWeight(convert(load.value, load.unit, other));
    const x = load.count === 2 ? '2 × ' : '';
    return { main: `${x}${v} ${unit}`, sub: `≈ ${x}${o} ${other}` };
  }
  const extra = load.extra ? roundWeight(convert(load.extra, load.unit, unit)) : 0;
  const ex = exerciseId ? getExercise(exerciseId) : undefined;
  if (ex) {
    // "Bodyweight" over "64% · 50 kg": the share of you one rep moves, and roughly how much that is.
    const share = bwPercentFor(ex);
    const main = extra ? `Bodyweight +${extra} ${unit}` : 'Bodyweight';
    // Small, fast movements (butterfly kicks) count as reps, not weight.
    if (share === 0 && !extra) return { main, sub: 'reps only' };
    const moved = bw ? roundWeight(convert(bw.value, bw.unit, unit) * (share / 100) + extra) : null;
    return { main, sub: moved !== null ? `${share}% · ${moved} ${unit}` : `${share}% of you` };
  }
  const pct = bodyweightPercent(load, bw);
  const main = extra ? `Bodyweight +${extra} ${unit}` : 'Bodyweight';
  return { main, sub: pct !== null ? `${pct}%` : undefined };
}

/** Compact one-line label, e.g. for the session player: "16 kg", "Bodyweight", "Bodyweight +8 kg". */
export function shortLoad(load: Load, unit: WeightUnit): string {
  if (load.kind === 'bell') return `${load.count === 2 ? '2×' : ''}${roundWeight(convert(load.value, load.unit, unit))} ${unit}`;
  return load.extra ? `Bodyweight +${roundWeight(convert(load.extra, load.unit, unit))} ${unit}` : 'Bodyweight';
}

function lastLogged(sessions: { entries: LoggedEntry[] }[], exerciseId: string, fallbackUnit: WeightUnit): Load | undefined {
  for (const s of sessions) {
    const e = s.entries.find((x) => x.exerciseId === exerciseId && x.weight !== undefined);
    if (e) return { kind: 'bell', value: e.weight!, unit: e.unit ?? fallbackUnit };
  }
  return undefined;
}

export function defaultSlot(
  ex: Exercise,
  be: BlockExercise,
  ctx: { sessions: { entries: LoggedEntry[] }[]; unit: WeightUnit; bells: number[] },
): SlotConfig {
  const reps = parseReps(be.reps);
  if (ex.bodyweight) return { reps, load: { kind: 'bw', unit: ctx.unit } };
  const last = lastLogged(ctx.sessions, ex.id, ctx.unit);
  if (last) return { reps, load: last };
  const owned = [...ctx.bells].sort((a, b) => a - b);
  const value = owned[1] ?? owned[0] ?? BELLS[ctx.unit][4];
  return { reps, load: { kind: 'bell', value, unit: ctx.unit } };
}

/** Full config for a workout: stored choices layered over defaults. */
export function resolveConfig(
  workout: Workout,
  stored: WorkoutConfig | undefined,
  ctx: Parameters<typeof defaultSlot>[2],
): WorkoutConfig {
  const out: WorkoutConfig = {};
  for (const b of workout.blocks) {
    for (const be of b.exercises) {
      const key = slotKey(b.id, be.exerciseId);
      const saved = stored?.[key];
      if (saved) {
        out[key] = saved;
        continue;
      }
      const ex = getExercise(be.exerciseId);
      // A hand-programmed workout sets its own starting load.
      if (ex) out[key] = be.load ? { reps: parseReps(be.reps), load: be.load } : defaultSlot(ex, be, ctx);
    }
  }
  return out;
}

/** Bake the chosen reps and loads into the workout the session player runs. */
export function applyConfig(workout: Workout, config: WorkoutConfig): Workout {
  return {
    ...workout,
    blocks: workout.blocks.map((b) => ({
      ...b,
      exercises: b.exercises.map((be) => {
        const c = config[slotKey(b.id, be.exerciseId)];
        if (!c) return be;
        const exerciseId = c.exerciseId ?? be.exerciseId;
        // Warm-up and cool-down are light and timed: only a swap applies there.
        if (b.format === 'WARMUP' || b.format === 'COOLDOWN') return { ...be, exerciseId };
        const label = slotRepsLabel(c, be);
        return { ...be, exerciseId, reps: label === '—' ? be.reps : label, load: c.load };
      }),
    })),
  };
}

/**
 * Swap a slot to another movement. Reps carry over; the load resets to the new
 * movement's default (bodyweight for bodyweight movements, else your usual bell).
 * Swapping back to the original clears the swap.
 */
export function swapSlot(
  slot: SlotConfig,
  original: BlockExercise,
  next: Exercise,
  ctx: Parameters<typeof defaultSlot>[2],
): SlotConfig {
  const fresh = defaultSlot(next, original, ctx);
  const out: SlotConfig = { ...fresh, reps: slot.reps };
  if (next.id !== original.exerciseId) out.exerciseId = next.id;
  return out;
}
