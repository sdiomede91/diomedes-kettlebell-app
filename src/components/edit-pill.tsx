import { Pressable, View } from 'react-native';

import { T } from '@/components/ui';
import { Font, usePalette } from '@/theme';

/** A tappable "20 reps ✎" chip. Used on the setup screen and during a session. */
export function EditPill({ text, sub, label, onPress }: { text: string; sub?: string; label: string; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: p.border,
        backgroundColor: pressed ? p.surfaceAlt : 'transparent',
      })}>
      <View>
        <T style={{ fontFamily: Font.semibold, fontSize: 15 }}>{text}</T>
        {sub ? (
          <T variant="small" style={{ fontSize: 11, marginTop: -1 }}>
            {sub}
          </T>
        ) : null}
      </View>
      <T style={{ fontSize: 13, color: p.textMuted }}>✎</T>
    </Pressable>
  );
}
