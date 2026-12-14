import { Pressable, ScrollView, View } from 'react-native';

import { getExercise } from '@/data/exercises';
import { FINISHERS } from '@/data/finishers';
import { Font, Radius, Space, usePalette } from '@/theme';

import { Sheet } from './sheet';
import { T } from './ui';

type Option = { id: string; name: string; meta: string; moves?: string };

/** Pick the whole finisher block: one from the library, the day's own, or none. */
export function FinisherSheet({
  visible,
  onClose,
  current,
  onPick,
}: {
  visible: boolean;
  onClose: () => void;
  /** A finisher id, "auto" or "none". */
  current: string;
  onPick: (choice: string) => void;
}) {
  const p = usePalette();
  const options: Option[] = [
    ...FINISHERS.map((f) => ({
      id: f.id,
      name: f.name,
      meta: `${f.minutes} min${f.rpe ? ` · RPE ${f.rpe}` : ''}`,
      moves: f.exercises.map((e) => `${e.reps.replace('/side', ' a side')} ${getExercise(e.exerciseId)?.name ?? e.exerciseId}`).join('  ·  '),
    })),
    { id: 'auto', name: 'The day’s own', meta: 'Whatever today’s workout came with' },
    { id: 'none', name: 'No finisher', meta: 'Stop after the last section' },
  ];

  return (
    <Sheet visible={visible} onClose={onClose} title="Finisher" subtitle="Swap the whole block. Saved for this day." maxHeight={0.88}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: Space.md, paddingBottom: Space.md, gap: Space.sm }}>
        {options.map((o) => {
          const sel = o.id === current;
          return (
            <Pressable
              key={o.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: sel }}
              accessibilityLabel={`${o.name}, ${o.meta}`}
              onPress={() => {
                onPick(o.id);
                onClose();
              }}
              style={({ pressed }) => ({
                padding: Space.md,
                gap: 4,
                borderRadius: Radius.lg,
                borderWidth: sel ? 1.5 : 1,
                borderColor: sel ? p.text : p.border,
                backgroundColor: pressed ? p.surfaceAlt : sel ? p.surface : 'transparent',
              })}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: Space.sm }}>
                <T style={{ flex: 1, fontFamily: Font.display, fontSize: 17, letterSpacing: 1 }}>{o.name}</T>
                <T variant="small" color={p.textMuted}>
                  {o.meta}
                </T>
              </View>
              {o.moves ? <T style={{ fontSize: 14, color: p.textMuted }}>{o.moves}</T> : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </Sheet>
  );
}
