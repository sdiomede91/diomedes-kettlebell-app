import { EXERCISES } from '@/data/exercises';
import { NAME_MEANING } from '@/data/names';
import { PROGRAMMED } from '@/data/programmed';
import { formatLoad, resolveConfig, slotKey } from '@/engine/config';
import { buildProgrammed, generateWorkout } from '@/engine/generate';
import { buildTimeline } from '@/engine/timer';

const DAY = '2026-12-09';
const ctx = { sessions: [], unit: 'lb' as const, bells: [25, 35, 45, 53] };

describe('Tetraktys (9 Dec 2026)', () => {
  const w = buildProgrammed(DAY, PROGRAMMED[DAY]);

  it('is a 24-minute full-body EMOM', () => {
    expect(w.name).toBe('Tetraktys');
    expect(NAME_MEANING[w.name]).toMatch(/sacred four/);
    expect(w.dayType).toBe('full');
    expect(w.blocks).toHaveLength(1);
    expect(w.blocks[0].format).toBe('EMOM');
    expect(Math.round(w.totalSec / 60)).toBe(24);
    expect(w.about[0]).toMatch(/warm up/i);
  });

  it('rotates swing → squat → push-up → row each minute', () => {
    const minutes = buildTimeline(w).filter((p) => p.kind === 'work').map((p) => p.exerciseIds[0]);
    expect(minutes).toHaveLength(24);
    expect(minutes.slice(0, 5)).toEqual(['two-hand-swing', 'dumbbell-front-squat', 'bw-push-up', 'dumbbell-row', 'two-hand-swing']);
  });

  it('starts with the bells you have: 35 lb, 2 × 30 lb, bodyweight, 2 × 30 lb', () => {
    const cfg = resolveConfig(w, undefined, ctx);
    const b = w.blocks[0];
    const loads = b.exercises.map((e) => formatLoad(cfg[slotKey(b.id, e.exerciseId)].load, 'lb').main);
    expect(loads).toEqual(['35 lb', '2 × 30 lb', 'Bodyweight', '2 × 30 lb']);
    expect(b.exercises.map((e) => cfg[slotKey(b.id, e.exerciseId)].reps)).toEqual([20, 10, 12, 10]);
  });
});

describe('dumbbell and floor movements', () => {
  it('are never picked by the generator', () => {
    const off = new Set(EXERCISES.filter((e) => e.generate === false).map((e) => e.id));
    // The three dumbbell and floor movements, leg lifts and butterfly kicks (finishers only),
    // and the four kneeling and half get-up movements (low ceiling only).
    expect(off.size).toBe(9);
    for (let s = 0; s < 40; s++) {
      for (const dayType of ['upper', 'lower', 'full', 'mobility'] as const) {
        const g = generateWorkout({ dateKey: DAY, dayType, minutes: 30, maxLevel: 'advanced', shuffle: s });
        g.blocks.forEach((b) => b.exercises.forEach((e) => expect(off.has(e.exerciseId)).toBe(false)));
      }
    }
  });
});
