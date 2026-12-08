import { Link, Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChevronIcon, ShuffleIcon, SwapIcon } from '@/components/icons';
import { LoadSheet } from '@/components/load-sheet';
import { PreviewSheet } from '@/components/preview-sheet';
import { SelectSheet, UnitToggle } from '@/components/sheet';
import { SwapSheet } from '@/components/swap-sheet';
import { Button, Row, T } from '@/components/ui';
import { getExercise } from '@/data/exercises';
import { applyConfig, formatLoad, slotKey, slotRepsLabel, swapSlot } from '@/engine/config';
import { DAY_LABEL, type Block } from '@/engine/types';
import { isWorkoutKind, kindLabel, useWorkout, type WorkoutKind } from '@/lib/use-today';
import { useActive, useStore } from '@/store';
import { Font, Radius, Space, usePalette } from '@/theme';

const REP_OPTIONS: (number | null)[] = [null, ...Array.from({ length: 30 }, (_, i) => i + 1)];

type Open = { kind: 'reps' | 'load' | 'swap'; block: Block; exerciseId: string } | null;

export default function WorkoutSetup() {
  const params = useLocalSearchParams<{ kind?: string }>();
  const kind: WorkoutKind = isWorkoutKind(params.kind) ? params.kind : 'today';
  const t = useWorkout(kind);
  if (!t.workout) return <Redirect href="/" />;
  return <Setup kind={kind} />;
}

function schemeLine(b: Block) {
  if (b.format === 'EMOM') return b.scheme.toUpperCase();
  if (b.format === 'AMRAP') return b.scheme.toUpperCase();
  const rounds = `${b.rounds} ${b.rounds === 1 ? 'ROUND' : 'ROUNDS'}`;
  return `${rounds} · ${b.workSec}s on${b.restSec ? ` / ${b.restSec}s off` : ''}`;
}

