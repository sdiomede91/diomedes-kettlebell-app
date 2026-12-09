import { generateWorkout } from '@/engine/generate';
import { applyConfig, resolveConfig } from '@/engine/config';
import { buildTimeline } from '@/engine/timer';
import { formatVolume, repCount, roundVolumeKg, sessionVolumeKg, volumeKg } from '@/engine/volume';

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
