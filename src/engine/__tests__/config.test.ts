import { EXERCISE_BY_ID, getExercise, makeCustomExercise, registerCustomExercises } from '@/data/exercises';
import { WORKOUT_NAMES } from '@/data/names';
import {
  applyConfig,
  shortLoad,
  slotRepsLabel,
  swapSlot,
  bodyweightPercent,
  convert,
  defaultSlot,
  formatLoad,
  parseReps,
  repsLabel,
  resolveConfig,
  roundWeight,
  slotKey,
} from '@/engine/config';
import { generateWorkout } from '@/engine/generate';

const ctx = { sessions: [], unit: 'kg' as const, bells: [12, 16, 20, 24] };
const MON = '2026-11-16';

describe('workout names', () => {
  it('are deterministic and change on reshuffle', () => {
    const base = { dateKey: MON, dayType: 'upper' as const, minutes: 30 as const, maxLevel: 'intermediate' as const };
    const a = generateWorkout(base);
    expect(WORKOUT_NAMES.map((n) => n.name)).toContain(a.name);
    expect(a.name.split(' ').length).toBeLessThanOrEqual(3);
    expect(generateWorkout(base).name).toBe(a.name);
    const names = new Set(Array.from({ length: 12 }, (_, i) => generateWorkout({ ...base, shuffle: i }).name));
    expect(names.size).toBeGreaterThan(3);
  });
});

describe('reps', () => {
  it('parses rep strings', () => {
    expect(parseReps('8')).toBe(8);
    expect(parseReps('5/side')).toBe(5);
    expect(parseReps('30s')).toBeNull();
    expect(parseReps(undefined)).toBeNull();
  });
  it('labels keep per-side and time targets', () => {
    expect(repsLabel(6, '5/side')).toBe('6/side');
    expect(repsLabel(null, '40s')).toBe('40s');
    expect(repsLabel(null)).toBe('—');
  });
});

describe('units', () => {
  it('round-trips 53 lb through kg', () => {
    expect(roundWeight(convert(convert(53, 'lb', 'kg'), 'kg', 'lb'))).toBe(53);
    expect(roundWeight(convert(53, 'lb', 'kg'))).toBe(24);
  });
  it('formats bell loads in either unit', () => {
    const l = { kind: 'bell', value: 16, unit: 'kg' } as const;
    expect(formatLoad(l, 'kg')).toEqual({ main: '16 kg', sub: '≈ 35 lb' });
    expect(formatLoad(l, 'lb')).toEqual({ main: '35 lb', sub: '≈ 16 kg' });
  });
  it('shows bodyweight movements as % of bodyweight', () => {
    const bw = { value: 200, unit: 'lb' } as const;
    expect(bodyweightPercent({ kind: 'bw', unit: 'lb' }, bw)).toBe(100);
    expect(bodyweightPercent({ kind: 'bw', extra: 20, unit: 'lb' }, bw)).toBe(110);
    expect(formatLoad({ kind: 'bw', extra: 20, unit: 'lb' }, 'lb', bw)).toEqual({ main: 'Bodyweight +20 lb', sub: '110%' });
    expect(formatLoad({ kind: 'bw', unit: 'kg' }, 'kg')).toEqual({ main: 'Bodyweight', sub: undefined });
  });
});

describe('defaults', () => {
  it('bodyweight movements default to bodyweight', () => {
    const s = defaultSlot(EXERCISE_BY_ID['push-up'], { exerciseId: 'push-up', reps: '5' }, ctx);
    expect(s).toEqual({ reps: 5, load: { kind: 'bw', unit: 'kg' } });
  });
  it('bell movements use the last logged weight, in the unit it was logged', () => {
    const sessions = [{ entries: [{ exerciseId: 'goblet-squat', weight: 53, unit: 'lb' as const }] }];
    const s = defaultSlot(EXERCISE_BY_ID['goblet-squat'], { exerciseId: 'goblet-squat', reps: '8' }, { ...ctx, sessions });
    expect(s.load).toEqual({ kind: 'bell', value: 53, unit: 'lb' });
  });
  it('otherwise the second-smallest bell owned', () => {
    const s = defaultSlot(EXERCISE_BY_ID['goblet-squat'], { exerciseId: 'goblet-squat', reps: '8' }, ctx);
    expect(s.load).toEqual({ kind: 'bell', value: 16, unit: 'kg' });
  });
});

describe('applyConfig', () => {
  it('bakes chosen reps and loads into main blocks only', () => {
    const w = generateWorkout({ dateKey: MON, dayType: 'lower', minutes: 30, maxLevel: 'intermediate' });
    const emom = w.blocks.find((b) => b.format === 'EMOM')!;
    const first = emom.exercises[0];
    const cfg = resolveConfig(w, { [slotKey(emom.id, first.exerciseId)]: { reps: 12, load: { kind: 'bell', value: 53, unit: 'lb' } } }, ctx);
    const out = applyConfig(w, cfg);
    const ex = out.blocks.find((b) => b.id === emom.id)!.exercises[0];
    expect(ex.load).toEqual({ kind: 'bell', value: 53, unit: 'lb' });
    expect(parseReps(ex.reps)).toBe(12);
  });
});

