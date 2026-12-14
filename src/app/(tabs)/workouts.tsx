import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { ShuffleIcon } from '@/components/icons';
import { PageHeader, Row, Screen, T } from '@/components/ui';
import { DAY_LABEL, type TrainingDayType } from '@/engine/types';
import { useWorkout, type WorkoutKind } from '@/lib/use-today';
import { useStore } from '@/store';
import { dayColor, Font, Radius, Space, usePalette } from '@/theme';

const KINDS: { kind: TrainingDayType; blurb: string }[] = [
  { kind: 'upper', blurb: 'Press, pull, carry.' },
  { kind: 'lower', blurb: 'Squat, hinge, lunge.' },
  { kind: 'full', blurb: 'Everything, head to heel.' },
  { kind: 'mobility', blurb: 'Range, breath, recovery.' },
];

/** Any body part, any day — outside the rotation. */
export default function Workouts() {
  return (
    <Screen>
      <PageHeader overline="By body part" title="Workouts" subtitle="Any body part, any day." />
      {KINDS.map((k) => (
        <WorkoutCard key={k.kind} kind={k.kind} blurb={k.blurb} />
      ))}
      <Pressable accessibilityRole="button" onPress={() => router.push('/quick')} hitSlop={8} style={{ alignSelf: 'center', paddingVertical: Space.sm }}>
        <T style={{ fontFamily: Font.semibold, fontSize: 15 }}>Short on time? Quick workouts →</T>
      </Pressable>
    </Screen>
  );
}

function WorkoutCard({ kind, blurb }: { kind: WorkoutKind; blurb: string }) {
  const p = usePalette();
  const { workout, day, shuffleKey } = useWorkout(kind);
  const reshuffle = useStore((s) => s.reshuffle);
  if (!workout) return null;
  const tint = day === 'rest' ? p.border : dayColor(day, p);
  const title = kind === 'quick' ? `Quick · ${DAY_LABEL[day]}` : DAY_LABEL[day];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}: ${workout.name}`}
      onPress={() => router.push({ pathname: '/workout', params: { kind } })}
      style={({ pressed }) => ({
        borderRadius: Radius.lg,
        borderWidth: 1,
        borderColor: p.border,
        backgroundColor: pressed ? p.surfaceAlt : p.surface,
        overflow: 'hidden',
        flexDirection: 'row',
      })}>
      <View style={{ width: 6, backgroundColor: tint }} />
      <View style={{ flex: 1, padding: Space.md, gap: 4 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="label">
            {title} · {Math.round(workout.totalSec / 60)} min
          </T>
          <Pressable accessibilityRole="button" accessibilityLabel={`Reshuffle ${title}`} hitSlop={10} onPress={() => reshuffle(shuffleKey)}>
            <ShuffleIcon size={16} color={p.textMuted} />
          </Pressable>
        </Row>
        <T style={{ fontFamily: Font.display, fontSize: 22, letterSpacing: 1 }}>{workout.name}</T>
      </View>
    </Pressable>
  );
}
