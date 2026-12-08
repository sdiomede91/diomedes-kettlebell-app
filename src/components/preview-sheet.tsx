import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { getExercise } from '@/data/exercises';
import { NAME_MEANING } from '@/data/names';
import { slotKey, slotRepsLabel, type WorkoutConfig } from '@/engine/config';
import { DAY_LABEL, type Block, type DayType, type Workout } from '@/engine/types';
import { dayColor, Font, Radius, Space, usePalette } from '@/theme';

import { ChevronIcon } from './icons';
import { Sheet } from './sheet';
import { Button, Row, T } from './ui';

function blockHeading(b: Block) {
  const rpe = b.rpe ? ` · RPE ${b.rpe}` : '';
  if (b.format === 'EMOM') return `${b.title} · EMOM ${b.rounds} min${rpe}`;
  if (b.format === 'AMRAP') return `${b.title} · AMRAP ${Math.round(b.workSec / 60)} min${rpe}`;
  return `${b.title} · ${b.rounds} ${b.rounds === 1 ? 'round' : 'rounds'}${rpe}`;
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
  const [aboutOpen, setAboutOpen] = useState(true);
  const tint = dayColor(workout.dayType, p);

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Workout Info"
      maxHeight={0.92}
      footer={
        onSetUp ? (
          <>
            <Button title="Set up workout" onPress={onSetUp} />
            <Button title="Close" kind="ghost" onPress={onClose} />
          </>
        ) : (
          <Button title="Close" onPress={onClose} />
        )
      }>
      <ScrollView contentContainerStyle={{ padding: Space.md, gap: Space.lg }}>
        <View style={{ gap: Space.sm }}>
          <View>
            {dayLabel ? <T variant="label">{dayLabel}</T> : null}
            <T variant="display" style={{ fontSize: 30, lineHeight: 38 }}>
              {workout.name}
            </T>
            {NAME_MEANING[workout.name] ? (
              <T variant="muted" style={{ fontStyle: 'italic' }}>
                {NAME_MEANING[workout.name]}
              </T>
            ) : null}
          </View>
          <Row gap={6}>
            <Tag label={DAY_LABEL[workout.dayType]} bg={tint} fg={p.bg} />
            <Tag label={`${Math.round(workout.totalSec / 60)} minutes`} bg={p.surfaceAlt} fg={p.textMuted} />
          </Row>
        </View>

        {/* About */}
        <View style={{ backgroundColor: p.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: p.border }}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: aboutOpen }}
            onPress={() => setAboutOpen(!aboutOpen)}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Space.md }}>
            <T style={{ fontFamily: Font.semibold, fontSize: 16 }}>About</T>
            <View style={{ transform: [{ rotate: aboutOpen ? '-90deg' : '90deg' }] }}>
              <ChevronIcon size={16} color={p.textMuted} />
            </View>
          </Pressable>
          {aboutOpen ? (
            <View style={{ paddingHorizontal: Space.md, paddingBottom: Space.md, gap: Space.md }}>
              {workout.about.map((line, i) => (
                <T key={i} style={{ fontSize: 16, lineHeight: 24 }}>
                  {line}
                </T>
              ))}
            </View>
          ) : null}
        </View>

        {/* Movements */}
        {workout.blocks.map((b) => (
          <View key={b.id} style={{ gap: Space.sm }}>
            <T style={{ fontFamily: Font.semibold, fontSize: 17 }}>{blockHeading(b)}</T>
            <View style={{ borderLeftWidth: 3, borderLeftColor: p.border, paddingLeft: Space.md, gap: 12 }}>
              {b.exercises.map((e, i) => {
                const c = config[slotKey(b.id, e.exerciseId)];
                const id = c?.exerciseId ?? e.exerciseId;
                const ex = getExercise(id);
                const raw = c ? slotRepsLabel(c, e) : (e.reps ?? '—');
                const reps =
                  raw === '—' ? `${b.workSec}s` : raw.endsWith('/side') ? `${raw.replace('/side', '')} per side` : /\d$/.test(raw) ? `${raw} reps` : raw;
                return (
                  <Row key={`${e.exerciseId}-${i}`} style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <T style={{ flex: 1, fontSize: 16 }}>{ex?.name ?? id}</T>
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

function Tag({ label, bg, fg }: { label: string; bg: string; fg: string }) {
  return (
    <View style={{ backgroundColor: bg, borderRadius: Radius.sm, paddingHorizontal: 10, paddingVertical: 5 }}>
      <T style={{ fontFamily: Font.semibold, fontSize: 13, color: fg }}>{label}</T>
    </View>
  );
}
