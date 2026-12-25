import { Redirect, router } from "expo-router";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Pressable, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ExerciseVideo } from "@/components/exercise-video";
import {
  CloseIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
} from "@/components/icons";
import { EditPill } from "@/components/edit-pill";
import { TimerRing } from "@/components/timer-ring";
import { Button, Row, T } from "@/components/ui";
import { getExercise } from "@/data/exercises";
import { motivationFor, type Motivation } from "@/data/motivation";
import { videoFor } from "@/data/videos";
import {
  advance,
  back,
  buildTimeline,
  elapsedSec,
  pause,
  phaseElapsedMs,
  remainingMs,
  resume,
  skip,
  startTimer,
  timelineDuration,
  type Phase,
  type TimerState,
} from "@/engine/timer";
import { shortLoad, type Load } from "@/engine/config";
import { LoadSheet } from "@/components/load-sheet";
import { SelectSheet } from "@/components/sheet";
import {
  overrideFrom,
  type Override,
  formatVolume,
  phaseVolumeKg,
  roundVolumeKg,
  sessionVolumeKg,
} from "@/engine/volume";
import type { WeightUnit } from "@/data/bells";
import { useCues } from "@/lib/cues";
import { usePanes } from "@/lib/use-panes";
import { useActive, useStore } from "@/store";
import { Font, Space, usePalette } from "@/theme";

/** The "+1 round" pill and the space above it. */
const ROUND_BUTTON_H = 64;

