import { Pressable, ScrollView, View } from 'react-native';

import { getExercise } from '@/data/exercises';
import { NAME_MEANING } from '@/data/names';
import { slotKey, slotRepsLabel, type WorkoutConfig } from '@/engine/config';
import { fromDateKey } from '@/engine/date';
import { STYLE_NAME } from '@/engine/styles';
import { DAY_LABEL, type Block, type DayType, type Workout } from '@/engine/types';
import { roman } from '@/lib/roman';
import { dayColor, Font, Space, usePalette } from '@/theme';

import { Meander } from './meander';
import { Sheet } from './sheet';
import { Button, Row, T } from './ui';

function blockHow(b: Block) {
  const rpe = b.rpe ? ` · RPE ${b.rpe}` : '';
  if (b.format === 'EMOM') return `every minute, ${b.rounds} min${rpe}`;
  if (b.format === 'AMRAP') return `as many rounds as you can, ${Math.round(b.workSec / 60)} min${rpe}`;
  return `${b.rounds} ${b.rounds === 1 ? 'round' : 'rounds'}${rpe}`;
}

/** "Workout Info": name, tags, About guidance, and the movements with their reps. */
export function PreviewSheet({
  visible,
  onClose,
  onSetUp,
  dayLabel,
  workout,
  config,
}: {
  visible: boolean;
  onClose: () => void;
  /** Omit to show the workout read-only (e.g. a future day). */
  onSetUp?: () => void;
  /** Shown above the name, e.g. "Tomorrow · Wednesday". */
  dayLabel?: string;
  workout: Workout;
  config: WorkoutConfig;
  flexed?: boolean;
  scheduled?: DayType;
}) {
  const p = usePalette();
  const when = fromDateKey(workout.dateKey).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      maxHeight={0.92}
      footer={
        <>
          <Button title={onSetUp ? 'Set up' : 'Close'} onPress={onSetUp ?? onClose} />
          {onSetUp ? (
            <Pressable accessibilityRole="button" onPress={onClose} hitSlop={8} style={{ alignSelf: 'center', paddingVertical: Space.sm }}>
              <T style={{ fontFamily: Font.medium, fontSize: 15, color: p.textMuted }}>Not now</T>
            </Pressable>
          ) : null}
        </>
      }>
      <ScrollView contentContainerStyle={{ paddingHorizontal: Space.md, paddingBottom: Space.md, gap: Space.lg }}>
        {/* The inscription: when, the name, what it means */}
        <View style={{ alignItems: 'center', gap: 4 }}>
          <T variant="label">{dayLabel ?? when}</T>
          <T variant="display" style={{ fontSize: 32, lineHeight: 42, textAlign: 'center' }}>
            {workout.name}
          </T>
          {NAME_MEANING[workout.name] ? (
            <T variant="muted" style={{ fontStyle: 'italic', textAlign: 'center' }}>
              {NAME_MEANING[workout.name]}
            </T>
          ) : null}
        </View>

        <View style={{ gap: Space.sm }}>
          <Meander height={10} opacity={0.4} />
          <Row gap={Space.sm} style={{ justifyContent: 'center' }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: dayColor(workout.dayType, p) }} />
            <T style={{ fontFamily: Font.display, fontSize: 15, letterSpacing: 1.5 }}>
              {DAY_LABEL[workout.dayType]}{workout.style ? ` · ${STYLE_NAME[workout.style]}` : ''} · {Math.round(workout.totalSec / 60)} min
            </T>
          </Row>
          <Meander height={10} opacity={0.4} />
        </View>

        {/* About: open text with a thin rule, nothing to tap */}
        <View style={{ borderLeftWidth: 2, borderLeftColor: p.border, paddingLeft: Space.md, gap: Space.md }}>
          {workout.about.map((line, i) => (
            <T key={i} style={{ fontSize: 16, lineHeight: 25 }}>
              {line}
            </T>
          ))}
        </View>

        {/* Movements */}
        {workout.blocks.map((b, bi) => (
          <View key={b.id} style={{ gap: Space.sm }}>
            <T style={{ fontFamily: Font.display, fontSize: 17, letterSpacing: 1 }}>
              {roman(bi + 1)} · {b.title} <T style={{ fontFamily: Font.body, fontStyle: 'italic', fontSize: 14, color: p.textMuted }}>{blockHow(b)}</T>
            </T>
            <View style={{ gap: 10 }}>
              {b.exercises.map((e, i) => {
                const c = config[slotKey(b.id, e.exerciseId)];
                const id = c?.exerciseId ?? e.exerciseId;
                const ex = getExercise(id);
                const raw = c ? slotRepsLabel(c, e) : (e.reps ?? '—');
                const reps =
                  raw === '—' ? `${b.workSec}s` : raw.endsWith('/side') ? `${raw.replace('/side', '')} per side` : /\d$/.test(raw) ? `${raw} reps` : raw;
                return (
                  <Row key={`${e.exerciseId}-${i}`} style={{ alignItems: 'baseline' }}>
                    <T style={{ fontSize: 16 }}>{ex?.name ?? id}</T>
                    <View style={{ flex: 1, borderBottomWidth: 1, borderStyle: 'dotted', borderColor: p.border, marginHorizontal: 6, marginBottom: 4 }} />
                    <T variant="muted" style={{ fontSize: 15 }}>
                      {reps}
                    </T>
                  </Row>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </Sheet>
  );
}
