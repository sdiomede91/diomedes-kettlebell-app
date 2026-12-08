import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useMemo, useState, type ComponentType } from 'react';
import { Pressable, View, type ColorValue } from 'react-native';

import { BoltIcon, ChartIcon, GearIcon, KettlebellIcon, LayersIcon, ListIcon } from '@/components/icons';
import { PreviewSheet } from '@/components/preview-sheet';
import { Row, Screen, T } from '@/components/ui';
import { addDays, fromDateKey } from '@/engine/date';
import { scheduledDay, WEEKDAY_SHORT } from '@/engine/rotation';
import { currentStreak } from '@/engine/streak';
import { DAY_LABEL } from '@/engine/types';
import { QUICK_MINUTES, useToday, useWorkout } from '@/lib/use-today';
import { useHydrated, useStore } from '@/store';
import { dayColor, Font, Radius, Space, usePalette } from '@/theme';

// The hero and tiles keep their colours in both themes — they echo the logo.
const HERO_BG = '#1B2A44';
const HERO_FG = '#F1EBDD';
const HERO_MUTED = '#A9B6CC';

type Tile = { title: string; sub: string; bg: string; href: Href; Icon: ComponentType<{ size?: number; color: ColorValue }> };

export default function Home() {
  const { today, day, scheduled, flexed, workout, config } = useToday();
  const rotation = useStore((s) => s.settings.rotation);
  const sessions = useStore((s) => s.sessions);
  const lastPreviewDate = useStore((s) => s.lastPreviewDate);
  const markPreviewed = useStore((s) => s.markPreviewed);
  const hydrated = useHydrated();
  const [preview, setPreview] = useState(false);
  /** Another day's workout being looked at (tomorrow, or a tap on the week). */
  const [peek, setPeek] = useState<string | null>(null);
  const tomorrow = addDays(today, 1);

  // The preview opens by itself the first time the app is opened each day.
  const autoOpen = hydrated && !!workout && lastPreviewDate !== today;
  const closePreview = () => {
    setPreview(false);
    markPreviewed(today);
  };
  const setUp = () => {
    closePreview();
    router.push('/workout');
  };

  const completed = useMemo(() => new Set(sessions.map((s) => s.dateKey)), [sessions]);
  const streak = currentStreak(completed, rotation, today);
  const doneToday = completed.has(today);

  const tiles: Tile[] = [
    { title: 'Today', sub: workout ? workout.name : 'Rest day', bg: '#2E4A6B', href: '/workout', Icon: KettlebellIcon },
    { title: 'Quick', sub: `${QUICK_MINUTES} minutes`, bg: '#8A5A2B', href: { pathname: '/workout', params: { kind: 'quick' } }, Icon: BoltIcon },
    { title: 'Workouts', sub: 'Any body part', bg: '#4F6B3A', href: '/workouts', Icon: LayersIcon },
    { title: 'Exercises', sub: 'Every movement', bg: '#5A4A78', href: '/catalog', Icon: ListIcon },
    { title: 'History', sub: `${sessions.length} sessions`, bg: '#7A2E2A', href: '/log', Icon: ChartIcon },
    { title: 'Settings', sub: 'Bells, rotation', bg: '#4B5563', href: '/settings', Icon: GearIcon },
  ];

  return (
    <Screen>
      {/* Header */}
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={Space.sm}>
          <Image source={require('@/assets/brand/logo.png')} style={{ width: 40, height: 40, borderRadius: 20 }} />
          <T style={{ fontFamily: Font.display, fontSize: 18, letterSpacing: 3 }}>DIOMEDES</T>
        </Row>
        <View style={{ alignItems: 'flex-end' }}>
          <T variant="label">Streak</T>
          <T style={{ fontFamily: Font.display, fontSize: 20 }}>{streak}</T>
        </View>
      </Row>

      {/* Hero: today's work — tap the card for Workout Info */}
      {workout ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Workout info for ${workout.name}`}
          onPress={() => setPreview(true)}
          style={({ pressed }) => ({ backgroundColor: HERO_BG, borderRadius: Radius.lg, padding: Space.lg, gap: Space.md, opacity: pressed ? 0.95 : 1 })}>
          <View style={{ gap: 4 }}>
            <T variant="label" color={HERO_MUTED}>
              {doneToday ? 'Done today' : 'Today’s work'}
            </T>
            <T style={{ fontFamily: Font.display, fontSize: 32, lineHeight: 40, letterSpacing: 1.5, color: HERO_FG }}>{workout.name}</T>
            <T style={{ fontFamily: Font.medium, fontSize: 14, color: HERO_MUTED }}>
              {DAY_LABEL[day]} · {Math.round(workout.totalSec / 60)} min · tap for info
            </T>
          </View>
          <HeroButton title={doneToday ? 'Train again →' : 'Start →'} filled onPress={setUp} />
        </Pressable>
      ) : (
        <View style={{ backgroundColor: HERO_BG, borderRadius: Radius.lg, padding: Space.lg, gap: 6 }}>
          <T variant="label" color={HERO_MUTED}>
            Today
          </T>
          <T style={{ fontFamily: Font.display, fontSize: 32, color: HERO_FG }}>Rest</T>
          <T style={{ fontFamily: Font.body, fontSize: 15, lineHeight: 22, color: HERO_MUTED }}>Your streak is safe. Want to move anyway? Pick Quick or Workouts.</T>
        </View>
      )}

      <TomorrowRow date={tomorrow} onPress={() => setPeek(tomorrow)} />

      <WeekStrip today={today} onDay={(k) => (k === today ? setPreview(true) : setPeek(k))} />

      {/* Categories */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm }}>
        {tiles.map((t) => (
          <Pressable
            key={t.title}
            accessibilityRole="button"
            accessibilityLabel={t.title}
            onPress={() => router.push(t.href)}
            style={({ pressed }) => ({
              flexBasis: '47%',
              flexGrow: 1,
              height: 96,
              borderRadius: Radius.lg,
              backgroundColor: t.bg,
              padding: Space.md,
              justifyContent: 'space-between',
              overflow: 'hidden',
              opacity: pressed ? 0.85 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            })}>
            <View style={{ position: 'absolute', right: 12, top: 12, opacity: 0.45 }}>
              <t.Icon size={34} color={HERO_FG} />
            </View>
            <View style={{ flex: 1 }} />
            <T style={{ fontFamily: Font.display, fontSize: 19, letterSpacing: 1, color: HERO_FG }}>{t.title}</T>
            <T numberOfLines={1} style={{ fontFamily: Font.medium, fontSize: 12, color: HERO_FG, opacity: 0.75 }}>
              {t.sub}
            </T>
          </Pressable>
        ))}
      </View>

      {workout && (
        <PreviewSheet
          visible={preview || autoOpen}
          onClose={closePreview}
          onSetUp={setUp}
          workout={workout}
          config={config}
          flexed={flexed}
          scheduled={scheduled}
        />
      )}
      {peek ? <DayPeek date={peek} today={today} onClose={() => setPeek(null)} /> : null}
    </Screen>
  );
}

function HeroButton({ title, onPress, filled }: { title: string; onPress: () => void; filled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        paddingVertical: 13,
        borderRadius: Radius.pill,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: HERO_FG,
        backgroundColor: filled ? HERO_FG : 'transparent',
        opacity: pressed ? 0.75 : 1,
      })}>
      <T style={{ fontFamily: Font.semibold, fontSize: 15, letterSpacing: 0.5, color: filled ? HERO_BG : HERO_FG }}>{title}</T>
    </Pressable>
  );
}

/** This week at a glance: one dot per day, filled when trained. */
function dayName(date: string, today: string) {
  const weekday = fromDateKey(date).toLocaleDateString(undefined, { weekday: 'long' });
  if (date === addDays(today, 1)) return `Tomorrow · ${weekday}`;
  if (date < today) return `${weekday} · past`;
  return weekday;
}

/** "Tomorrow: Tetraktys · Full Body · 24 min ›" — tap to see it. */
function TomorrowRow({ date, onPress }: { date: string; onPress: () => void }) {
  const p = usePalette();
  const { workout, day } = useWorkout('today', date);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={workout ? `Tomorrow: ${workout.name}` : 'Tomorrow: rest'}
      disabled={!workout}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: Space.sm,
        paddingVertical: 12,
        paddingHorizontal: Space.md,
        borderRadius: Radius.lg,
        borderWidth: 1,
        borderColor: p.border,
        backgroundColor: pressed ? p.surfaceAlt : p.surface,
      })}>
      <T variant="label">Tomorrow</T>
      <T numberOfLines={1} style={{ flex: 1, fontFamily: Font.semibold, fontSize: 15 }}>
        {workout ? `${workout.name} · ${DAY_LABEL[workout.dayType]} · ${Math.round(workout.totalSec / 60)} min` : DAY_LABEL[day]}
      </T>
      {workout ? <T style={{ fontSize: 18, color: p.textMuted }}>›</T> : null}
    </Pressable>
  );
}

/** Read-only Workout Info for another day. */
function DayPeek({ date, today, onClose }: { date: string; today: string; onClose: () => void }) {
  const { workout, config } = useWorkout('today', date);
  if (!workout) return null;
  return <PreviewSheet visible onClose={onClose} workout={workout} config={config} dayLabel={dayName(date, today)} />;
}

function WeekStrip({ today, onDay }: { today: string; onDay: (date: string) => void }) {
  const p = usePalette();
  const rotation = useStore((s) => s.settings.rotation);
  const sessions = useStore((s) => s.sessions);
  const done = new Set(sessions.map((s) => s.dateKey));
  const dow = fromDateKey(today).getDay();
  const monday = addDays(today, -((dow + 6) % 7));
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  return (
    <Row style={{ justifyContent: 'space-between', paddingHorizontal: Space.sm }}>
      {days.map((k) => {
        const d = scheduledDay(rotation, k);
        const isToday = k === today;
        const isDone = done.has(k);
        return (
          <Pressable
            key={k}
            accessibilityRole="button"
            accessibilityLabel={`Workout for ${fromDateKey(k).toLocaleDateString(undefined, { weekday: 'long' })}`}
            onPress={() => onDay(k)}
            hitSlop={6}
            style={{ alignItems: 'center', gap: 4, flex: 1, paddingVertical: 4 }}>
            <T variant="small" style={{ fontSize: 10 }} color={isToday ? p.text : p.textMuted}>
              {WEEKDAY_SHORT[fromDateKey(k).getDay()][0]}
            </T>
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: isDone ? dayColor(d, p) : 'transparent',
                borderWidth: isToday ? 2 : 1,
                borderColor: isToday ? p.text : p.border,
              }}
            />
          </Pressable>
        );
      })}
    </Row>
  );
}
