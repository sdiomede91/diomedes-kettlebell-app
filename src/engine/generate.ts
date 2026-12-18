import type { ProgrammedWorkout } from '@/data/programmed';
import { EXERCISES, LEVEL_RANK, type Exercise, type Focus, type Level, type Pattern } from '@/data/exercises';

import { aboutFor } from './about';
import { workoutName } from './names';
import { hashString, mulberry32 } from './random';
import type { WorkoutStyle } from './styles';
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

/** Lower reps for heavy days: pick a bell you could do about two more reps with. */
const HEAVY_RANGE: Record<Pattern, string> = {
  ...STRENGTH_RANGE,
  ballistic: '6–8',
  press: '3–5',
  pull: '5–8',
  squat: '4–6',
  lunge: '5–6',
  hinge: '5–8',
  core: '5–6',
};

/** Second heavy section, after the main pair. */
const HEAVY_B: Record<Exclude<TrainingDayType, 'mobility'>, Pattern[]> = {
  upper: ['pull', 'core'],
  lower: ['lunge', 'ballistic'],
  full: ['hinge', 'pull'],
};

/** Movements for intervals: a four-station circuit. */
const CIRCUIT: Record<Exclude<TrainingDayType, 'mobility'>, Pattern[]> = {
  upper: ['ballistic', 'press', 'pull', 'core'],
  lower: ['ballistic', 'squat', 'lunge', 'hinge'],
  full: ['ballistic', 'squat', 'press', 'pull'],
};

/** Minutes and rounds for each style, by session length. 0 leaves the section out. */
const LONG_EMOM: Record<SessionLength, number> = { 15: 16, 20: 20, 30: 28, 45: 40 };
const AMRAP_DAY: Record<SessionLength, { strengthRounds: number; amrap: number; finisher: number }> = {
  15: { strengthRounds: 2, amrap: 8, finisher: 0 },
  20: { strengthRounds: 3, amrap: 12, finisher: 0 },
  30: { strengthRounds: 4, amrap: 12, finisher: 5 },
  45: { strengthRounds: 5, amrap: 16, finisher: 10 },
};
const HEAVY_DAY: Record<SessionLength, { a: number; b: number; finisher: number }> = {
  15: { a: 3, b: 3, finisher: 0 },
  20: { a: 4, b: 4, finisher: 0 },
  30: { a: 4, b: 4, finisher: 6 },
  45: { a: 6, b: 5, finisher: 10 },
};
const INTERVAL_DAY: Record<SessionLength, { rounds: number; finisher: number }> = {
  15: { rounds: 4, finisher: 0 },
  20: { rounds: 5, finisher: 0 },
  30: { rounds: 5, finisher: 6 },
  45: { rounds: 8, finisher: 10 },
};

type Ctx = { picker: Picker };

function setsBlock(ctx: Ctx, o: { id: string; title: string; patterns: Pattern[]; rounds: number; range: Record<Pattern, string>; rpe: string; note: string }): Block {
  const ex = o.patterns.map((p) => ctx.picker.pick(p));
  return {
    id: o.id,
    title: o.title,
    format: 'SETS',
    scheme: `${o.rounds} rounds · rest 1–2 min`,
    rounds: o.rounds,
    workSec: SET_EST_SEC,
    restSec: SET_REST_SEC,
    exercises: ex.map((e) => ({ exerciseId: e.id, reps: repsFor(e, o.range[e.pattern]) })),
    note: o.note,
    rpe: o.rpe,
    rest: '1–2 min between rounds',
  };
}

function emomBlock(ctx: Ctx, o: { id: string; title: string; patterns: Pattern[]; minutes: number; note?: string }): Block {
  const ex = o.patterns.map((p) => ctx.picker.pick(p));
  return {
    id: o.id,
    title: o.title,
    format: 'EMOM',
    scheme: `EMOM ${o.minutes} min`,
    rounds: o.minutes,
    workSec: 60,
    restSec: 0,
    exercises: ex.map((e) => ({ exerciseId: e.id, reps: repsFor(e, EMOM_REPS[e.pattern]) })),
    note: o.note ?? 'A new movement each minute. Finish the reps, rest the remainder.',
    rpe: '6–7',
  };
}

function amrapBlock(ctx: Ctx, o: { id: string; title: string; patterns: Pattern[]; minutes: number; rpe?: string; note?: string }): Block {
  const ex = o.patterns.map((p) => ctx.picker.pick(p));
  return {
    id: o.id,
    title: o.title,
    format: 'AMRAP',
    scheme: `AMRAP ${o.minutes} min`,
    rounds: 1,
    workSec: o.minutes * 60,
    restSec: 0,
    exercises: ex.map((e) => ({ exerciseId: e.id, reps: repsFor(e, AMRAP_REPS[e.pattern]) })),
    note: o.note ?? 'As many rounds as possible. Quality over speed.',
    rpe: o.rpe ?? '8–9',
  };
}

