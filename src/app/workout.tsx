import { Link, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EditPill } from '@/components/edit-pill';
import { FinisherSheet } from '@/components/finisher-sheet';
import { ChevronIcon, ShuffleIcon, SwapIcon } from '@/components/icons';
import { LoadSheet } from '@/components/load-sheet';
import { Meander } from '@/components/meander';
import { PreviewSheet } from '@/components/preview-sheet';
import { SelectSheet } from '@/components/sheet';
import { StylePicker } from '@/components/style-picker';
import { SwapSheet } from '@/components/swap-sheet';
import { Button, Row, T } from '@/components/ui';
import { getExercise } from '@/data/exercises';
import { applyConfig, formatLoad, isRange, slotKey, slotRepsLabel, swapSlot, type WorkoutConfig } from '@/engine/config';
import { fromDateKey, todayKey } from '@/engine/date';
import { finisherIndex } from '@/engine/finisher';
import { STYLE_NAME, styleForDate } from '@/engine/styles';
import { DAY_LABEL, type Block, type Workout } from '@/engine/types';
import { daysAround } from '@/lib/days';
import { useMembership } from '@/lib/membership';
import { roman } from '@/lib/roman';
import { rpeHint } from '@/lib/rpe';
import { isWorkoutKind, kindLabel, useWorkout, type WorkoutKind } from '@/lib/use-today';
import { useActive, useStore } from '@/store';
import { dayColor, Font, Space, usePalette } from '@/theme';

