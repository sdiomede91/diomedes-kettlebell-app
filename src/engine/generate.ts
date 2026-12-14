import type { ProgrammedWorkout } from '@/data/programmed';
import { EXERCISES, LEVEL_RANK, type Exercise, type Focus, type Level, type Pattern } from '@/data/exercises';

import { aboutFor } from './about';
import { workoutName } from './names';
import { hashString, mulberry32 } from './random';
import { timelineDuration, buildTimeline } from './timer';
import {
  DAY_LABEL,
  focusForDay,
  type Block,
  type GenerateOptions,
  type SessionLength,
  type TrainingDayType,
  type Workout,
} from './types';

type Slots = { strength: Pattern[]; emom: Pattern[]; amrap: Pattern[] };

/**
 * Each training day has three jobs:
 *   1. Strength — paired sets with a rep range, rest 1–2 min (RPE 7–8)
 *   2. Conditioning — an EMOM rotating 3–4 movements (RPE 6–7)
 *   3. Finisher — a short AMRAP on longer days (RPE 8–9)
 */
const SLOTS: Record<TrainingDayType, Slots> = {
  upper: { strength: ['press', 'pull'], emom: ['ballistic', 'press', 'pull', 'core'], amrap: ['press', 'pull', 'core'] },
  lower: { strength: ['squat', 'hinge'], emom: ['ballistic', 'lunge', 'hinge', 'squat'], amrap: ['ballistic', 'lunge', 'carry'] },
  full: { strength: ['squat', 'press'], emom: ['ballistic', 'hinge', 'press', 'pull'], amrap: ['ballistic', 'squat', 'press'] },
  mobility: { strength: [], emom: [], amrap: [] },
};
const MOBILITY: Pattern[] = ['mobility', 'core', 'carry', 'mobility', 'core'];

/** Strength rounds and minutes for each block by session length (a strength round ≈ 3 min). */
const BUDGET: Record<SessionLength, { strengthRounds: number; emom: number; amrap: number; mobilityRounds: number }> = {
  15: { strengthRounds: 2, emom: 10, amrap: 0, mobilityRounds: 3 },
  20: { strengthRounds: 3, emom: 12, amrap: 0, mobilityRounds: 4 },
  30: { strengthRounds: 4, emom: 12, amrap: 6, mobilityRounds: 6 },
  45: { strengthRounds: 5, emom: 20, amrap: 10, mobilityRounds: 9 },
};

/** Self-paced strength sets: rest between rounds, and a time estimate per set. */
export const SET_REST_SEC = 90;
export const SET_EST_SEC = 45;

/** Rep ranges for strength sets. */
const STRENGTH_RANGE: Record<Pattern, string> = {
  ballistic: '8–10',
  press: '5–8',
  pull: '8–10',
  squat: '6–8',
  lunge: '6–8',
  hinge: '8–10',
  core: '6–8',
  carry: '30s',
  mobility: '5',
  custom: '6–8',
};

/** Single targets for the EMOM — low enough to leave rest inside each minute. */
const EMOM_REPS: Record<Pattern, string> = {
  ballistic: '15',
  press: '6',
  pull: '8',
  squat: '8',
  lunge: '5',
  hinge: '10',
  core: '6',
  carry: '30s',
  mobility: '5',
  custom: '8',
};

/** Finisher reps. */
const AMRAP_REPS: Record<Pattern, string> = { ...EMOM_REPS, ballistic: '12', hinge: '8' };

function repsFor(ex: Exercise, base: string): string {
  if (ex.id === 'turkish-get-up') return '1/side';
  if (ex.id === 'windmill') return '3/side';
  if (base.endsWith('s')) return base;
  // One-arm swings and snatches: fewer per side.
  if (ex.unilateral && ex.pattern === 'ballistic' && !base.includes('–')) return `${Math.max(5, Math.round(Number(base) / 2))}/side`;
  return ex.unilateral ? `${base}/side` : base;
}

class Picker {
  private used = new Set<string>();
  constructor(
    private rng: () => number,
    private focus: Focus | null,
    private maxLevel: Level,
  ) {}

  pick(pattern: Pattern): Exercise {
    const allowed = EXERCISES.filter((e) => e.generate !== false && LEVEL_RANK[e.level] <= LEVEL_RANK[this.maxLevel]);
    const tiers: Exercise[][] = [
      allowed.filter((e) => e.pattern === pattern && this.matchesFocus(e) && !this.used.has(e.id)),
      allowed.filter((e) => e.pattern === pattern && !this.used.has(e.id)),
      allowed.filter((e) => e.pattern === pattern),
      allowed.filter((e) => this.matchesFocus(e) && !this.used.has(e.id)),
      allowed,
    ];
    const pool = tiers.find((t) => t.length > 0)!;
    const ex = pool[Math.floor(this.rng() * pool.length)];
    this.used.add(ex.id);
    return ex;
  }

  private matchesFocus(e: Exercise) {
    return this.focus === null || e.focus.includes(this.focus);
  }
}