describe('quick sessions', () => {
  it('a 15-minute session lands near 15 minutes', () => {
    const w = generateWorkout({ dateKey: MON, dayType: 'full', minutes: 15, maxLevel: 'intermediate' });
    expect(w.totalSec / 60).toBeGreaterThan(11);
    expect(w.totalSec / 60).toBeLessThan(19);
  });
});

describe('doubles', () => {
  it('formats two bells', () => {
    const l = { kind: 'bell', value: 16, unit: 'kg', count: 2 } as const;
    expect(formatLoad(l, 'kg')).toEqual({ main: '2 × 16 kg', sub: '≈ 2 × 35 lb' });
    expect(shortLoad(l, 'kg')).toBe('2×16 kg');
  });
});

describe('swaps', () => {
  const w = generateWorkout({ dateKey: MON, dayType: 'upper', minutes: 30, maxLevel: 'intermediate' });
  const emom = w.blocks.find((b) => b.format === 'EMOM')!;
  const be = emom.exercises[0];
  const key = slotKey(emom.id, be.exerciseId);

  it('puts any catalog movement in a slot, keeping reps', () => {
    const cfg = resolveConfig(w, undefined, ctx);
    const swapped = swapSlot({ ...cfg[key], reps: 9 }, be, EXERCISE_BY_ID['reverse-lunge'], ctx);
    expect(swapped.exerciseId).toBe('reverse-lunge');
    expect(swapped.reps).toBe(9);
    expect(slotRepsLabel(swapped, be)).toBe('9/side');
    const out = applyConfig(w, { ...cfg, [key]: swapped });
    expect(out.blocks.find((b) => b.id === emom.id)!.exercises[0].exerciseId).toBe('reverse-lunge');
  });

  it('swapping back to the original clears the swap', () => {
    const cfg = resolveConfig(w, undefined, ctx);
    const there = swapSlot(cfg[key], be, EXERCISE_BY_ID['push-up'], ctx);
    expect(there.load).toEqual({ kind: 'bw', unit: 'kg' });
    const back = swapSlot(there, be, EXERCISE_BY_ID[be.exerciseId], ctx);
    expect(back.exerciseId).toBeUndefined();
  });

  it('works with a movement the user added', () => {
    const db = makeCustomExercise('  Dumbbell   Floor Press ', false);
    expect(db.id).toBe('custom-dumbbell-floor-press');
    expect(db.name).toBe('Dumbbell Floor Press');
    registerCustomExercises([db]);
    expect(getExercise(db.id)?.name).toBe('Dumbbell Floor Press');
    const cfg = resolveConfig(w, undefined, ctx);
    const s = swapSlot(cfg[key], be, db, ctx);
    expect(s.load.kind).toBe('bell');
    const out = applyConfig(w, { ...cfg, [key]: s });
    expect(out.blocks.find((b) => b.id === emom.id)!.exercises[0].exerciseId).toBe(db.id);
    registerCustomExercises([]);
  });

  it('swaps apply in the conditioning EMOM too', () => {
    const circ = w.blocks.find((b) => b.format === 'EMOM')!;
    const ck = slotKey(circ.id, circ.exercises[0].exerciseId);
    const cfg = resolveConfig(w, undefined, ctx);
    const out = applyConfig(w, { ...cfg, [ck]: { ...cfg[ck], exerciseId: 'halo' } });
    expect(out.blocks.find((b) => b.id === circ.id)!.exercises[0].exerciseId).toBe('halo');
  });
});

describe('no warm-up or cool-down', () => {
  it.each([15, 20, 30, 45] as const)('%i-minute sessions are main work only, near their length', (minutes) => {
    for (const dayType of ['upper', 'lower', 'full', 'mobility'] as const) {
      const w = generateWorkout({ dateKey: MON, dayType, minutes, maxLevel: 'intermediate' });
      expect(w.blocks.some((b) => b.format === 'WARMUP' || b.format === 'COOLDOWN')).toBe(false);
      expect(Math.abs(w.totalSec / 60 - minutes)).toBeLessThan(1.5);
      expect(w.about[0]).toMatch(/warm up/i);
    }
  });
});

describe('rep ranges', () => {
  it('keep the range until a set number is picked', () => {
    expect(parseReps('6–8')).toBeNull();
    expect(parseReps('8-10/side')).toBeNull();
    expect(repsLabel(null, '6–8')).toBe('6–8');
    expect(repsLabel(7, '6–8')).toBe('7');
    expect(repsLabel(6, '6–8/side')).toBe('6/side');
  });
});