function Setup({ kind }: { kind: WorkoutKind }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { workout: w, config, flexed, scheduled, day, shuffleKey, programmed } = useWorkout(kind);
  const workout = w!;
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const setSlot = useStore((s) => s.setSlot);
  const resetConfig = useStore((s) => s.resetConfig);
  const reshuffle = useStore((s) => s.reshuffle);
  const begin = useActive((s) => s.begin);
  const [open, setOpen] = useState<Open>(null);
  const [preview, setPreview] = useState(false);
  const unit = settings.unit;
  const owned = settings.bells[unit];
  const sessions = useStore((s) => s.sessions);

  const start = () => {
    begin(applyConfig(workout, config), { scheduled, flexed });
    router.push('/session');
  };

  const openKey = open ? slotKey(open.block.id, open.exerciseId) : '';
  const openSlot = open ? config[openKey] : undefined;
  const openOriginal = open ? getExercise(open.exerciseId) : undefined;
  const openEx = openSlot?.exerciseId ? (getExercise(openSlot.exerciseId) ?? openOriginal) : openOriginal;
  const save = (slot: NonNullable<typeof openSlot>) => setSlot(workout.id, workout.dateKey, openKey, slot);
  // Movement numbers run across blocks: 1, 2, 3 …
  const firstNumber = workout.blocks.map((_, i) => workout.blocks.slice(0, i).reduce((a, b) => a + b.exercises.length, 1));

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + Space.sm, paddingBottom: 120, paddingHorizontal: Space.md, gap: Space.md, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
        {/* Header */}
        <Row style={{ justifyContent: 'space-between' }}>
          <Pressable accessibilityLabel="Back" accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={12} style={{ transform: [{ scaleX: -1 }] }}>
            <ChevronIcon size={26} color={p.text} />
          </Pressable>
          <T variant="label">Set up · {kindLabel(kind, day)}</T>
          <UnitToggle unit={unit} onChange={(u) => update({ unit: u })} />
        </Row>

        <View style={{ gap: 6 }}>
          <T variant="display" style={{ fontSize: 30, lineHeight: 38 }}>
            {workout.name}
          </T>
          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="muted">
              {DAY_LABEL[workout.dayType]} · {Math.round(workout.totalSec / 60)} min
            </T>
            <Row gap={Space.sm}>
              <IconBtn label="Workout info" onPress={() => setPreview(true)}>
                <T style={{ fontFamily: Font.semibold, fontSize: 15, color: p.text }}>i</T>
              </IconBtn>
              {programmed ? null : (
                <IconBtn label="Reshuffle" onPress={() => reshuffle(shuffleKey)}>
                  <ShuffleIcon size={16} color={p.text} />
                </IconBtn>
              )}
              <IconBtn label="Reset changes" onPress={() => resetConfig(workout.id)}>
                <T style={{ fontFamily: Font.semibold, fontSize: 16, color: p.text }}>↺</T>
              </IconBtn>
            </Row>
          </Row>
        </View>

        {workout.blocks.map((b, bi) => {
          return (
            <View key={b.id} style={{ borderWidth: 1, borderColor: p.border, borderRadius: Radius.lg, backgroundColor: p.surface, paddingHorizontal: Space.md, paddingTop: 12, paddingBottom: 4 }}>
              <T variant="label">
                {b.title} · {schemeLine(b)}
              </T>
              {b.exercises.map((e, ei) => {
                const original = getExercise(e.exerciseId);
                const c = config[slotKey(b.id, e.exerciseId)];
                if (!original || !c) return null;
                const ex = (c.exerciseId && getExercise(c.exerciseId)) || original;
                const swapped = ex.id !== original.id;
                const n = firstNumber[bi] + ei;
                const ld = formatLoad(c.load, unit, settings.bodyweight);
                const ctx = { sessions, unit, bells: owned };
                return (
                  <View key={e.exerciseId} style={{ gap: 10, paddingVertical: 12, borderTopWidth: ei === 0 ? 0 : 1, borderTopColor: p.border }}>
                    <Row style={{ alignItems: 'flex-start' }}>
                      <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 1, borderColor: p.border, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                        <T style={{ fontFamily: Font.semibold, fontSize: 12, color: p.textMuted }}>{n}</T>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Link href={{ pathname: '/catalog/[id]', params: { id: ex.id } }} asChild>
                          <Pressable>
                            <T style={{ fontFamily: Font.semibold, fontSize: 16 }}>{ex.name}</T>
                          </Pressable>
                        </Link>
                        {swapped ? (
                          <Row gap={6}>
                            <T variant="small">was {original.name}</T>
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`Undo swap, back to ${original.name}`}
                              hitSlop={8}
                              onPress={() => setSlot(workout.id, workout.dateKey, slotKey(b.id, e.exerciseId), swapSlot(c, e, original, ctx))}>
                              <T variant="small" color={p.accent}>
                                · undo
                              </T>
                            </Pressable>
                          </Row>
                        ) : null}
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Swap ${ex.name}`}
                        onPress={() => setOpen({ kind: 'swap', block: b, exerciseId: e.exerciseId })}
                        hitSlop={6}
                        style={({ pressed }) => ({
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 5,
                          paddingVertical: 4,
                          paddingHorizontal: 8,
                          borderRadius: Radius.pill,
                          backgroundColor: pressed ? p.surfaceAlt : 'transparent',
                        })}>
                        <SwapIcon size={14} color={p.accent} />
                        <T style={{ fontFamily: Font.semibold, fontSize: 13, color: p.accent }}>Swap</T>
                      </Pressable>
                    </Row>
                    <Row gap={Space.sm} style={{ paddingLeft: 34 }}>
                      <Field label="Reps" main={slotRepsLabel(c, e)} onPress={() => setOpen({ kind: 'reps', block: b, exerciseId: e.exerciseId })} />
                      <Field label="Load" main={ld.main} onPress={() => setOpen({ kind: 'load', block: b, exerciseId: e.exerciseId })} />
                    </Row>
                  </View>
                );
              })}
            </View>
          );
        })}
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: Space.md, paddingTop: Space.sm, paddingBottom: insets.bottom + Space.md, backgroundColor: p.bg, borderTopWidth: 1, borderTopColor: p.border }}>
        <Button title="▶  Begin" onPress={start} style={{ maxWidth: 608, width: '100%', alignSelf: 'center' }} />
      </View>

      {open && openSlot && openEx && open.kind === 'reps' && (
        <SelectSheet
          visible
          onClose={() => setOpen(null)}
          title="Select reps"
          subtitle={`${openEx.name} · ${open.block.title}`}
          sections={[
            {
              options: [...REP_OPTIONS, ...(openSlot.reps !== null && openSlot.reps > 30 ? [openSlot.reps] : [])].map((r) => ({
                value: r,
                label: r === null ? '— (work the full interval)' : openEx.unilateral ? `${r} per side` : String(r),
              })),
            },
          ]}
          isSelected={(r) => r === openSlot.reps}
          onSelect={(r) => save({ ...openSlot, reps: r })}
          custom={{ label: 'Other', suffix: openEx.unilateral ? 'per side' : 'reps', onSubmit: (r) => save({ ...openSlot, reps: r }) }}
        />
      )}
      {open && openSlot && openEx && openOriginal && open.kind === 'swap' && (
        <SwapSheet
          visible
          onClose={() => setOpen(null)}
          original={openOriginal}
          current={openEx}
          context={open.block.title}
          onPick={(ex) => {
            const be = open.block.exercises.find((x) => x.exerciseId === open.exerciseId)!;
            save(swapSlot(openSlot, be, ex, { sessions, unit, bells: owned }));
          }}
        />
      )}
      {open && openSlot && openEx && open.kind === 'load' && (
        <LoadSheet
          visible
          onClose={() => setOpen(null)}
          exercise={openEx}
          context={open.block.title}
          value={openSlot.load}
          onChange={(l) => save({ ...openSlot, load: l })}
          unit={unit}
          onUnit={(u) => update({ unit: u })}
          owned={owned}
          bodyweight={settings.bodyweight}
        />
      )}
      <PreviewSheet
        visible={preview}
        onClose={() => setPreview(false)}
        onSetUp={() => setPreview(false)}
        workout={workout}
        config={config}
        flexed={flexed}
        scheduled={scheduled}
      />
    </View>
  );
}

function Field({ label, main, onPress }: { label: string; main: string; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${main}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        height: 44,
        borderWidth: 1,
        borderColor: p.border,
        borderRadius: Radius.md,
        paddingHorizontal: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: pressed ? p.surfaceAlt : p.bg,
      })}>
      <T variant="label" style={{ fontSize: 10 }}>
        {label}
      </T>
      <T numberOfLines={1} style={{ flex: 1, fontFamily: Font.semibold, fontSize: 15 }}>
        {main}
      </T>
      <View style={{ transform: [{ rotate: '90deg' }] }}>
        <ChevronIcon size={14} color={p.textMuted} />
      </View>
    </Pressable>
  );
}

function IconBtn({ children, onPress, label }: { children: React.ReactNode; onPress: () => void; label: string }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: p.border, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      {children}
    </Pressable>
  );
}