const REP_OPTIONS: (number | null)[] = [null, ...Array.from({ length: 30 }, (_, i) => i + 1)];
const DAY_W = 56;
const DAY_GAP = 4;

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
  const { workout, config, flexed, scheduled, day, shuffleKey, programmed, finisherChoice, style } = useWorkout(kind, date);
  const setFinisher = useStore((s) => s.setFinisher);
  const setStyle = useStore((s) => s.setStyle);
  const styleList = useStore((s) => s.settings.styles);
  const [finisherOpen, setFinisherOpen] = useState(false);
  const [styleOpen, setStyleOpen] = useState(false);
  const resetConfig = useStore((s) => s.resetConfig);
  const reshuffle = useStore((s) => s.reshuffle);
  const begin = useActive((s) => s.begin);
  const { canTrain } = useMembership();
  const [preview, setPreview] = useState(false);

  const isToday = date === today;
  const weekday = fromDateKey(date).toLocaleDateString(undefined, { weekday: 'long' });
  const start = () => {
    if (!workout) return;
    // After the free week, workouts open the membership screen instead.
    if (!canTrain) return router.push('/paywall');
    begin(applyConfig(workout, config), { scheduled, flexed });
    router.push('/session');
  };
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <View style={{ flex: 1, backgroundColor: p.bg, paddingLeft: insets.left, paddingRight: insets.right }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + Space.sm, paddingBottom: 130 }}>
        <View style={{ maxWidth: 640, width: '100%', alignSelf: 'center' }}>
          {/* Back, with a small label for where you are */}
          <Row style={{ paddingHorizontal: Space.md, paddingBottom: Space.md }} gap={Space.md}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back to Home" onPress={back} hitSlop={12}>
              <T style={{ fontFamily: Font.medium, fontSize: 26, color: p.textMuted, marginTop: -4 }}>‹</T>
            </Pressable>
            <T variant="label">{kind === 'today' ? 'The week' : kindLabel(kind, day)}</T>
          </Row>

          {kind === 'today' ? <DayStrip today={today} selected={date} /> : null}

          <View style={{ paddingHorizontal: Space.md, paddingTop: Space.lg, gap: Space.md }}>
            {workout ? (
              <>
                <Header
                  workout={workout}
                  onInfo={() => setPreview(true)}
                  onShuffle={!programmed && date >= today ? () => reshuffle(shuffleKey) : undefined}
                  onStyle={workout.style && date >= today ? () => setStyleOpen(true) : undefined}
                  onReset={() => resetConfig(workout.id)}
                />
                <Sections key={workout.id} workout={workout} config={config} onSwapFinisher={() => setFinisherOpen(true)} />
                {finisherIndex(workout) < 0 ? (
                  <Pressable accessibilityRole="button" onPress={() => setFinisherOpen(true)} hitSlop={8} style={{ alignSelf: 'center', paddingVertical: Space.sm }}>
                    <T style={{ fontFamily: Font.semibold, fontSize: 14, color: p.accent }}>+ Add a finisher</T>
                  </Pressable>
                ) : null}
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
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingLeft: insets.left + Space.md, paddingRight: insets.right + Space.md, paddingTop: Space.sm, paddingBottom: insets.bottom + Space.md, backgroundColor: p.bg }}>
          <Button
            title={isToday ? (canTrain ? '▶  Begin' : 'Begin · join to train') : date > today ? `Opens ${weekday}` : `${weekday} · past`}
            disabled={!isToday}
            onPress={start}
            style={{ maxWidth: 608, width: '100%', alignSelf: 'center' }}
          />
        </View>
      ) : null}

      <StylePicker
        visible={styleOpen}
        onClose={() => setStyleOpen(false)}
        current={style}
        rotationStyle={styleForDate(date, styleList)}
        onPick={(st) => setStyle(shuffleKey, st)}
      />

      <FinisherSheet visible={finisherOpen} onClose={() => setFinisherOpen(false)} current={finisherChoice} onPick={(c) => setFinisher(shuffleKey, c)} />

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
      contentOffset={{ x: DAY_W * 0.5, y: 0 }}
      contentContainerStyle={{ paddingHorizontal: Space.md, gap: DAY_GAP }}>
      {days.map((d) => {
        const sel = d.date === selected;
        const rest = d.type === 'rest';
        const past = d.date < today && !sel;
        return (
          <Pressable
            key={d.date}
            accessibilityRole="button"
            accessibilityState={{ selected: sel }}
            accessibilityLabel={`${d.weekday} ${d.dayOfMonth}, ${d.label}`}
            onPress={() => router.setParams({ date: d.date })}
            style={{ width: DAY_W, alignItems: 'center', gap: 6, opacity: past ? 0.45 : 1 }}>
            <T style={{ fontFamily: Font.medium, fontSize: 11, letterSpacing: 1.5, color: sel ? p.text : p.textMuted }}>{d.date === today ? 'TODAY' : d.weekday}</T>
            <View
              style={{
                width: 46,
                height: 46,
                borderRadius: 23,
                borderWidth: sel ? 1.5 : 0,
                borderColor: p.text,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <T style={{ fontFamily: Font.display, fontSize: 22, lineHeight: 30, color: sel ? p.text : p.textMuted }}>{d.dayOfMonth}</T>
            </View>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: rest ? 'transparent' : dayColor(d.type, p), borderWidth: rest ? 1 : 0, borderColor: p.border }} />
            <T numberOfLines={1} style={{ fontFamily: Font.medium, fontSize: 10, color: p.textMuted }}>
              {d.type === 'rest' ? 'Rest' : d.label === 'Today' ? DAY_LABEL[d.type].split(' ')[0] : d.label.split(' ')[0]}
            </T>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function Header({
  workout,
  onInfo,
  onShuffle,
  onStyle,
  onReset,
}: {
  workout: Workout;
  onInfo: () => void;
  onShuffle?: () => void;
  onStyle?: () => void;
  onReset: () => void;
}) {
  const p = usePalette();
  const lowCeiling = useStore((s) => !!s.settings.lowCeiling);
  const update = useStore((s) => s.updateSettings);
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
      <Row gap={Space.sm} style={{ flexWrap: 'wrap' }}>
        {workout.style ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Style: ${STYLE_NAME[workout.style]}. Change style`}
            disabled={!onStyle}
            onPress={onStyle}
            hitSlop={8}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 5, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: p.border, opacity: pressed ? 0.6 : 1 })}>
            <T style={{ fontFamily: Font.semibold, fontSize: 13, color: p.text }}>{STYLE_NAME[workout.style]}</T>
            {onStyle ? <T style={{ fontFamily: Font.semibold, fontSize: 13, color: p.accent }}>· change</T> : null}
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel="Low ceiling: no standing overhead movements"
          accessibilityState={{ checked: lowCeiling }}
          onPress={() => update({ lowCeiling: !lowCeiling })}
          hitSlop={8}
          style={({ pressed }) => ({ paddingVertical: 5, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: lowCeiling ? p.text : p.border, backgroundColor: lowCeiling ? p.text : 'transparent', opacity: pressed ? 0.6 : 1 })}>
          <T style={{ fontFamily: Font.semibold, fontSize: 13, color: lowCeiling ? p.bg : p.text }}>Low ceiling · {lowCeiling ? 'on' : 'off'}</T>
        </Pressable>
      </Row>
    </View>
  );
}

/** "Every minute · 24 min" — how the section runs, in one line. */
function sectionLine(b: Block) {
  const n = b.exercises.length;
  if (b.format === 'SETS') return `${b.rounds} rounds, one set of each · rest ${(b.rest ?? '1–2 min').replace(/ between rounds$/, '')}`;
  if (b.format === 'EMOM') return n > 1 ? `Every minute, ${n} movements in turn · ${b.rounds} min` : `Every minute on the minute · ${b.rounds} min`;
  if (b.format === 'AMRAP') return `As many rounds as you can · ${Math.round(b.workSec / 60)} min`;
  return `${b.rounds} ${b.rounds === 1 ? 'round' : 'rounds'} · ${b.workSec}s on${b.restSec ? ` / ${b.restSec}s off` : ''}`;
}

/** "20 reps", "8–10 reps", "6 / side", "30s", "Full interval". */
function repsPill(label: string) {
  if (label === '—') return 'Full interval';
  if (label.endsWith('/side')) return `${label.replace('/side', '')} / side`;
  if (/^\d+(–\d+)?$/.test(label)) return `${label} reps`;
  return label;
}

/** One section per page: swipe, tap the arrows, or tap a dot. */
function Sections({ workout, config, onSwapFinisher }: { workout: Workout; config: WorkoutConfig; onSwapFinisher: () => void }) {
  const p = usePalette();
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const pager = useRef<ScrollViewInstance>(null);
  // Folding or opening the phone changes the page width; stay on the same section.
  const resizing = useRef(false);
  const count = workout.blocks.length;
  const go = (i: number) => {
    const n = Math.max(0, Math.min(count - 1, i));
    setPage(n);
    pager.current?.scrollTo({ x: n * width, animated: true });
  };

  return (
    <View style={{ gap: Space.md }} onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w === width) return;
        resizing.current = width > 0;
        setWidth(w);
      }}>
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
          onContentSizeChange={() => {
            if (!resizing.current) return;
            pager.current?.scrollTo({ x: page * width, animated: false });
            resizing.current = false;
          }}
          onScroll={(e) => {
            if (resizing.current) return;
            const i = Math.round(e.nativeEvent.contentOffset.x / width);
            if (i !== page && i >= 0 && i < count) setPage(i);
          }}>
          {workout.blocks.map((b, i) => (
            <View key={b.id} style={{ width }}>
              <SectionCard workout={workout} block={b} index={i} config={config} onSwapFinisher={i === finisherIndex(workout) ? onSwapFinisher : undefined} />
            </View>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

function SectionCard({
  workout,
  block: b,
  index,
  config,
  onSwapFinisher,
}: {
  workout: Workout;
  block: Block;
  index: number;
  config: WorkoutConfig;
  /** Only on the finisher: swap the whole block. */
  onSwapFinisher?: () => void;
}) {
  const p = usePalette();
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const setSlot = useStore((s) => s.setSlot);
  const sessions = useStore((s) => s.sessions);
  const [open, setOpen] = useState<Open>(null);
  const unit = settings.unit;
  const owned = settings.bells[unit];
  const ctx = { sessions, unit, bells: owned };

  const openKey = open ? slotKey(open.block.id, open.exerciseId) : '';
  const openSlot = open ? config[openKey] : undefined;
  const openOriginal = open ? getExercise(open.exerciseId) : undefined;
  const openEx = openSlot?.exerciseId ? (getExercise(openSlot.exerciseId) ?? openOriginal) : openOriginal;
  const save = (slot: NonNullable<typeof openSlot>) => setSlot(workout.id, workout.dateKey, openKey, slot);

  return (
    <View style={{ paddingTop: Space.sm, paddingBottom: Space.sm }}>
      {/* I · Full Body, then how the section runs */}
      <View style={{ alignItems: 'center', gap: 4, paddingBottom: Space.md }}>
        <T style={{ fontFamily: Font.display, fontSize: 20, letterSpacing: 2, textAlign: 'center' }}>
          {roman(index + 1)} · {b.title}
        </T>
        <T style={{ fontFamily: Font.body, fontStyle: 'italic', fontSize: 14, color: p.textMuted, textAlign: 'center' }}>{sectionLine(b)}</T>
        {b.rpe ? (
          <T variant="small" style={{ textAlign: 'center', color: p.accent }}>
            RPE {b.rpe} · {rpeHint(b.rpe)}
          </T>
        ) : null}
        {onSwapFinisher ? (
          <>
            {b.note ? (
              <T variant="small" style={{ textAlign: 'center', marginTop: 2 }} color={p.textMuted}>
                {b.note}
              </T>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Swap finisher"
              onPress={onSwapFinisher}
              hitSlop={8}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: Space.sm, paddingVertical: 6, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: p.border, opacity: pressed ? 0.6 : 1 })}>
              <SwapIcon size={14} color={p.accent} />
              <T style={{ fontFamily: Font.semibold, fontSize: 13, color: p.accent }}>Swap finisher</T>
            </Pressable>
          </>
        ) : null}
      </View>
      <Meander height={10} opacity={0.35} />
      <View style={{ height: Space.md }} />

      {b.exercises.map((e, ei) => {
        const original = getExercise(e.exerciseId);
        const c = config[slotKey(b.id, e.exerciseId)];
        if (!original || !c) return null;
        const ex = (c.exerciseId && getExercise(c.exerciseId)) || original;
        const swapped = ex.id !== original.id;
        const ld = formatLoad(c.load, unit, settings.bodyweight, ex.id);
        const last = ei === b.exercises.length - 1;
        return (
          <View key={`${e.exerciseId}-${ei}`} style={{ flexDirection: 'row', gap: Space.md, borderTopWidth: ei === 0 ? 0 : 1, borderTopColor: p.border, paddingTop: ei === 0 ? 0 : Space.md }}>
            {/* Numeral in the margin */}
            <T style={{ width: 26, paddingTop: 4, fontFamily: Font.display, fontSize: 14, color: p.textMuted, textAlign: 'right' }}>{roman(ei + 1)}</T>

            <View style={{ flex: 1, gap: Space.sm, paddingBottom: last ? Space.sm : Space.md }}>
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
                  ) : e.insteadOf ? (
                    <T variant="small">in place of {getExercise(e.insteadOf)?.name}</T>
                  ) : null}
                  {settings.lowCeiling && ex.overhead ? (
                    <T variant="small" color={p.accent}>
                      goes overhead
                    </T>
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
              <Row gap={Space.sm} style={{ flexWrap: 'wrap' }}>
                <EditPill
                  text={repsPill(slotRepsLabel(c, e))}
                  label={`Reps for ${ex.name}: ${slotRepsLabel(c, e)}`}
                  onPress={() => setOpen({ kind: 'reps', block: b, exerciseId: e.exerciseId })}
                />
                <EditPill text={ld.main} sub={ld.sub} label={`Load for ${ex.name}: ${ld.main}`} onPress={() => setOpen({ kind: 'load', block: b, exerciseId: e.exerciseId })} />
              </Row>
            </View>
          </View>
        );
      })}

      {open && openSlot && openEx && open.kind === 'reps' && (
        <SelectSheet
          visible
          onClose={() => setOpen(null)}
          title="The reps"
          subtitle={`${openEx.name} · ${open.block.title}${openEx.unilateral ? ' · per side' : ''}`}
          sections={[
            {
              options: [...REP_OPTIONS, ...(openSlot.reps !== null && openSlot.reps > 30 ? [openSlot.reps] : [])].map((r) => ({
                value: r,
                label: r === null ? nullRepsLabel(open.block, open.exerciseId) : String(r),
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
  if (isRange(reps)) return `${reps} range`;
  if (reps && /s$/.test(reps)) return `${reps} (timed)`;
  return 'Full interval';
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
