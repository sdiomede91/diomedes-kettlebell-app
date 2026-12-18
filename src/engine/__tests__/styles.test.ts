import { addDays } from '@/engine/date';
import { generateWorkout } from '@/engine/generate';
import { ALL_STYLES, enabledStyles, styleForDate, type WorkoutStyle } from '@/engine/styles';
import { advance, buildTimeline, remainingMs, skip, startTimer } from '@/engine/timer';
import type { SessionLength } from '@/engine/types';

const MON = '2026-11-16';

describe('styleForDate', () => {
  it('never repeats on back-to-back days with two or more styles on', () => {
    for (const list of [ALL_STYLES, ['classic', 'emom'] as WorkoutStyle[]]) {
      for (let i = 0; i < 60; i++) {
        expect(styleForDate(addDays(MON, i), list)).not.toBe(styleForDate(addDays(MON, i + 1), list));
      }
    }
  });

  it('uses every style on the list', () => {
    const seen = new Set(Array.from({ length: 10 }, (_, i) => styleForDate(addDays(MON, i))));
    expect(seen.size).toBe(ALL_STYLES.length);
  });

  it('treats no styles as all, and keeps one style every day', () => {
    expect(enabledStyles([])).toEqual(ALL_STYLES);
    expect(enabledStyles(undefined)).toEqual(ALL_STYLES);
    expect(styleForDate(MON, ['heavy'])).toBe('heavy');
    expect(styleForDate(addDays(MON, 1), ['heavy'])).toBe('heavy');
  });
});

describe('generateWorkout styles', () => {
  const base = { dateKey: MON, dayType: 'full' as const, minutes: 30 as SessionLength, maxLevel: 'intermediate' as const };

  it('classic keeps the same workout as before styles existed', () => {
    const w = generateWorkout(base);
    expect(generateWorkout({ ...base, style: 'classic' })).toEqual(w);
    expect(w.blocks.map((b) => b.format)).toEqual(['SETS', 'EMOM', 'AMRAP']);
  });

  it('builds each style its own way', () => {
    const formats = (style: WorkoutStyle) => generateWorkout({ ...base, style }).blocks.map((b) => b.format);
    expect(formats('emom')).toEqual(['EMOM']);
    expect(formats('amrap')).toEqual(['SETS', 'AMRAP', 'AMRAP']);
    expect(formats('heavy')).toEqual(['SETS', 'SETS', 'AMRAP']);
    expect(formats('intervals')).toEqual(['INTERVAL', 'AMRAP']);
  });

  it('makes the long EMOM 20–30 minutes on 20- and 30-minute days', () => {
    expect(generateWorkout({ ...base, minutes: 20, style: 'emom' }).blocks[0].rounds).toBe(20);
    expect(generateWorkout({ ...base, minutes: 30, style: 'emom' }).blocks[0].rounds).toBe(28);
  });

  it('keeps every style close to the session length', () => {
    for (const minutes of [15, 20, 30, 45] as SessionLength[]) {
      for (const style of ALL_STYLES) {
        const w = generateWorkout({ ...base, minutes, style });
        expect(w.totalSec / 60).toBeGreaterThan(minutes * 0.7);
        expect(w.totalSec / 60).toBeLessThan(minutes * 1.25);
      }
    }
  });

  it('mobility days ignore the style', () => {
    const w = generateWorkout({ ...base, dayType: 'mobility', style: 'heavy' });
    expect(w.style).toBeUndefined();
    expect(w.blocks[0].id).toBe('flow');
  });
});

describe('section gates', () => {
  const w = generateWorkout({ dateKey: MON, dayType: 'upper', minutes: 30, maxLevel: 'intermediate', style: 'classic' });
  const phases = buildTimeline(w);

  it('puts a Start gate before every section after the first', () => {
    const gates = phases.filter((p) => p.gate);
    expect(gates.map((g) => g.blockIndex)).toEqual([1, 2]);
    expect(phases[0].gate).toBeUndefined();
    for (const g of gates) expect(g).toMatchObject({ kind: 'ready', open: true, durationSec: 0 });
  });

  it('waits at the gate however long you take, then counts down', () => {
    const at = phases.findIndex((p) => p.gate);
    const T0 = 1_000_000;
    let s = { ...startTimer(T0), index: at };
    s = advance(s, phases, T0 + 10 * 60_000);
    expect(s.index).toBe(at);
    s = skip(s, phases, T0 + 10 * 60_000);
    expect(phases[s.index]).toMatchObject({ kind: 'ready', durationSec: 10 });
    expect(remainingMs(s, phases, T0 + 10 * 60_000 + 4000)).toBe(6000);
  });
});
