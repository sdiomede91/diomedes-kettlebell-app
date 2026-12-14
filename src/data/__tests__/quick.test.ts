import { getExercise } from '@/data/exercises';
import { QUICK, QUICK_BY_ID } from '@/data/quick';
import { buildProgrammed } from '@/engine/generate';

describe('quick catalog', () => {
  it('has unique ids', () => {
    expect(new Set(QUICK.map((q) => q.id)).size).toBe(QUICK.length);
  });

  it.each(QUICK.map((q) => [q.id, q] as const))('%s uses real movements and runs near its length', (id, q) => {
    for (const b of q.blocks) for (const e of b.exercises) expect(getExercise(e.exerciseId)).toBeDefined();
    const w = buildProgrammed('2026-12-14', q, `quick-${id}`);
    expect(w.id).toBe(`quick-${id}`);
    expect(Math.abs(w.totalSec / 60 - q.minutes)).toBeLessThanOrEqual(3);
  });

  it('looks up by id', () => {
    expect(QUICK_BY_ID[QUICK[0].id]).toBe(QUICK[0]);
    expect(QUICK_BY_ID.nope).toBeUndefined();
  });
});
