import { Pressable, ScrollView, View } from 'react-native';

import { STYLES, type WorkoutStyle } from '@/engine/styles';
import { Font, Radius, Space, usePalette } from '@/theme';

import { Sheet } from './sheet';
import { T } from './ui';

/** Pick how one day is built. "Rotation" goes back to the style the day would have had. */
export function StylePicker({
  visible,
  onClose,
  current,
  rotationStyle,
  onPick,
}: {
  visible: boolean;
  onClose: () => void;
  current: WorkoutStyle;
  /** The style the rotation gives this day. */
  rotationStyle: WorkoutStyle;
  onPick: (style: WorkoutStyle | null) => void;
}) {
  const p = usePalette();
  return (
    <Sheet visible={visible} onClose={onClose} title="Style" subtitle="How this day is built. Saved for this day only." maxHeight={0.88}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: Space.md, paddingBottom: Space.md, gap: Space.sm }}>
        {STYLES.map((o) => {
          const sel = o.id === current;
          const fromRotation = o.id === rotationStyle;
          return (
            <Pressable
              key={o.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: sel }}
              accessibilityLabel={`${o.name}, ${o.line}`}
              onPress={() => {
                // Picking the rotation's own style clears the pick.
                onPick(fromRotation ? null : o.id);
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
                {fromRotation ? (
                  <T variant="small" color={p.textMuted}>
                    the day’s own
                  </T>
                ) : null}
              </View>
              <T style={{ fontSize: 14, color: p.textMuted }}>{o.line}</T>
            </Pressable>
          );
        })}
      </ScrollView>
    </Sheet>
  );
}
