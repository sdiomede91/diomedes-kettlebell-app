import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Meander } from '@/components/meander';
import { Button, Row, T } from '@/components/ui';
import { WHY_CLOSING, WHY_SECTIONS, WHY_TAGLINE, type WhySection } from '@/data/why';
import { storeEnabled } from '@/lib/membership';
import { useStore } from '@/store';
import { Font, Space, usePalette } from '@/theme';

/** "Why Diomedes": the story behind the app. Opens on first launch; Home's logo and Settings link back here. */
export default function Why() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { first } = useLocalSearchParams<{ first?: string }>();
  const isFirst = first === '1';
  const markSeenWhy = useStore((s) => s.markSeenWhy);

  const done = () => {
    markSeenWhy();
    // First launch: the free week comes next.
    if (isFirst) router.replace(storeEnabled ? '/paywall' : '/');
    else if (!router.canGoBack()) router.replace('/');
    else router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: p.bg, paddingLeft: insets.left, paddingRight: insets.right }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + Space.sm, paddingBottom: insets.bottom + Space.xl }}>
        <View style={{ maxWidth: 560, width: '100%', alignSelf: 'center', paddingHorizontal: Space.lg, gap: Space.xl }}>
          {isFirst ? (
            <View style={{ height: 22 }} />
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={done} hitSlop={10} style={{ alignSelf: 'flex-start' }}>
              <Row gap={6}>
                <T style={{ fontFamily: Font.medium, fontSize: 22, color: p.textMuted, marginTop: -2 }}>‹</T>
                <T style={{ fontFamily: Font.medium, fontSize: 16, color: p.textMuted }}>Home</T>
                <T style={{ fontFamily: Font.medium, fontSize: 16, color: p.border }}>/</T>
                <T style={{ fontFamily: Font.display, fontSize: 18, letterSpacing: 1 }}>Why</T>
              </Row>
            </Pressable>
          )}

          {/* Title */}
          <View style={{ alignItems: 'center', gap: Space.md, paddingTop: Space.md }}>
            <Image source={require('@/assets/brand/logo.png')} style={{ width: 88, height: 88, borderRadius: 44 }} />
            <T style={{ fontFamily: Font.display, fontSize: 34, lineHeight: 42, letterSpacing: 2, textAlign: 'center' }}>Why Diomedes</T>
            <T variant="muted" style={{ fontSize: 17, fontStyle: 'italic', textAlign: 'center' }}>
              {WHY_TAGLINE}
            </T>
          </View>

          <Meander height={12} opacity={0.5} />

          {WHY_SECTIONS.map((s, i) => (
            <View key={s.numeral} style={{ gap: Space.xl }}>
              <Section s={s} />
              {i < WHY_SECTIONS.length - 1 ? <View style={{ height: 1, backgroundColor: p.border, marginHorizontal: Space.xl }} /> : null}
            </View>
          ))}

          <Meander height={12} opacity={0.5} />

          {/* Closing statement */}
          <View style={{ gap: Space.md, paddingVertical: Space.md }}>
            {WHY_CLOSING.map((line) => (
              <T key={line} style={{ fontFamily: Font.display, fontSize: 22, lineHeight: 32, textAlign: 'center' }}>
                {line}
              </T>
            ))}
          </View>

          <Meander height={12} opacity={0.5} />

          <Button title={isFirst ? 'Begin' : 'Back to training'} onPress={done} />
        </View>
      </ScrollView>
      {/* Keep content from scrolling under the clock and battery. */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: p.bg }} />
    </View>
  );
}

function Section({ s }: { s: WhySection }) {
  const p = usePalette();
  return (
    <View style={{ gap: Space.md }}>
      <View style={{ gap: 2 }}>
        <T variant="label" style={{ color: p.accent }}>
          {s.numeral}
        </T>
        <T style={{ fontFamily: Font.display, fontSize: 24, lineHeight: 32 }}>{s.title}</T>
      </View>
      {s.body?.map((b) => (
        <T key={b} style={{ fontSize: 17, lineHeight: 27 }}>
          {b}
        </T>
      ))}
      {s.points?.map((pt) => (
        <Row key={pt.text} gap={Space.sm} style={{ alignItems: 'flex-start' }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: p.accent, marginTop: 11 }} />
          <T style={{ flex: 1, fontSize: 17, lineHeight: 27 }}>
            {pt.lead ? <T style={{ fontFamily: Font.semibold, fontSize: 17, lineHeight: 27 }}>{pt.lead} </T> : null}
            {pt.text}
          </T>
        </Row>
      ))}
      {s.close ? (
        <T style={{ fontFamily: Font.display, fontSize: 19, lineHeight: 28, textAlign: 'center', paddingTop: Space.sm }}>{s.close}</T>
      ) : null}
    </View>
  );
}
