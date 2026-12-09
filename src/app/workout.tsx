import { Link, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChevronIcon, ShuffleIcon, SwapIcon } from '@/components/icons';
import { LoadSheet } from '@/components/load-sheet';
import { PreviewSheet } from '@/components/preview-sheet';
import { SelectSheet } from '@/components/sheet';
import { SwapSheet } from '@/components/swap-sheet';
import { Button, Row, T } from '@/components/ui';
import { getExercise } from '@/data/exercises';
import { applyConfig, formatLoad, isRange, slotKey, slotRepsLabel, swapSlot, type WorkoutConfig } from '@/engine/config';
import { fromDateKey, todayKey } from '@/engine/date';
import { DAY_LABEL, type Block, type Workout } from '@/engine/types';
import { daysAround } from '@/lib/days';
import { rpeHint } from '@/lib/rpe';
import { isWorkoutKind, kindLabel, useWorkout, type WorkoutKind } from '@/lib/use-today';
import { useActive, useStore } from '@/store';
import { dayColor, Font, Radius, Space, usePalette } from '@/theme';

const REP_OPTIONS: (number | null)[] = [null, ...Array.from({ length: 30 }, (_, i) => i + 1)];
const DAY_W = 76;
const DAY_GAP = 10;

type Open = { kind: 'reps' | 'load' | 'swap'; block: Block; exerciseId: string } | null;

function isDateKey(v: unknown): v is string {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

/** The workout screen: a strip of days, then one section at a time. */
export default function WorkoutScreen() {
  const params = useLocalSearchParams<{ kind?: string; date?: string }>();
  const kind: WorkoutKind = isWorkoutKind(params.kind) ? params.kind : 'today';
  const today = todayKey();
  // Only the daily workout moves between days; Quick and body-part workouts are for now.
  const date = kind === 'today' && isDateKey(params.date) ? params.date : today;
  return <Setup key={date} kind={kind} date={date} today={today} />;
}

function Setup({ kind, date, today }: { kind: WorkoutKind; date: string; today: string }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { workout, config, flexed, scheduled, day, shuffleKey, programmed } = useWorkout(kind, date);
  const resetConfig = useStore((s) => s.resetConfig);
  const reshuffle = useStore((s) => s.reshuffle);
  const begin = useActive((s) => s.begin);
  const [preview, setPreview] = useState(false);

  const isToday = date === today;
  const weekday = fromDateKey(date).toLocaleDateString(undefined, { weekday: 'long' });
  const start = () => {
    if (!workout) return;
    begin(applyConfig(workout, config), { scheduled, flexed });
    router.push('/session');
  };
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + Space.sm, paddingBottom: 130 }}>
        <View style={{ maxWidth: 640, width: '100%', alignSelf: 'center' }}>
          {/* Breadcrumb */}
          <Pressable accessibilityRole="button" accessibilityLabel="Back to Home" onPress={back} hitSlop={10} style={{ paddingHorizontal: Space.md, paddingBottom: Space.md, alignSelf: 'flex-start' }}>
            <Row gap={6}>
              <T style={{ fontFamily: Font.medium, fontSize: 22, color: p.textMuted, marginTop: -2 }}>‹</T>
              <T style={{ fontFamily: Font.medium, fontSize: 16, color: p.textMuted }}>Home</T>
              <T style={{ fontFamily: Font.medium, fontSize: 16, color: p.border }}>/</T>
              <T style={{ fontFamily: Font.display, fontSize: 18, letterSpacing: 1 }}>{kind === 'today' ? 'Workout' : kindLabel(kind, day)}</T>
            </Row>
          </Pressable>

          {kind === 'today' ? <DayStrip today={today} selected={date} /> : null}

          <View style={{ paddingHorizontal: Space.md, paddingTop: Space.lg, gap: Space.md }}>
            {workout ? (
              <>
                <Header
                  workout={workout}
                  onInfo={() => setPreview(true)}
                  onShuffle={!programmed && date >= today ? () => reshuffle(shuffleKey) : undefined}
                  onReset={() => resetConfig(workout.id)}
                />
                <Sections key={workout.id} workout={workout} config={config} />
              </>
            ) : (
              <View style={{ paddingVertical: Space.xxl, alignItems: 'center', gap: Space.sm }}>
                <T variant="display" style={{ fontSize: 30 }}>
                  Rest
                </T>
                <T variant="muted" style={{ textAlign: 'center', maxWidth: 280 }}>
                  Recover, walk, sleep. Want to move anyway? Use Quick or Workouts from Home.
                </T>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
      {/* Keep content from scrolling under the clock and battery. */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: p.bg }} />

      {workout ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: Space.md, paddingTop: Space.sm, paddingBottom: insets.bottom + Space.md, backgroundColor: p.bg }}>
          <Button
            title={isToday ? '▶  Begin' : date > today ? `Opens ${weekday}` : `${weekday} · past`}
            disabled={!isToday}
            onPress={start}
            style={{ maxWidth: 608, width: '100%', alignSelf: 'center' }}
          />
        </View>
      ) : null}

      {workout ? <PreviewSheet visible={preview} onClose={() => setPreview(false)} workout={workout} config={config} dayLabel={isToday ? undefined : weekday} /> : null}
    </View>
  );
}

