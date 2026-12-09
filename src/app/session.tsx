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
import { TimerRing } from "@/components/timer-ring";
import { Button, Row, T } from "@/components/ui";
import { getExercise } from "@/data/exercises";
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
import { shortLoad } from "@/engine/config";
import {
  formatVolume,
  phaseVolumeKg,
  roundVolumeKg,
  sessionVolumeKg,
} from "@/engine/volume";
import type { WeightUnit } from "@/data/bells";
import { useCues } from "@/lib/cues";
import { useActive, useStore } from "@/store";
import { Font, Radius, Space, usePalette } from "@/theme";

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
  const [confirmExit, setConfirmExit] = useState(false);

  // Weight moved: finished work phases (skipped timed work doesn't count) + finisher rounds.
  const [skipped, setSkipped] = useState<ReadonlySet<number>>(() => new Set());
  const [amrapRounds, setAmrapRounds] = useState(0);
  const amrapRoundKg = useMemo(
    () =>
      workout.blocks
        .filter((b) => b.format === "AMRAP")
        .reduce((a, b) => a + roundVolumeKg(b), 0),
    [workout],
  );
  const tracksWeight = useMemo(
    () => amrapRoundKg > 0 || phases.some((ph) => phaseVolumeKg(ph) > 0),
    [phases, amrapRoundKg],
  );
  const movedKg =
    sessionVolumeKg(phases, state.index, state.done, skipped) +
    amrapRounds * amrapRoundKg;

  // Tick
  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      setState((s) => advance(s, phases, t));
    }, 200);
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
    finish(realSec(state, Date.now()), { volumeKg: movedKg, amrapRounds });
    router.replace("/complete");
  }, [state.done]); // eslint-disable-line react-hooks/exhaustive-deps

  const paused = state.pausedAt !== null;
  // A self-paced set counts up and waits for "Set done".
  const open = !!phase.open && !state.done;
  const progress = open ? 1 : 1 - rem / (phase.durationSec * 1000);
  const clock = open ? phaseElapsedMs(state, now) : rem;
  const setDone = () => setState((s) => skip(s, phases, Date.now()));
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
  const ringSize = Math.min(width - Space.xl * 2, height * 0.3, 280);

  const kindLabel = open
    ? "Your set"
    : phase.kind === "work"
      ? "Work"
      : phase.kind === "rest"
        ? "Rest"
        : "Get ready";
  const amrap =
    workout.blocks[phase.blockIndex]?.format === "AMRAP" &&
    phase.kind === "work";

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: p.bg,
        paddingTop: insets.top + Space.sm,
        paddingBottom: insets.bottom + Space.md,
      }}
    >
      <View
        style={{
          flex: 1,
          paddingHorizontal: Space.md,
          gap: Space.md,
          maxWidth: 640,
          width: "100%",
          alignSelf: "center",
        }}
      >
        {/* Top bar */}
        <Row style={{ justifyContent: "space-between" }}>
          <Pressable
            accessibilityLabel="End session"
            onPress={() => setConfirmExit(true)}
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

        {/* Movement */}
        {/* Only show the film once a real video exists for this movement. */}
        {showId && videoFor(showId) ? (
          <ExerciseVideo
            exerciseId={showId}
            style={{ maxHeight: height * 0.28 }}
          />
        ) : null}

        {amrap ? (
          <View style={{ gap: 2 }}>
            <T variant="label">Each round</T>
            {phase.exerciseIds.map((id, i) => (
              <T key={id} variant="heading">
                {workout.blocks[phase.blockIndex].exercises[i].reps} ·{" "}
                {getExercise(id)?.name ?? id}
                {workout.blocks[phase.blockIndex].exercises[i].load
                  ? ` · ${shortLoad(workout.blocks[phase.blockIndex].exercises[i].load!, unit)}`
                  : ""}
              </T>
            ))}
          </View>
        ) : (
          <View style={{ alignItems: "center", gap: 2 }}>
            <T variant="label">
              {phase.kind === "work" ? kindLabel : `${kindLabel} · next up`}
            </T>
            <T variant="title" style={{ textAlign: "center" }}>
              {ex?.name ?? ""}
            </T>
            {phase.kind === "work" &&
              (phase.reps || phase.switchSides || phase.load) && (
                <T variant="muted">
                  {[
                    phase.reps
                      ? `${phase.reps}${/\d$/.test(phase.reps) ? " reps" : ""}`
                      : "",
                    phase.load ? shortLoad(phase.load, unit) : "",
                    phase.switchSides ? "switch sides at the beep" : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </T>
              )}
          </View>
        )}

        {/* Countdown */}
        <View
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
          </TimerRing>
          {amrap ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Round done"
              onPress={() => setAmrapRounds((n) => n + 1)}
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
                +1 round{amrapRounds > 0 ? `  ·  ${amrapRounds} done` : ""}
              </T>
            </Pressable>
          ) : null}
        </View>

        {upNext && (
          <T variant="muted" style={{ textAlign: "center" }}>
            Next: {getExercise(upNext.exerciseIds[0])?.name}
            {upNext.reps ? ` · ${upNext.reps}` : ""}
            {upNext.load ? ` · ${shortLoad(upNext.load, unit)}` : ""}
          </T>
        )}

        {/* Controls */}
        {open ? (
          <Row style={{ justifyContent: "center" }} gap={Space.lg}>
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
          </Row>
        ) : (
          <Row style={{ justifyContent: "center" }} gap={Space.xl}>
            <RoundButton label="Previous" onPress={goBack}>
              <PrevIcon color={p.text} />
            </RoundButton>
            <RoundButton
              big
              label={paused ? "Resume" : "Pause"}
              onPress={() => {
                const t = Date.now();
                if (state.pausedAt === null) {
                  setState((s) => pause(s, t));
                } else {
                  pausedMs.current += t - state.pausedAt;
                  setState((s) => resume(s, t));
                }
              }}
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

        {tracksWeight ? <Moved kg={movedKg} unit={unit} /> : null}
      </View>

      {confirmExit && (
        <View
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "rgba(8,12,20,0.6)",
            justifyContent: "center",
            padding: Space.lg,
          }}
        >
          <View
            style={{
              backgroundColor: p.surface,
              borderRadius: Radius.lg,
              padding: Space.lg,
              gap: Space.md,
              maxWidth: 420,
              width: "100%",
              alignSelf: "center",
            }}
          >
            <T variant="title">End session?</T>
            <T variant="muted">
              You can log what you did so far, or leave without saving.
            </T>
            <Button
              title="Finish & log"
              onPress={() => {
                finish(realSec(state, Date.now()), {
                  volumeKg: movedKg,
                  amrapRounds,
                });
                router.replace("/complete");
              }}
            />
            <Button
              title="Discard"
              kind="danger"
              onPress={() => {
                useActive.getState().clear();
                router.back();
              }}
            />
            <Button
              title="Keep going"
              kind="ghost"
              onPress={() => setConfirmExit(false)}
            />
          </View>
        </View>
      )}
    </View>
  );
}

/** Bottom-corner running total of weight moved. Flashes the accent colour when it goes up. */
function Moved({ kg, unit }: { kg: number; unit: WeightUnit }) {
  const p = usePalette();
  const text = formatVolume(kg, unit);
  return (
    <View
      style={{ flexDirection: "row", alignItems: "baseline", gap: Space.sm }}
    >
      <T variant="label">Moved</T>
      {/* Re-keyed on each change so the flash replays. */}
      <FlashValue key={text} text={text} from={p.accent} to={p.text} />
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
    <Animated.Text style={{ fontFamily: Font.display, fontSize: 22, color }}>
      {text}
    </Animated.Text>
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