export function generateWorkout(opts: GenerateOptions): Workout {
  const { dateKey, dayType, minutes, maxLevel, shuffle = 0 } = opts;
  const seed = hashString(`${dateKey}|${dayType}|${minutes}|${maxLevel}|${shuffle}`);
  const rng = mulberry32(seed);
  const focus = focusForDay(dayType);
  const picker = new Picker(rng, focus, maxLevel);
  const budget = BUDGET[minutes];
  const slots = SLOTS[dayType];
  const blocks: Block[] = [];

  // No warm-up or cool-down blocks: the About text asks you to warm up on your own.
  if (dayType === 'mobility') {
    const ex = MOBILITY.map((p) => picker.pick(p));
    blocks.push({
      id: 'flow',
      title: 'Mobility Flow',
      format: 'INTERVAL',
      scheme: `${budget.mobilityRounds} rounds · 45s on / 15s off`,
      rounds: budget.mobilityRounds,
      workSec: 45,
      restSec: 15,
      exercises: ex.map((e) => ({ exerciseId: e.id, reps: e.pattern === 'carry' ? '45s' : undefined })),
      note: 'Slow and deliberate. Breathe through the range.',
      rpe: '3–4',
    });
  } else {
    // 1 — Strength: paired sets, rep range, rest between rounds
    const str = slots.strength.map((p) => picker.pick(p));
    blocks.push({
      id: 'strength',
      title: 'Strength',
      format: 'SETS',
      scheme: `${budget.strengthRounds} rounds · rest 1–2 min`,
      rounds: budget.strengthRounds,
      workSec: SET_EST_SEC,
      restSec: SET_REST_SEC,
      exercises: str.map((e) => ({ exerciseId: e.id, reps: repsFor(e, STRENGTH_RANGE[e.pattern]) })),
      note: 'Do one set of each, then rest. Leave 2–3 good reps in the tank.',
      rpe: '7–8',
      rest: '1–2 min between rounds',
    });

    // 2 — Conditioning: EMOM, one movement per minute
    const em = slots.emom.map((p) => picker.pick(p));
    blocks.push({
      id: 'emom',
      title: 'Conditioning',
      format: 'EMOM',
      scheme: `EMOM ${budget.emom} min`,
      rounds: budget.emom,
      workSec: 60,
      restSec: 0,
      exercises: em.map((e) => ({ exerciseId: e.id, reps: repsFor(e, EMOM_REPS[e.pattern]) })),
      note: 'A new movement each minute. Finish the reps, rest the remainder.',
      rpe: '6–7',
    });

    // 3 — Finisher: AMRAP on longer days
    if (budget.amrap > 0) {
      const am = slots.amrap.map((p) => picker.pick(p));
      blocks.push({
        id: 'amrap',
        title: 'Finisher',
        format: 'AMRAP',
        scheme: `AMRAP ${budget.amrap} min`,
        rounds: 1,
        workSec: budget.amrap * 60,
        restSec: 0,
        exercises: am.map((e) => ({ exerciseId: e.id, reps: repsFor(e, AMRAP_REPS[e.pattern]) })),
        note: 'As many rounds as possible. Quality over speed.',
        rpe: '8–9',
      });
    }
  }

  const workout: Workout = {
    id: `${dateKey}-${dayType}-${seed.toString(36)}`,
    dateKey,
    dayType,
    title: DAY_LABEL[dayType],
    name: workoutName(seed),
    about: [],
    blocks,
    totalSec: 0,
    seed,
  };
  workout.totalSec = timelineDuration(buildTimeline(workout));
  workout.about = aboutFor(workout);
  return workout;
}

/** A hand-programmed workout (data/programmed.ts) as a normal Workout. */
/** `id` names the workout (e.g. quick-<id>) so its setup is kept from day to day. */
export function buildProgrammed(dateKey: string, p: ProgrammedWorkout, id = `prog-${dateKey}`): Workout {
  const blocks: Block[] = p.blocks.map((b, i) => {
    const sets = b.format === 'SETS';
    const workSec = b.format === 'EMOM' ? 60 : b.format === 'AMRAP' ? (b.workSec ?? 600) : sets ? SET_EST_SEC : (b.workSec ?? 40);
    const restSec = b.format === 'INTERVAL' ? (b.restSec ?? 20) : sets ? (b.restSec ?? SET_REST_SEC) : 0;
    const scheme =
      b.format === 'EMOM'
        ? `EMOM ${b.rounds} min`
        : b.format === 'AMRAP'
          ? `AMRAP ${Math.round(workSec / 60)} min`
          : sets
            ? `${b.rounds} rounds · rest 1–2 min`
            : `${b.rounds} rounds · ${workSec}s on / ${restSec}s off`;
    return {
      id: `p${i}-${b.format.toLowerCase()}`,
      title: b.title,
      format: b.format,
      scheme,
      rounds: b.format === 'AMRAP' ? 1 : b.rounds,
      workSec,
      restSec,
      exercises: b.exercises.map((e) => ({ ...e })),
      rpe: b.rpe,
      rest: sets ? '1–2 min between rounds' : undefined,
    };
  });
  const workout: Workout = {
    id,
    dateKey,
    dayType: p.dayType,
    title: DAY_LABEL[p.dayType],
    name: p.name,
    blocks,
    about: p.about,
    totalSec: 0,
    seed: hashString(`prog|${dateKey}`),
  };
  workout.totalSec = timelineDuration(buildTimeline(workout));
  return workout;
}