/** Yesterday through a week ahead. Tap a day to see its workout. */
function DayStrip({ today, selected }: { today: string; selected: string }) {
  const p = usePalette();
  const rotation = useStore((s) => s.settings.rotation);
  const flexOverrides = useStore((s) => s.flexOverrides);
  const days = daysAround(today, rotation, flexOverrides);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // Open with yesterday peeking in from the left.
      contentOffset={{ x: DAY_W * 0.55, y: 0 }}
      contentContainerStyle={{ paddingHorizontal: Space.md, gap: DAY_GAP }}>
      {days.map((d) => {
        const sel = d.date === selected;
        const rest = d.type === 'rest';
        const bg = rest ? p.surfaceAlt : dayColor(d.type, p);
        const fg = rest ? p.textMuted : p.bg;
        return (
          <Pressable
            key={d.date}
            accessibilityRole="button"
            accessibilityState={{ selected: sel }}
            accessibilityLabel={`${d.weekday} ${d.dayOfMonth}, ${d.label}`}
            onPress={() => router.setParams({ date: d.date })}
            style={{ alignItems: 'center', gap: 6 }}>
            <View
              style={{
                width: DAY_W,
                height: 84,
                borderRadius: Radius.lg,
                backgroundColor: bg,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: d.date < today && !sel ? 0.55 : 1,
              }}>
              <T style={{ fontFamily: Font.semibold, fontSize: 12, letterSpacing: 1, color: fg }}>{d.weekday}</T>
              <T style={{ fontFamily: Font.display, fontSize: 24, lineHeight: 30, color: fg }}>{d.dayOfMonth}</T>
              <T numberOfLines={1} style={{ fontFamily: Font.medium, fontSize: 11, color: fg, opacity: 0.85 }}>
                {d.label}
              </T>
            </View>
            <View style={{ width: 28, height: 3, borderRadius: 2, backgroundColor: sel ? p.text : 'transparent' }} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function Header({ workout, onInfo, onShuffle, onReset }: { workout: Workout; onInfo: () => void; onShuffle?: () => void; onReset: () => void }) {
  const p = usePalette();
  return (
    <View style={{ gap: Space.sm, paddingBottom: Space.md, borderBottomWidth: 1, borderBottomColor: p.border }}>
      <T variant="display" style={{ fontSize: 34, lineHeight: 42 }}>
        {workout.name}
      </T>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="muted">
          {DAY_LABEL[workout.dayType]} · {Math.round(workout.totalSec / 60)} min
        </T>
        <Row gap={Space.sm}>
          <IconBtn label="Workout info" onPress={onInfo}>
            <T style={{ fontFamily: Font.semibold, fontSize: 15, color: p.text }}>i</T>
          </IconBtn>
          {onShuffle ? (
            <IconBtn label="Reshuffle" onPress={onShuffle}>
              <ShuffleIcon size={16} color={p.text} />
            </IconBtn>
          ) : null}
          <IconBtn label="Reset changes" onPress={onReset}>
            <T style={{ fontFamily: Font.semibold, fontSize: 16, color: p.text }}>↺</T>
          </IconBtn>
        </Row>
      </Row>
    </View>
  );
}

function sectionTag(b: Block) {
  if (b.format === 'SETS') return { kind: 'SETS', right: `${b.rounds} ROUNDS` };
  if (b.format === 'EMOM') return { kind: 'EMOM', right: `${b.rounds} MIN` };
  if (b.format === 'AMRAP') return { kind: 'AMRAP', right: `${Math.round(b.workSec / 60)} MIN` };
  return { kind: 'CIRCUIT', right: `${b.rounds} ${b.rounds === 1 ? 'ROUND' : 'ROUNDS'}` };
}

function sectionSummary(b: Block) {
  const n = b.exercises.length;
  if (b.format === 'SETS') return `One set of each · rest ${(b.rest ?? '1–2 min').replace(/ between rounds$/, '')}`;
  if (b.format === 'EMOM') return n > 1 ? `${n} movements · one each minute` : 'Every minute on the minute';
  if (b.format === 'AMRAP') return `As many rounds as possible · ${n} movements`;
  return `${b.rounds} ${b.rounds === 1 ? 'round' : 'rounds'} · ${b.workSec}s on${b.restSec ? ` / ${b.restSec}s off` : ''}`;
}

/** One section per page: swipe, tap the arrows, or tap a dot. */
function Sections({ workout, config }: { workout: Workout; config: WorkoutConfig }) {
  const p = usePalette();
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const pager = useRef<ScrollViewInstance>(null);
  const count = workout.blocks.length;
  const go = (i: number) => {
    const n = Math.max(0, Math.min(count - 1, i));
    setPage(n);
    pager.current?.scrollTo({ x: n * width, animated: true });
  };

  return (
    <View style={{ gap: Space.md }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {count > 1 ? (
        <Row style={{ justifyContent: 'space-between', paddingVertical: Space.sm }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous section" disabled={page === 0} onPress={() => go(page - 1)} hitSlop={12} style={{ opacity: page === 0 ? 0.25 : 1, transform: [{ scaleX: -1 }] }}>
            <ChevronIcon size={24} color={p.text} />
          </Pressable>
          <Row gap={8}>
            {workout.blocks.map((b, i) => (
              <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={`Section ${i + 1}: ${b.title}`} onPress={() => go(i)} hitSlop={6}>
                <View style={{ width: i === page ? 30 : 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: p.text, backgroundColor: i === page ? p.text : 'transparent' }} />
              </Pressable>
            ))}
          </Row>
          <Pressable accessibilityRole="button" accessibilityLabel="Next section" disabled={page === count - 1} onPress={() => go(page + 1)} hitSlop={12} style={{ opacity: page === count - 1 ? 0.25 : 1 }}>
            <ChevronIcon size={24} color={p.text} />
          </Pressable>
        </Row>
      ) : null}

      {width > 0 ? (
        <ScrollView
          ref={pager}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={32}
          onScroll={(e) => {
            const i = Math.round(e.nativeEvent.contentOffset.x / width);
            if (i !== page && i >= 0 && i < count) setPage(i);
          }}>
          {workout.blocks.map((b, i) => (
            <View key={b.id} style={{ width }}>
              <SectionCard workout={workout} block={b} index={i} config={config} />
            </View>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

function SectionCard({ workout, block: b, index, config }: { workout: Workout; block: Block; index: number; config: WorkoutConfig }) {
  const p = usePalette();
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const setSlot = useStore((s) => s.setSlot);
  const sessions = useStore((s) => s.sessions);
  const [open, setOpen] = useState<Open>(null);
  const unit = settings.unit;
  const owned = settings.bells[unit];
  const ctx = { sessions, unit, bells: owned };
  const tag = sectionTag(b);

  const openKey = open ? slotKey(open.block.id, open.exerciseId) : '';
  const openSlot = open ? config[openKey] : undefined;
  const openOriginal = open ? getExercise(open.exerciseId) : undefined;
  const openEx = openSlot?.exerciseId ? (getExercise(openSlot.exerciseId) ?? openOriginal) : openOriginal;
  const save = (slot: NonNullable<typeof openSlot>) => setSlot(workout.id, workout.dateKey, openKey, slot);

  return (
    <View style={{ borderWidth: 1, borderColor: p.border, borderRadius: Radius.lg, paddingHorizontal: Space.md, paddingTop: Space.md, paddingBottom: Space.sm }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ backgroundColor: p.surfaceAlt, borderRadius: Radius.pill, paddingHorizontal: 12, paddingVertical: 6 }}>
          <T variant="label" style={{ color: p.text }}>
            #{index + 1} | {b.title}
          </T>
        </View>
        <T variant="label">
          {tag.kind} · {tag.right}
        </T>
      </Row>
      <View style={{ height: 1, backgroundColor: p.border, marginTop: Space.md }} />
      <View style={{ alignItems: 'center', paddingVertical: Space.md, gap: 4 }}>
        <T variant="label" style={{ textAlign: 'center' }}>
          {sectionSummary(b)}
        </T>
        {b.rpe ? (
          <T variant="small" style={{ textAlign: 'center', color: p.accent }}>
            RPE {b.rpe} · {rpeHint(b.rpe)}
          </T>
        ) : null}
      </View>

      {b.exercises.map((e, ei) => {
        const original = getExercise(e.exerciseId);
        const c = config[slotKey(b.id, e.exerciseId)];
        if (!original || !c) return null;
        const ex = (c.exerciseId && getExercise(c.exerciseId)) || original;
        const swapped = ex.id !== original.id;
        const ld = formatLoad(c.load, unit, settings.bodyweight, ex.id);
        const last = ei === b.exercises.length - 1;
        return (
          <View key={`${e.exerciseId}-${ei}`} style={{ flexDirection: 'row', gap: Space.md }}>
            {/* Number and the dashed line joining the movements */}
            <View style={{ alignItems: 'center', width: 30 }}>
              <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: p.primary, alignItems: 'center', justifyContent: 'center' }}>
                <T style={{ fontFamily: Font.semibold, fontSize: 14, color: p.onPrimary }}>{ei + 1}</T>
              </View>
              {last ? null : <View style={{ flex: 1, width: 0, borderLeftWidth: 1.5, borderStyle: 'dashed', borderColor: p.border, marginVertical: 4 }} />}
            </View>

            <View style={{ flex: 1, gap: Space.sm, paddingBottom: last ? Space.md : Space.xl }}>
              <Row style={{ alignItems: 'flex-start' }}>
                <View style={{ flex: 1, minHeight: 30, justifyContent: 'center' }}>
                  <Link href={{ pathname: '/catalog/[id]', params: { id: ex.id } }} asChild>
                    <Pressable>
                      <T style={{ fontFamily: Font.display, fontSize: 20, lineHeight: 26 }}>{ex.name}</T>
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
                  hitSlop={8}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 6, paddingLeft: 8, opacity: pressed ? 0.6 : 1 })}>
                  <SwapIcon size={14} color={p.accent} />
                  <T style={{ fontFamily: Font.semibold, fontSize: 13, color: p.accent }}>Swap</T>
                </Pressable>
              </Row>
              <Row gap={Space.sm} style={{ alignItems: 'flex-start' }}>
                <Field label={b.format === 'INTERVAL' ? 'Reps / round' : 'Reps'} main={slotRepsLabel(c, e)} onPress={() => setOpen({ kind: 'reps', block: b, exerciseId: e.exerciseId })} />
                <Field label="Load" main={ld.main} sub={ld.sub} onPress={() => setOpen({ kind: 'load', block: b, exerciseId: e.exerciseId })} />
              </Row>
            </View>
          </View>
        );
      })}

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
                label: r === null ? nullRepsLabel(open.block, open.exerciseId) : openEx.unilateral ? `${r} per side` : String(r),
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
          onPick={(x) => {
            const be = open.block.exercises.find((y) => y.exerciseId === open.exerciseId)!;
            save(swapSlot(openSlot, be, x, ctx));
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
    </View>
  );
}

/** The "no set number" choice: the block's rep range, or work the whole interval. */
function nullRepsLabel(b: Block, exerciseId: string) {
  const reps = b.exercises.find((e) => e.exerciseId === exerciseId)?.reps;
  if (isRange(reps)) return `${reps} (range)`;
  if (reps && /s$/.test(reps)) return `${reps} (timed)`;
  return '— (work the full interval)';
}

function Field({ label, main, sub, onPress }: { label: string; main: string; sub?: string; onPress: () => void }) {
  const p = usePalette();
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <T variant="label" style={{ fontSize: 10 }}>
        {label}
      </T>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${main}`}
        onPress={onPress}
        style={({ pressed }) => ({
          height: 56,
          borderWidth: 1,
          borderColor: p.border,
          borderRadius: Radius.md,
          paddingHorizontal: 14,
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: pressed ? p.surfaceAlt : 'transparent',
        })}>
        <View style={{ flex: 1 }}>
          <T numberOfLines={1} style={{ fontFamily: Font.display, fontSize: 19 }}>
            {main}
          </T>
          {sub ? (
            <T variant="small" numberOfLines={1}>
              {sub}
            </T>
          ) : null}
        </View>
        <View style={{ transform: [{ rotate: '90deg' }] }}>
          <ChevronIcon size={14} color={p.textMuted} />
        </View>
      </Pressable>
    </View>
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
      style={({ pressed }) => ({ width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: p.border, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      {children}
    </Pressable>
  );
}
