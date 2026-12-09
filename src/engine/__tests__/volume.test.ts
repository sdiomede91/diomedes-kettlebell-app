import { generateWorkout } from '@/engine/generate';
import { applyConfig, resolveConfig } from '@/engine/config';
import { buildTimeline } from '@/engine/timer';
import { bwPercentFor, makeCustomExercise } from '@/data/exercises';
import { formatVolume, overrideFrom, repCount, roundVolumeKg, sessionVolumeKg, volumeKg } from '@/engine/volume';

describe('weight moved', () => {
  it('counts reps conservatively', () => {
    expect(repCount('8')).toBe(8);
    expect(repCount('5/side')).toBe(10);
    expect(repCount('6–8')).toBe(6);
    expect(repCount('6–8/side')).toBe(12);
    expect(repCount('30s')).toBe(0);
    expect(repCount(undefined)).toBe(0);
  });

  it('multiplies by the load in kg', () => {
    expect(volumeKg('10', { kind: 'bell', value: 16, unit: 'kg' })).toBe(160);
    expect(volumeKg('10', { kind: 'bell', value: 16, unit: 'kg', count: 2 })).toBe(320);
    expect(volumeKg('10', { kind: 'bell', value: 35, unit: 'lb' })).toBeCloseTo(158.76, 1);
    expect(volumeKg('12', { kind: 'bw', unit: 'kg' })).toBe(0);
    expect(volumeKg('10', { kind: 'bw', extra: 10, unit: 'kg' })).toBe(100);
    expect(volumeKg('10', undefined)).toBe(0);
  });

  it('shows the total in your unit', () => {
    expect(formatVolume(2048, 'kg')).toBe('2,048 kg');
    expect(formatVolume(100, 'lb')).toBe('220 lb');
  });

  it('adds finished phases, skips skipped ones, and counts AMRAP by rounds', () => {
    const w = generateWorkout({ dateKey: '2026-12-07', dayType: 'upper', minutes: 30, maxLevel: 'intermediate' });
    const cfg = resolveConfig(w, undefined, { sessions: [], unit: 'kg', bells: [12, 16, 20] });
    const run = applyConfig(w, cfg);
    const phases = buildTimeline(run);
    const first = phases[1];
    const v1 = volumeKg(first.reps, first.load);
    expect(sessionVolumeKg(phases, 1, false, new Set())).toBe(0);
    expect(sessionVolumeKg(phases, 2, false, new Set())).toBe(v1);
    expect(sessionVolumeKg(phases, 2, false, new Set([1]))).toBe(0);
    const amrap = run.blocks.find((b) => b.format === 'AMRAP')!;
    expect(roundVolumeKg(amrap)).toBeGreaterThan(0);
  });
});

describe('weight moved: bodyweight and mid-workout changes', () => {
  const bw = { value: 78, unit: 'kg' as const };

  it('counts bodyweight as a share of your bodyweight', () => {
    // 12 push-ups × 64% × 78 kg
    expect(volumeKg('12', { kind: 'bw', unit: 'kg' }, 'bw-push-up', bw)).toBeCloseTo(12 * 0.64 * 78, 5);
    // plus a 10 kg vest
    expect(volumeKg('10', { kind: 'bw', extra: 10, unit: 'kg' }, 'bw-push-up', bw)).toBeCloseTo(10 * (0.64 * 78 + 10), 5);
    // no bodyweight in Settings → only the added weight
    expect(volumeKg('12', { kind: 'bw', unit: 'kg' }, 'bw-push-up')).toBe(0);
  });

  it('guesses a share for your own bodyweight movements', () => {
    expect(bwPercentFor(makeCustomExercise('Pull-Ups', true))).toBe(100);
    expect(bwPercentFor(makeCustomExercise('Ring Dips', true))).toBe(95);
    expect(bwPercentFor(makeCustomExercise('Air Squat', true))).toBe(70);
    expect(bwPercentFor(makeCustomExercise('Bear Crawl', true))).toBe(65);
  });

  it('a change applies to this set and later ones, not finished ones', () => {
    const w = generateWorkout({ dateKey: '2026-12-07', dayType: 'upper', minutes: 30, maxLevel: 'intermediate' });
    const run = applyConfig(w, resolveConfig(w, undefined, { sessions: [], unit: 'kg', bells: [12, 16, 20] }));
    const phases = buildTimeline(run);
    // Strength: phases 1,2 = round 1; 3 = rest; 4,5 = round 2 …
    const o = overrideFrom(phases, 4, { reps: '3' }, {});
    expect(Object.keys(o).map(Number)).not.toContain(1);
    expect(o[4]).toEqual({ reps: '3' });
    const all = sessionVolumeKg(phases, 6, false, new Set(), undefined, o);
    const plain = sessionVolumeKg(phases, 6, false, new Set());
    expect(all).toBeLessThan(plain);
    expect(all).toBeCloseTo(plain - volumeKg(phases[4].reps, phases[4].load) + volumeKg('3', phases[4].load), 5);
  });
});
