import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { Meander } from '@/components/meander';
import { Button, Card, Chip, Row, Screen, T } from '@/components/ui';
import { creedForDate } from '@/data/creeds';
import { getExercise } from '@/data/exercises';
import { DAY_LABEL } from '@/engine/types';
import { convert, roundWeight } from '@/engine/config';
import { formatVolume, roundVolumeKg } from '@/engine/volume';
import { lastWeight, useActive, useStore, type LogEntry } from '@/store';
import { Font, Radius, Space, usePalette } from '@/theme';

export default function Complete() {
  const workout = useActive((s) => s.workout);
  const meta = useActive((s) => s.meta);
  const result = useActive((s) => s.result);
  if (!workout || !meta || !result) return <Redirect href="/" />;
  return <CompleteInner />;
}

function CompleteInner() {
  const p = usePalette();
  const workout = useActive((s) => s.workout)!;
  const meta = useActive((s) => s.meta)!;
  const result = useActive((s) => s.result)!;
  const clear = useActive((s) => s.clear);
  const sessions = useStore((s) => s.sessions);
  const settings = useStore((s) => s.settings);
  const logSession = useStore((s) => s.logSession);

  // Only main blocks are worth logging (not warm-up / cool-down).
  const rows = useMemo(() => {
    const seen = new Set<string>();
    return workout.blocks
      .filter((b) => b.format !== 'WARMUP' && b.format !== 'COOLDOWN')
      .flatMap((b) => b.exercises.map((e) => ({ ...e, block: b.title })))
      .filter((e) => (seen.has(e.exerciseId) ? false : (seen.add(e.exerciseId), true)));
  }, [workout]);

  const hasAmrap = workout.blocks.some((b) => b.format === 'AMRAP');

  const owned = settings.bells[settings.unit];
  // Pre-fill from what was chosen on the setup screen (applyConfig put it on each exercise).
  const initialWeight = (r: (typeof rows)[number]): number | undefined => {
    const usedLoad = result.used[r.exerciseId]?.load;
    if (usedLoad) return usedLoad.kind === 'bell' ? roundWeight(convert(usedLoad.value, usedLoad.unit, settings.unit)) : undefined;
    if (r.load) return r.load.kind === 'bell' ? roundWeight(convert(r.load.value, r.load.unit, settings.unit)) : undefined;
    return lastWeight(sessions, r.exerciseId) ?? owned[1] ?? owned[0];
  };
  const [entries, setEntries] = useState<Record<string, LogEntry>>(() =>
    Object.fromEntries(
      rows.map((r) => [r.exerciseId, { exerciseId: r.exerciseId, weight: initialWeight(r), unit: settings.unit, reps: result.used[r.exerciseId]?.reps ?? r.reps }]),
    ),
  );
  const chipsFor = (w?: number) => (w !== undefined && !owned.includes(w) ? [...owned, w].sort((a, b) => a - b) : owned);
  const [amrapRounds, setAmrapRounds] = useState(result.amrapRounds);
  // Live total minus the rounds counted during the session, plus whatever the stepper says now.
  // Per-round weight with the changes made during the session.
  const amrapRoundKg = useMemo(() => {
    // With more than one AMRAP, the stepper adjusts the last one (the finisher).
    const b = [...workout.blocks].reverse().find((x) => x.format === 'AMRAP');
    if (!b) return 0;
    const used = Object.fromEntries(b.exercises.map((e, i) => [i, result.used[e.exerciseId] ?? {}]));
    return roundVolumeKg(b, settings.bodyweight, used);
  }, [workout, result.used, settings.bodyweight]);
  const volumeKg = Math.max(0, result.volumeKg + (amrapRounds - result.amrapRounds) * amrapRoundKg);
  const [note, setNote] = useState('');

  const save = () => {
    logSession({
      id: `${Date.now()}`,
      dateKey: workout.dateKey,
      dayType: workout.dayType,
      scheduled: meta.scheduled,
      flexed: meta.flexed,
      completedAt: Date.now(),
      durationSec: result.durationSec,
      entries: Object.values(entries),
      amrapRounds: hasAmrap ? amrapRounds : undefined,
      volumeKg: volumeKg > 0 ? volumeKg : undefined,
      endedEarly: result.endedEarly || undefined,
      note: note.trim() || undefined,
    });
    clear();
    router.dismissTo('/');
  };

  const set = (id: string, patch: Partial<LogEntry>) => setEntries((e) => ({ ...e, [id]: { ...e[id], ...patch } }));
  const mins = Math.max(1, Math.round(result.durationSec / 60));

  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: Space.md, paddingTop: Space.lg }}>
        <Image source={require('@/assets/brand/logo.png')} style={{ width: 120, height: 120, borderRadius: 60 }} />
        <T variant="display" style={{ fontSize: 28, textAlign: 'center' }}>
          Moved in silence.
        </T>
        <T variant="muted" style={{ textAlign: 'center' }}>
          {DAY_LABEL[workout.dayType]} · {mins} min{meta.flexed ? ` · flexed from ${DAY_LABEL[meta.scheduled]}` : ''}
        </T>
        {result.endedEarly ? (
          <T variant="label" style={{ textAlign: 'center' }}>
            Ended early · only what you did is logged
          </T>
        ) : null}
        {volumeKg > 0 ? (
          <T style={{ fontFamily: Font.display, fontSize: 22, textAlign: 'center' }}>{formatVolume(volumeKg, settings.unit)} moved</T>
        ) : null}
        <Meander height={12} opacity={0.6} />
        <T style={{ fontFamily: Font.displaySemi, fontSize: 16, textAlign: 'center', lineHeight: 24 }}>{creedForDate(workout.dateKey)}</T>
      </View>

      <T variant="label" style={{ marginTop: Space.md }}>
        Log your bells
      </T>
      {rows.map((r) => {
        const e = entries[r.exerciseId];
        return (
          <Card key={r.exerciseId}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T variant="heading" style={{ flex: 1 }}>
                {getExercise(r.exerciseId)?.name ?? r.exerciseId}
              </T>
              <TextInput
                value={e.reps ?? ''}
                onChangeText={(v) => set(r.exerciseId, { reps: v })}
                placeholder="reps"
                placeholderTextColor={p.textMuted}
                style={{
                  width: 96,
                  textAlign: 'center',
                  borderWidth: 1,
                  borderColor: p.border,
                  borderRadius: Radius.sm,
                  paddingVertical: 6,
                  paddingHorizontal: 8,
                  color: p.text,
                  fontFamily: Font.medium,
                }}
              />
            </Row>
            <Row style={{ flexWrap: 'wrap' }} gap={6}>
              <Chip label="BW" selected={e.weight === undefined} onPress={() => set(r.exerciseId, { weight: undefined })} />
              {chipsFor(e.weight).map((b) => (
                <Chip key={b} label={`${b} ${settings.unit}`} selected={e.weight === b} onPress={() => set(r.exerciseId, { weight: b })} />
              ))}
            </Row>
          </Card>
        );
      })}

      {hasAmrap && (
        <Card>
          <T variant="label">{workout.blocks.filter((b) => b.format === 'AMRAP').length > 1 ? 'AMRAP rounds, all sections' : 'Finisher rounds'}</T>
          <Row style={{ justifyContent: 'center' }} gap={Space.lg}>
            <Stepper label="−" onPress={() => setAmrapRounds((n) => Math.max(0, n - 1))} />
            <T style={{ fontFamily: Font.display, fontSize: 32, minWidth: 48, textAlign: 'center' }}>{amrapRounds}</T>
            <Stepper label="+" onPress={() => setAmrapRounds((n) => n + 1)} />
          </Row>
        </Card>
      )}

      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="A private note (optional)"
        placeholderTextColor={p.textMuted}
        multiline
        style={{
          minHeight: 72,
          borderWidth: 1,
          borderColor: p.border,
          borderRadius: Radius.md,
          padding: Space.md,
          color: p.text,
          fontFamily: Font.body,
          backgroundColor: p.surface,
          textAlignVertical: 'top',
        }}
      />

      <Button title="Save quietly" onPress={save} />
    </Screen>
  );
}

function Stepper({ label, onPress }: { label: string; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: p.surfaceAlt,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.7 : 1,
      })}>
      <T style={{ fontSize: 24, fontFamily: Font.semibold }}>{label}</T>
    </Pressable>
  );
}