const STRENGTH_NOTE = 'Do one set of each, then rest. Leave 2–3 good reps in the tank.';
const HEAVY_NOTE = 'Heavier bell, fewer reps. One set of each, then rest. Stop a rep or two short of failing.';

/** The sections for a training day in the given style. */
function styleBlocks(ctx: Ctx, day: Exclude<TrainingDayType, 'mobility'>, style: WorkoutStyle, minutes: SessionLength): Block[] {
  const slots = SLOTS[day];
  const finisher = (min: number) => (min > 0 ? [amrapBlock(ctx, { id: 'amrap', title: 'Finisher', patterns: slots.amrap, minutes: min })] : []);

  if (style === 'emom') {
    const em = LONG_EMOM[minutes];
    return [
      emomBlock(ctx, {
        id: 'emom',
        title: 'The Long EMOM',
        patterns: slots.emom,
        minutes: em,
        note: `Four movements, one each minute, ${em / 4} times through. Finish the reps, rest the remainder.`,
      }),
    ];
  }

  if (style === 'amrap') {
    const b = AMRAP_DAY[minutes];
    return [
      setsBlock(ctx, { id: 'strength', title: 'Strength', patterns: slots.strength, rounds: b.strengthRounds, range: STRENGTH_RANGE, rpe: '7–8', note: STRENGTH_NOTE }),
      amrapBlock(ctx, { id: 'metcon', title: 'Conditioning', patterns: slots.emom.slice(0, 3), minutes: b.amrap, rpe: '7–8', note: 'As many rounds as you can. Find a pace you can hold the whole way.' }),
      ...finisher(b.finisher),
    ];
  }

  if (style === 'heavy') {
    const b = HEAVY_DAY[minutes];
    return [
      setsBlock(ctx, { id: 'heavy-a', title: 'Heavy A', patterns: slots.strength, rounds: b.a, range: HEAVY_RANGE, rpe: '8', note: HEAVY_NOTE }),
      setsBlock(ctx, { id: 'heavy-b', title: 'Heavy B', patterns: HEAVY_B[day], rounds: b.b, range: HEAVY_RANGE, rpe: '7–8', note: HEAVY_NOTE }),
      ...finisher(b.finisher),
    ];
  }

  if (style === 'intervals') {
    const b = INTERVAL_DAY[minutes];
    const ex = CIRCUIT[day].map((p) => ctx.picker.pick(p));
    return [
      {
        id: 'circuit',
        title: 'Intervals',
        format: 'INTERVAL',
        scheme: `${b.rounds} rounds · 40s on / 20s off`,
        rounds: b.rounds,
        workSec: 40,
        restSec: 20,
        exercises: ex.map((e) => ({ exerciseId: e.id })),
        note: 'Steady reps for the full 40 seconds. Single-arm work switches sides at the beep.',
        rpe: '7–8',
      },
      ...finisher(b.finisher),
    ];
  }

  // Classic: strength, a short EMOM, a finisher on longer days.
  const b = BUDGET[minutes];
  return [
    setsBlock(ctx, { id: 'strength', title: 'Strength', patterns: slots.strength, rounds: b.strengthRounds, range: STRENGTH_RANGE, rpe: '7–8', note: STRENGTH_NOTE }),
    emomBlock(ctx, { id: 'emom', title: 'Conditioning', patterns: slots.emom, minutes: b.emom }),
    ...finisher(b.amrap),
  ];
}

export function generateWorkout(opts: GenerateOptions): Workout {
  const { dateKey, dayType, minutes, maxLevel, shuffle = 0, style = 'classic' } = opts;
  // Classic keeps the seed it always had, so existing days don't change.
  const seed = hashString(`${dateKey}|${dayType}|${minutes}|${maxLevel}|${shuffle}${style === 'classic' ? '' : `|${style}`}`);
  const rng = mulberry32(seed);
  const focus = focusForDay(dayType);
  const picker = new Picker(rng, focus, maxLevel);
  const blocks: Block[] = [];

  // No warm-up or cool-down blocks: the About text asks you to warm up on your own.
  if (dayType === 'mobility') {
    const rounds = BUDGET[minutes].mobilityRounds;
    const ex = MOBILITY.map((p) => picker.pick(p));
    blocks.push({
      id: 'flow',
      title: 'Mobility Flow',
      format: 'INTERVAL',
      scheme: `${rounds} rounds · 45s on / 15s off`,
      rounds,
      workSec: 45,
      restSec: 15,
      exercises: ex.map((e) => ({ exerciseId: e.id, reps: e.pattern === 'carry' ? '45s' : undefined })),
      note: 'Slow and deliberate. Breathe through the range.',
      rpe: '3–4',
    });
  } else {
    blocks.push(...styleBlocks({ picker }, dayType, style, minutes));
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
    style: dayType === 'mobility' ? undefined : style,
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