function fmt(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export default function Session() {
  const workout = useActive((s) => s.workout);
  if (!workout) return <Redirect href="/" />;
  return <Player />;
}

function useScreenAwake() {
  useEffect(() => {
    const tag = "diomedes-session";
    let active = false;
    activateKeepAwakeAsync(tag)
      .then(() => (active = true))
      .catch(() => {});
    return () => {
      if (active) deactivateKeepAwake(tag).catch(() => {});
    };
  }, []);
}

function Player() {
  useScreenAwake();
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { wide, gap, leftWidth } = usePanes();
  const [ringRoom, setRingRoom] = useState(Infinity);
  const workout = useActive((s) => s.workout)!;
  const finish = useActive((s) => s.finish);
  const settings = useStore((s) => s.settings);
  const unit = settings.unit;
  const cue = useCues({ sound: settings.sound, haptics: settings.haptics });

  const phases = useMemo(
    () =>
      buildTimeline(
        workout,
        new Set(
          workout.blocks
            .flatMap((b) => b.exercises.map((e) => e.exerciseId))
            .filter((id) => getExercise(id)?.unilateral),
        ),
      ),
    [workout],
  );
  const total = useMemo(() => timelineDuration(phases), [phases]);

  const [state, setState] = useState<TimerState>(() => startTimer(Date.now()));
  // Real time spent (self-paced sets make the plan's estimate inexact). Pauses don't count.
  const [startedAt] = useState(() => Date.now());
  const pausedMs = useRef(0);
  const realSec = (s: TimerState, t: number) => {
    const pausedNow = s.pausedAt !== null ? t - s.pausedAt : 0;
    return Math.max(
      0,
      Math.round((t - startedAt - pausedMs.current - pausedNow) / 1000),
    );
  };
  const [now, setNow] = useState(() => Date.now());
  // Discard needs a second tap so it can't be hit by accident.
  const [discardArmed, setDiscardArmed] = useState(false);

  // Weight moved: finished work phases (skipped timed work doesn't count) + finisher rounds.
  const [skipped, setSkipped] = useState<ReadonlySet<number>>(() => new Set());
  // A day can have more than one AMRAP (e.g. conditioning, then a finisher): rounds and changes are kept per block.
  const [amrapRounds, setAmrapRounds] = useState<Record<number, number>>({});
  // Changes made mid-workout: per phase (sets, minutes) and per AMRAP movement.
  const [overrides, setOverrides] = useState<Record<number, Override>>({});
  const [amrapOverrides, setAmrapOverrides] = useState<
    Record<number, Record<number, Override>>
  >({});
  const [editing, setEditing] = useState<{
    kind: "reps" | "load";
    phaseIdx?: number;
    /** Block index and movement index, for an AMRAP. */
    amrap?: { block: number; idx: number };
  } | null>(null);
  const bw = settings.bodyweight;
  const amrapBlocks = useMemo(
    () =>
      workout.blocks
        .map((b, i) => ({ b, i }))
        .filter((x) => x.b.format === "AMRAP"),
    [workout],
  );
  const tracksWeight = useMemo(
    () =>
      amrapBlocks.some((x) => roundVolumeKg(x.b, bw) > 0) ||
      phases.some((ph) => phaseVolumeKg(ph, bw) > 0),
    [phases, amrapBlocks, bw],
  );
  const totalAmrapRounds = Object.values(amrapRounds).reduce((a, n) => a + n, 0);
  const movedKg =
    sessionVolumeKg(phases, state.index, state.done, skipped, bw, overrides) +
    amrapBlocks.reduce(
      (a, x) =>
        a + (amrapRounds[x.i] ?? 0) * roundVolumeKg(x.b, bw, amrapOverrides[x.i]),
      0,
    );
  /** Reps and load for a phase, after any change made during the workout. */
  const eff = (i: number): { reps?: string; load?: Load } => ({
    reps: overrides[i]?.reps ?? phases[i]?.reps,
    load: overrides[i]?.load ?? phases[i]?.load,
  });
  const amrapEff = (bi: number, i: number) => ({
    reps: amrapOverrides[bi]?.[i]?.reps ?? workout.blocks[bi]?.exercises[i]?.reps,
    load: amrapOverrides[bi]?.[i]?.load ?? workout.blocks[bi]?.exercises[i]?.load,
  });
  /** What was actually used last for each movement — fills in the log screen. */
  const usedNow = () => {
    const used: Record<string, { reps?: string; load?: Load }> = {};
    phases.forEach((ph, i) => {
      if (ph.kind === "work" && ph.exerciseIds.length === 1)
        used[ph.exerciseIds[0]] = eff(i);
    });
    amrapBlocks.forEach((x) =>
      x.b.exercises.forEach((e, i) => (used[e.exerciseId] = amrapEff(x.i, i))),
    );
    return used;
  };

  // Tick
  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      setState((s) => advance(s, phases, t));
    }, 100);
    return () => clearInterval(id);
  }, [phases]);

  // Cues
  const prev = useRef({ index: -1, sec: -1, switched: false });
  const rem = remainingMs(state, phases, now);
  const phase = phases[state.index];
  const sec = Math.ceil(rem / 1000);

  useEffect(() => {
    if (state.done) return;
    const r = prev.current;
    if (r.index !== state.index) {
      if (r.index !== -1) cue(phase.kind === "work" ? "go" : "rest");
      prev.current = { index: state.index, sec, switched: false };
      return;
    }
    if (sec !== r.sec) {
      if (sec <= 3 && sec >= 1 && state.pausedAt === null) cue("tick");
      if (
        phase.switchSides &&
        !r.switched &&
        sec <= Math.floor(phase.durationSec / 2)
      ) {
        cue("switch");
        r.switched = true;
      }
      r.sec = sec;
    }
  }, [state.index, sec, state.done, state.pausedAt, phase, cue]);

  // Done
  useEffect(() => {
    if (!state.done) return;
    cue("done");
    finish(realSec(state, Date.now()), {
      volumeKg: movedKg,
      amrapRounds: totalAmrapRounds,
      used: usedNow(),
    });
    router.replace("/complete");
  }, [state.done]); // eslint-disable-line react-hooks/exhaustive-deps

  const paused = state.pausedAt !== null;
  const doPause = () => setState((s) => pause(s, Date.now()));
  const doResume = () => {
    const t = Date.now();
    if (state.pausedAt !== null) pausedMs.current += t - state.pausedAt;
    setState((s) => resume(s, t));
    setDiscardArmed(false);
  };
  const endAndLog = () => {
    finish(realSec(state, Date.now()), {
      volumeKg: movedKg,
      used: usedNow(),
      amrapRounds: totalAmrapRounds,
      endedEarly: true,
    });
    router.replace("/complete");
  };
  const words = settings.words !== false;
  // Between sections: wait for "Start" so you can get the next bells ready.
  const gate = !!phase.gate && !state.done;
  const gateBlock = workout.blocks[phase.blockIndex];
  // A self-paced set counts up and waits for "Set done".
  const open = !!phase.open && !gate && !state.done;
  const progress = open || gate ? 1 : 1 - rem / (phase.durationSec * 1000);
  const clock = open || gate ? phaseElapsedMs(state, now) : rem;
  const setDone = () => setState((s) => skip(s, phases, Date.now()));
  const startSection = setDone;
  // ⏭ on timed work: move on without counting its weight.
  const skipPhase = () => {
    if (phase.kind === "work") setSkipped((k) => new Set(k).add(state.index));
    setState((s) => skip(s, phases, Date.now()));
  };
  // ⏮: the phase you return to will count again once it's finished.
  const goBack = () => {
    const next = back(state, Date.now());
    setSkipped((k) => {
      if (!k.has(next.index)) return k;
      const n = new Set(k);
      n.delete(next.index);
      return n;
    });
    setState(next);
  };
  const elapsedTotal = elapsedSec(state, phases, now);

  // During rest / get-ready, show the movement that's coming so the user can set up.
  const showIdx =
    phase.kind === "work" ? state.index : nextWorkIndex(phases, state.index);
  const showId = showIdx >= 0 ? phases[showIdx].exerciseIds[0] : undefined;
  const ex = showId ? getExercise(showId) : undefined;
  const upNextIdx = showIdx >= 0 ? nextWorkIndex(phases, showIdx + 1) : -1;
  const upNext = upNextIdx >= 0 ? phases[upNextIdx] : undefined;
  const ringColor =
    phase.kind === "work" ? p.work : phase.kind === "rest" ? p.rest : p.accent;

  const kindLabel = gate
    ? "Resting"
    : open
    ? "Your set"
    : phase.kind === "work"
      ? "Work"
      : phase.kind === "rest"
        ? "Rest"
        : "Get ready";
  const amrap =
    workout.blocks[phase.blockIndex]?.format === "AMRAP" &&
    phase.kind === "work";
  const bi = phase.blockIndex;
  // The ring takes the room that's left, so it never pushes into what's around it
  // on a short screen (an iPhone Duo, folded or open sideways).
  const ringSize = Math.max(
    120,
    Math.min(
      (wide ? leftWidth : width - insets.left - insets.right) - Space.xl * 2,
      height * (wide ? 0.55 : 0.3),
      wide ? 340 : 280,
      ringRoom - (amrap ? ROUND_BUTTON_H : 0),
    ),
  );

  const movement = (
    <>
        {/* Movement */}
        {/* Only show the film once a real video exists for this movement. */}
        {!gate && showId && videoFor(showId) ? (
          <ExerciseVideo
            exerciseId={showId}
            style={{ maxHeight: height * 0.28 }}
          />
        ) : null}

        {gate ? (
          <GateCard
            title={gateBlock.title}
            scheme={gateBlock.scheme}
            rows={gateBlock.exercises.map((e) => ({
              name: getExercise(e.exerciseId)?.name ?? e.exerciseId,
              detail: [e.reps, e.load ? shortLoad(e.load, unit) : undefined]
                .filter(Boolean)
                .join(" · "),
            }))}
          />
        ) : amrap ? (
          <View style={{ gap: 2 }}>
            <T variant="label">Each round</T>
            {phase.exerciseIds.map((id, i) => {
              const e = amrapEff(bi, i);
              return (
                <View
                  key={id}
                  style={{
                    gap: 4,
                    paddingVertical: 4,
                    // Short screen: name and pills share a line, leaving room for the ring.
                    ...(height < 720 && {
                      flexDirection: "row",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }),
                  }}
                >
                  <T variant="heading">{getExercise(id)?.name ?? id}</T>
                  <Row gap={Space.sm}>
                    <EditPill
                      text={
                        e.reps
                          ? `${e.reps}${/\d$/.test(e.reps) ? " reps" : ""}`
                          : "Reps"
                      }
                      label={`Change reps for ${getExercise(id)?.name}`}
                      onPress={() =>
                        setEditing({ kind: "reps", amrap: { block: bi, idx: i } })
                      }
                    />
                    {e.load ? (
                      <EditPill
                        text={shortLoad(e.load, unit)}
                        label={`Change load for ${getExercise(id)?.name}`}
                        onPress={() =>
                          setEditing({ kind: "load", amrap: { block: bi, idx: i } })
                        }
                      />
                    ) : null}
                  </Row>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={{ alignItems: "center", gap: 2 }}>
            <T variant="label">
              {phase.kind === "work" ? kindLabel : `${kindLabel} · next up`}
            </T>
            <T variant="title" style={{ textAlign: "center" }}>
              {ex?.name ?? ""}
            </T>
            {showIdx >= 0 && (eff(showIdx).reps || eff(showIdx).load) ? (
              <Row gap={Space.sm} style={{ marginTop: 6 }}>
                <EditPill
                  text={
                    eff(showIdx).reps
                      ? `${eff(showIdx).reps}${/\d$/.test(eff(showIdx).reps!) ? " reps" : ""}`
                      : "Reps"
                  }
                  label="Change reps"
                  onPress={() =>
                    setEditing({ kind: "reps", phaseIdx: showIdx })
                  }
                />
                {eff(showIdx).load ? (
                  <EditPill
                    text={shortLoad(eff(showIdx).load!, unit)}
                    label="Change load"
                    onPress={() =>
                      setEditing({ kind: "load", phaseIdx: showIdx })
                    }
                  />
                ) : null}
              </Row>
            ) : null}
            {phase.kind === "work" && phase.switchSides ? (
              <T variant="muted">switch sides at the beep</T>
            ) : null}
          </View>
        )}
    </>
  );

  const countdown = (
    <>
        {/* Countdown */}
        <View
          onLayout={(e) => setRingRoom(e.nativeEvent.layout.height)}
          style={{ alignItems: "center", flex: 1, justifyContent: "center" }}
        >
          <TimerRing size={ringSize} progress={progress} color={ringColor}>
            <T
              style={{
                fontFamily: Font.display,
                fontSize: ringSize * 0.26,
                lineHeight: ringSize * 0.32,
                color: p.text,
              }}
            >
              {fmt(clock)}
            </T>
            <T variant="label" color={ringColor}>
              {paused ? "Paused" : kindLabel}
            </T>
            {tracksWeight ? <Moved kg={movedKg} unit={unit} /> : null}
          </TimerRing>
          {amrap ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Round done"
              onPress={() =>
                setAmrapRounds((r) => ({ ...r, [bi]: (r[bi] ?? 0) + 1 }))
              }
              style={({ pressed }) => ({
                marginTop: Space.md,
                paddingVertical: 10,
                paddingHorizontal: Space.lg,
                borderRadius: 999,
                borderWidth: 1.5,
                borderColor: p.text,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <T style={{ fontFamily: Font.semibold, fontSize: 16 }}>
                +1 round
                {(amrapRounds[bi] ?? 0) > 0 ? `  ·  ${amrapRounds[bi]} done` : ""}
              </T>
            </Pressable>
          ) : null}
        </View>
    </>
  );

  const footer = (
    <>
        {upNext && !gate && (
          <T variant="muted" style={{ textAlign: "center" }}>
            Next: {getExercise(upNext.exerciseIds[0])?.name}
            {eff(upNextIdx).reps ? ` · ${eff(upNextIdx).reps}` : ""}
            {eff(upNextIdx).load
              ? ` · ${shortLoad(eff(upNextIdx).load!, unit)}`
              : ""}
          </T>
        )}

        {/* A line to carry you through the rest. Quiet during work. */}
        {words && phase.kind !== "work" && !open && !gate ? (
          <Words line={motivationFor(workout.seed, state.index)} />
        ) : null}

        {/* Controls */}
        {gate ? (
          <Row style={{ justifyContent: "center" }} gap={Space.md}>
            <RoundButton label="Previous" onPress={goBack}>
              <PrevIcon color={p.text} />
            </RoundButton>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Start ${gateBlock.title}`}
              onPress={startSection}
              style={({ pressed }) => ({
                height: 76,
                paddingHorizontal: Space.xl,
                borderRadius: 38,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: p.primary,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <T
                style={{
                  fontFamily: Font.semibold,
                  fontSize: 18,
                  color: p.onPrimary,
                }}
              >
                ▶ Start {startWord(gateBlock.format)}
              </T>
            </Pressable>
            <RoundButton label="Pause" onPress={doPause}>
              <PauseIcon color={p.text} />
            </RoundButton>
          </Row>
        ) : open ? (
          <Row style={{ justifyContent: "center" }} gap={Space.md}>
            <RoundButton label="Previous" onPress={goBack}>
              <PrevIcon color={p.text} />
            </RoundButton>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Set done"
              onPress={setDone}
              style={({ pressed }) => ({
                height: 76,
                paddingHorizontal: Space.xl,
                borderRadius: 38,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: p.primary,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <T
                style={{
                  fontFamily: Font.semibold,
                  fontSize: 18,
                  color: p.onPrimary,
                }}
              >
                ✓ Set done
              </T>
            </Pressable>
            <RoundButton label="Pause" onPress={doPause}>
              <PauseIcon color={p.text} />
            </RoundButton>
          </Row>
        ) : (
          <Row style={{ justifyContent: "center" }} gap={Space.xl}>
            <RoundButton label="Previous" onPress={goBack}>
              <PrevIcon color={p.text} />
            </RoundButton>
            <RoundButton
              big
              label={paused ? "Resume" : "Pause"}
              onPress={paused ? doResume : doPause}
            >
              {paused ? (
                <PlayIcon color={p.onPrimary} size={30} />
              ) : (
                <PauseIcon color={p.onPrimary} size={30} />
              )}
            </RoundButton>
            <RoundButton label="Skip" onPress={skipPhase}>
              <NextIcon color={p.text} />
            </RoundButton>
          </Row>
        )}
    </>
  );

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: p.bg,
        paddingTop: insets.top + Space.sm,
        paddingBottom: insets.bottom + Space.md,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <View
        style={{
          flex: 1,
          paddingHorizontal: Space.md,
          gap: Space.md,
          maxWidth: wide ? undefined : 640,
          width: "100%",
          alignSelf: "center",
        }}
      >
        {/* Top bar */}
        <Row style={{ justifyContent: "space-between" }}>
          <Pressable
            accessibilityLabel="End session"
            onPress={doPause}
            hitSlop={12}
          >
            <CloseIcon color={p.text} />
          </Pressable>
          <View style={{ alignItems: "center" }}>
            <T variant="label">{phase.blockTitle}</T>
            <T variant="small">
              {phase.label}
              {phase.rpe ? ` · RPE ${phase.rpe}` : ""}
            </T>
          </View>
          <T variant="small" style={{ minWidth: 44, textAlign: "right" }}>
            {fmt((total - elapsedTotal) * 1000)}
          </T>
        </Row>
        <View style={{ height: 3, backgroundColor: p.border, borderRadius: 2 }}>
          <View
            style={{
              height: 3,
              width: `${(elapsedTotal / total) * 100}%`,
              backgroundColor: p.accent,
              borderRadius: 2,
            }}
          />
        </View>

        {wide ? (
          <View style={{ flex: 1, flexDirection: "row", gap }}>
            <View style={{ width: leftWidth }}>{countdown}</View>
            <View style={{ flex: 1, justifyContent: "center", gap: Space.lg }}>
              {movement}
              {footer}
            </View>
          </View>
        ) : (
          <>
            {movement}
            {countdown}
            {footer}
          </>
        )}
      </View>

      {editing ? (
        <EditSheets
          editing={editing}
          onClose={() => setEditing(null)}
          exerciseId={
            editing.amrap
              ? workout.blocks[editing.amrap.block].exercises[editing.amrap.idx]
                  .exerciseId
              : phases[editing.phaseIdx!].exerciseIds[0]
          }
          context={
            editing.amrap
              ? workout.blocks[editing.amrap.block].title
              : phases[editing.phaseIdx!].blockTitle
          }
          current={
            editing.amrap
              ? amrapEff(editing.amrap.block, editing.amrap.idx)
              : eff(editing.phaseIdx!)
          }
          original={
            editing.amrap
              ? workout.blocks[editing.amrap.block].exercises[editing.amrap.idx]
                  .reps
              : phases[editing.phaseIdx!].reps
          }
          onChange={(change) => {
            if (editing.amrap) {
              const { block: b, idx: k } = editing.amrap;
              setAmrapOverrides((o) => ({
                ...o,
                [b]: { ...o[b], [k]: { ...o[b]?.[k], ...change } },
              }));
            } else {
              setOverrides((o) =>
                overrideFrom(phases, editing.phaseIdx!, change, o),
              );
            }
          }}
        />
      ) : null}

      {paused && !state.done ? (
        <View
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: p.bg,
            paddingTop: insets.top + Space.xl,
            paddingBottom: insets.bottom + Space.lg,
            paddingLeft: insets.left + Space.lg,
            paddingRight: insets.right + Space.lg,
            justifyContent: "space-between",
          }}
        >
          <View
            style={{
              alignItems: "center",
              gap: Space.sm,
              maxWidth: 420,
              width: "100%",
              alignSelf: "center",
            }}
          >
            <T variant="label">{phase.blockTitle}</T>
            <T
              style={{
                fontFamily: Font.display,
                fontSize: 40,
                lineHeight: 52,
                letterSpacing: 2,
                color: p.text,
              }}
            >
              Paused
            </T>
            <T variant="muted" style={{ textAlign: "center" }}>
              {fmt(elapsedTotal * 1000)} in
              {tracksWeight ? ` · ${formatVolume(movedKg, unit)} moved` : ""}
            </T>
          </View>

          {words ? (
            <Words
              big
              line={motivationFor(
                workout.seed,
                Math.floor((state.pausedAt ?? 0) / 1000),
              )}
            />
          ) : (
            <View />
          )}

          <View
            style={{
              gap: Space.sm,
              maxWidth: 420,
              width: "100%",
              alignSelf: "center",
            }}
          >
            <Button title="Resume" onPress={doResume} />
            <Button
              title="End & log what I did"
              kind="ghost"
              onPress={endAndLog}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                discardArmed ? "Tap again to discard" : "Discard session"
              }
              onPress={() => {
                if (!discardArmed) return setDiscardArmed(true);
                useActive.getState().clear();
                router.back();
              }}
              hitSlop={8}
              style={{ alignSelf: "center", padding: Space.sm }}
            >
              <T
                style={{
                  fontFamily: Font.semibold,
                  fontSize: 14,
                  color: p.danger,
                }}
              >
                {discardArmed
                  ? "Tap again to discard"
                  : "Discard, don't log"}
              </T>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** A small tappable "8 reps ✎" chip for changing reps or load mid-workout. */

const REP_CHOICES = Array.from({ length: 40 }, (_, i) => i + 1);

/** The setup screen's reps and load pickers, reused mid-workout. */
function EditSheets({
  editing,
  onClose,
  exerciseId,
  context,
  current,
  original,
  onChange,
}: {
  editing: { kind: "reps" | "load" };
  onClose: () => void;
  exerciseId: string;
  context: string;
  current: { reps?: string; load?: Load };
  original?: string;
  onChange: (change: Override) => void;
}) {
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const ex = getExercise(exerciseId);
  if (!ex) return null;
  const perSide = ex.unilateral || !!original?.includes("/side");
  const label = (n: number) => (perSide ? `${n}/side` : String(n));
  if (editing.kind === "reps") {
    const cur =
      current.reps?.match(/^\d+/) && !/[–-]/.test(current.reps)
        ? Number(current.reps.match(/^\d+/)![0])
        : null;
    return (
      <SelectSheet
        visible
        onClose={onClose}
        title="Reps you did"
        subtitle={`${ex.name} · ${context}${perSide ? " · per side" : ""} · from now on`}
        sections={[
          {
            options: [
              ...(original && original !== current.reps
                ? [{ value: -1, label: `${original} (as planned)` }]
                : []),
              ...REP_CHOICES.map((n) => ({
                value: n,
                label: String(n),
              })),
            ],
          },
        ]}
        isSelected={(n) => n === cur}
        onSelect={(n) => onChange({ reps: n === -1 ? original : label(n) })}
        custom={{
          label: "Other",
          suffix: perSide ? "per side" : "reps",
          onSubmit: (n) => onChange({ reps: label(n) }),
        }}
      />
    );
  }
  return (
    <LoadSheet
      visible
      onClose={onClose}
      exercise={ex}
      context={`${context} · from now on`}
      value={
        current.load ?? {
          kind: "bell",
          value: settings.bells[settings.unit][0] ?? 16,
          unit: settings.unit,
        }
      }
      onChange={(l) => onChange({ load: l })}
      unit={settings.unit}
      onUnit={(u) => update({ unit: u })}
      owned={settings.bells[settings.unit]}
      bodyweight={settings.bodyweight}
    />
  );
}

/** Running total of weight moved, set inside the timer ring. Flashes the accent colour when it goes up. */
function Moved({ kg, unit }: { kg: number; unit: WeightUnit }) {
  const p = usePalette();
  const text = formatVolume(kg, unit);
  return (
    <View style={{ alignItems: "center", marginTop: Space.sm }}>
      {/* Re-keyed on each change so the flash replays. */}
      <FlashValue key={text} text={text} from={p.accent} to={p.text} />
      <T style={{ fontFamily: Font.body, fontStyle: "italic", fontSize: 12, color: p.textMuted }}>moved</T>
    </View>
  );
}

function FlashValue({
  text,
  from,
  to,
}: {
  text: string;
  from: string;
  to: string;
}) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 900,
      useNativeDriver: false,
    }).start();
  }, [v]);
  const color = v.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  return (
    <Animated.Text style={{ fontFamily: Font.display, fontSize: 18, lineHeight: 26, color }}>
      {text}
    </Animated.Text>
  );
}

/** "Start EMOM", "Start AMRAP", "Start sets", "Start intervals". */
function startWord(format: string): string {
  if (format === "EMOM" || format === "AMRAP") return format;
  if (format === "SETS") return "sets";
  return "intervals";
}

/** Between sections: what's next, so you can set up before starting the clock. */
function GateCard({
  title,
  scheme,
  rows,
}: {
  title: string;
  scheme: string;
  rows: { name: string; detail: string }[];
}) {
  const p = usePalette();
  return (
    <View style={{ alignItems: "center", gap: 4 }}>
      <T variant="label">Up next</T>
      <T variant="title" style={{ textAlign: "center" }}>
        {title}
      </T>
      <T
        style={{
          fontFamily: Font.body,
          fontStyle: "italic",
          fontSize: 14,
          color: p.textMuted,
        }}
      >
        {scheme}
      </T>
      <View style={{ marginTop: Space.sm, gap: 4, alignSelf: "stretch" }}>
        {rows.map((r, i) => (
          <Row
            key={`${r.name}-${i}`}
            style={{ justifyContent: "space-between" }}
            gap={Space.md}
          >
            <T variant="heading" style={{ flex: 1, fontSize: 15 }}>
              {r.name}
            </T>
            <T variant="small">{r.detail}</T>
          </Row>
        ))}
      </View>
      <T variant="muted" style={{ marginTop: Space.sm, textAlign: "center" }}>
        Get your bells ready. The clock starts when you tap Start.
      </T>
    </View>
  );
}

function nextWorkIndex(phases: Phase[], from: number): number {
  for (let i = Math.max(0, from); i < phases.length; i++)
    if (phases[i].kind === "work") return i;
  return -1;
}

function RoundButton({
  children,
  onPress,
  big,
  label,
}: {
  children: React.ReactNode;
  onPress: () => void;
  big?: boolean;
  label: string;
}) {
  const p = usePalette();
  const size = big ? 76 : 54;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: big ? p.primary : p.surfaceAlt,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {children}
    </Pressable>
  );
}

/** One motivation line, with its source in small caps. */
function Words({ line, big }: { line: Motivation; big?: boolean }) {
  const p = usePalette();
  return (
    <View style={{ alignItems: "center", alignSelf: "center", gap: 4, maxWidth: 480, paddingHorizontal: Space.md }}>
      <T
        numberOfLines={big ? 5 : 3}
        style={{
          fontFamily: Font.displaySemi,
          fontSize: big ? 20 : 15,
          lineHeight: big ? 30 : 22,
          textAlign: "center",
          color: big ? p.text : p.textMuted,
        }}
      >
        {line.text}
      </T>
      {line.source ? (
        <T variant="label" style={{ fontSize: 11 }}>
          {line.source}
        </T>
      ) : null}
    </View>
  );
}
