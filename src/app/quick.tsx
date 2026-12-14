import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Chip, PageHeader, Row, Screen, T } from '@/components/ui';
import { QUICK, QUICK_FOCUS_LABEL, type QuickFocus } from '@/data/quick';
import { roman } from '@/lib/roman';
import { QUICK_MINUTES } from '@/lib/use-today';
import { Font, Radius, Space, usePalette } from '@/theme';

const ACCENT: Record<QuickFocus, string> = {
  full: '#C9945A',
  upper: '#8FA8CC',
  lower: '#8FAF73',
  core: '#C46A5E',
  mobility: '#A893C9',
};

type Filter = 'all' | 'short' | QuickFocus;
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'short', label: '≤ 10 min' },
  { key: 'full', label: 'Full body' },
  { key: 'upper', label: 'Upper' },
  { key: 'lower', label: 'Lower' },
  { key: 'core', label: 'Core' },
  { key: 'mobility', label: 'Mobility' },
];

/** The Quick catalog: short sessions to pick from when time is tight. */
export default function Quick() {
  const p = usePalette();
  const [filter, setFilter] = useState<Filter>('all');
  const list = QUICK.filter((q) => filter === 'all' || (filter === 'short' ? q.minutes <= 10 : q.focus === filter));

  return (
    <Screen>
      <PageHeader overline="Short on time" title="Quick" subtitle="Pick one. Be done before the coffee's cold." />

      <Row gap={Space.xs} style={{ flexWrap: 'wrap' }}>
        {FILTERS.map((f) => (
          <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} />
        ))}
      </Row>

      {list.map((q) => (
        <QuickCard
          key={q.id}
          numeral={roman(QUICK.indexOf(q) + 1)}
          meta={`${q.minutes} min · ${QUICK_FOCUS_LABEL[q.focus]}`}
          name={q.name}
          blurb={q.blurb}
          accent={ACCENT[q.focus]}
          onPress={() => router.push({ pathname: '/workout', params: { kind: `quick:${q.id}` } })}
        />
      ))}
      {list.length === 0 ? <T variant="muted">Nothing here yet.</T> : null}

      {filter === 'all' ? (
        <QuickCard
          numeral="✦"
          meta={`${QUICK_MINUTES} min · Today's body part`}
          name="Surprise me"
          blurb="A fresh one built for today, different each shuffle."
          accent={p.border}
          onPress={() => router.push({ pathname: '/workout', params: { kind: 'quick' } })}
        />
      ) : null}
    </Screen>
  );
}

function QuickCard({
  numeral,
  meta,
  name,
  blurb,
  accent,
  onPress,
}: {
  numeral: string;
  meta: string;
  name: string;
  blurb: string;
  accent: string;
  onPress: () => void;
}) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${meta}`}
      onPress={onPress}
      style={({ pressed }) => ({
        borderRadius: Radius.lg,
        borderWidth: 1,
        borderColor: p.border,
        backgroundColor: pressed ? p.surfaceAlt : p.surface,
        overflow: 'hidden',
        flexDirection: 'row',
      })}>
      <View style={{ width: 6, backgroundColor: accent }} />
      <View style={{ flex: 1, padding: Space.md, gap: 4 }}>
        <T variant="label">
          {numeral} · {meta}
        </T>
        <T style={{ fontFamily: Font.display, fontSize: 22, lineHeight: 30, letterSpacing: 1 }}>{name}</T>
        <T variant="muted">{blurb}</T>
      </View>
    </Pressable>
  );
}
