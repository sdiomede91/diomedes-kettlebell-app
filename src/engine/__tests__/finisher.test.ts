import { FINISHER_BY_DATE, FINISHERS } from '@/data/finishers';
import { getExercise } from '@/data/exercises';

import { applyFinisher, finisherIndex } from '../finisher';
import { buildProgrammed, generateWorkout } from '../generate';
import { PROGRAMMED } from '@/data/programmed';

const today = () => generateWorkout({ dateKey: '2026-12-14', dayType: 'upper', minutes: 30, maxLevel: 'intermediate' });

describe('finishers', () => {
  it('every finisher uses movements in the catalog', () => {
    for (const f of FINISHERS) for (const e of f.exercises) expect(getExercise(e.exerciseId)).toBeDefined();
    for (const id of Object.values(FINISHER_BY_DATE)) expect(FINISHERS.some((f) => f.id === id)).toBe(true);
  });

  it('swaps the day’s finisher for leg lifts and butterfly kicks, 5 minutes', () => {
    const w = today();
    const before = w.blocks[finisherIndex(w)];
    expect(before.workSec).toBe(6 * 60);
    const s = applyFinisher(w, 'leg-lifts-butterfly');
    const b = s.blocks[finisherIndex(s)];
    expect(b.id).toBe(before.id);
    expect(b.workSec).toBe(5 * 60);
    expect(b.exercises).toEqual([
      { exerciseId: 'leg-lift', reps: '20' },
      { exerciseId: 'butterfly-kick', reps: '50' },
    ]);
    // The other blocks are untouched; the session is a minute shorter.
    expect(s.blocks.slice(0, -1)).toEqual(w.blocks.slice(0, -1));
    expect(s.totalSec).toBe(w.totalSec - 60);
  });

  it('keeps the day as it was on "auto"', () => {
    const w = today();
    expect(applyFinisher(w, 'auto')).toBe(w);
  });

  it('drops the finisher on "none"', () => {
    const s = applyFinisher(today(), 'none');
    expect(finisherIndex(s)).toBe(-1);
  });

  it('adds a finisher to a day that has none', () => {
    const short = generateWorkout({ dateKey: '2026-12-14', dayType: 'upper', minutes: 20, maxLevel: 'intermediate' });
    expect(finisherIndex(short)).toBe(-1);
    const s = applyFinisher(short, 'swing-push');
    expect(s.blocks[s.blocks.length - 1].title).toBe('Finisher');
    // Five minutes of work, plus the short get-ready before a new block.
    expect(s.totalSec - short.totalSec).toBeGreaterThanOrEqual(5 * 60);
    expect(s.totalSec - short.totalSec).toBeLessThan(5 * 60 + 30);
  });

  it('keeps a hand-programmed workout’s own About text', () => {
    const w = buildProgrammed('2026-12-09', PROGRAMMED['2026-12-09']);
    expect(applyFinisher(w, 'core-trio').about).toEqual(w.about);
  });

  it('leaves the new movements out of generated workouts', () => {
    for (let d = 1; d <= 28; d++) {
      const w = generateWorkout({ dateKey: `2026-12-${String(d).padStart(2, '0')}`, dayType: 'full', minutes: 45, maxLevel: 'advanced' });
      for (const b of w.blocks) for (const e of b.exercises) expect(['leg-lift', 'butterfly-kick']).not.toContain(e.exerciseId);
    }
  });
});
