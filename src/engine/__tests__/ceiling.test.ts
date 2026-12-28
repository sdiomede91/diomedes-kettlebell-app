import { EXERCISES, getExercise, LEVEL_RANK, type Level } from '@/data/exercises';
import { FINISHERS } from '@/data/finishers';
import { QUICK, QUICK_BY_ID } from '@/data/quick';
import { applyLowCeiling, STAND_INS } from '@/engine/ceiling';
import { addDays } from '@/engine/date';
import { applyFinisher } from '@/engine/finisher';
import { buildProgrammed, generateWorkout } from '@/engine/generate';
import { ALL_STYLES } from '@/engine/styles';
import type { Workout } from '@/engine/types';

const MON = '2026-11-16';

/** Nothing overhead left, no section with the same movement twice, reps that match the movement. */
function check(before: Workout) {
  const w = applyLowCeiling(before);
  for (const b of w.blocks) {
    const ids = b.exercises.map((e) => e.exerciseId);
    ids.forEach((id) => expect(getExercise(id)?.overhead).toBeFalsy());
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of b.exercises) {
      if (!e.insteadOf || !e.reps || e.reps.endsWith('s')) continue;
      expect(e.reps.endsWith('/side')).toBe(getExercise(e.exerciseId)!.unilateral);
    }
  }
  expect(w.totalSec).toBe(before.totalSec);
}

describe('low ceiling', () => {
  it('has stand-ins for every overhead movement, none of them overhead or harder', () => {
    for (const e of EXERCISES.filter((x) => x.overhead)) {
      expect(STAND_INS[e.id]?.length).toBeGreaterThan(0);
      for (const s of STAND_INS[e.id]) {
        const next = getExercise(s.id)!;
        expect(next.overhead).toBeFalsy();
        expect(LEVEL_RANK[next.level]).toBeLessThanOrEqual(LEVEL_RANK[e.level]);
      }
    }
  });

  it('clears every generated workout, in every style, length and level', () => {
    for (let i = 0; i < 25; i++)
      for (const dayType of ['upper', 'lower', 'full', 'mobility'] as const)
        for (const style of ALL_STYLES)
          for (const minutes of [15, 30] as const)
            for (const maxLevel of ['base', 'intermediate', 'advanced'] as Level[])
              check(generateWorkout({ dateKey: addDays(MON, i), dayType, minutes, maxLevel, style }));
  });

  it('clears Quick sessions and finishers', () => {
    for (const q of QUICK) for (const f of FINISHERS) check(applyFinisher(buildProgrammed(MON, q, `quick-${q.id}`), f.id));
  });

  it('kneels the press, squats the thruster, and says so', () => {
    const w = buildProgrammed(MON, {
      name: 'Test',
      dayType: 'full',
      about: ['Own words.'],
      blocks: [
        {
          title: 'A',
          format: 'EMOM',
          rounds: 9,
          exercises: [
            { exerciseId: 'military-press', reps: '6/side' },
            { exerciseId: 'thruster', reps: '8' },
            { exerciseId: 'push-press', reps: '6/side' },
          ],
        },
      ],
    });
    const out = applyLowCeiling(w);
    expect(out.blocks[0].exercises).toMatchObject([
      { exerciseId: 'half-kneeling-press', reps: '6/side', insteadOf: 'military-press' },
      { exerciseId: 'goblet-squat', reps: '8', insteadOf: 'thruster' },
      { exerciseId: 'tall-kneeling-press', reps: '6/side', insteadOf: 'push-press' },
    ]);
    expect(out.about).toEqual(['Low ceiling is on: Half-Kneeling Press for Strict Press, Goblet Squat for Thruster, Tall-Kneeling Press for Push Press.', 'Own words.']);
  });

  it('leaves a workout with nothing overhead alone', () => {
    const w = buildProgrammed(MON, QUICK_BY_ID['swing-ladder']);
    expect(applyLowCeiling(w)).toBe(w);
  });
});
