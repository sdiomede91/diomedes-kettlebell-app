import { useAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

export type Cue = 'tick' | 'go' | 'switch' | 'rest' | 'done';

/** Round-robin over a pool, so a beep never cuts off the one before it. */
export function nextInPool(counter: { i: number }, size: number): number {
  const at = counter.i % size;
  counter.i = (counter.i + 1) % size;
  return at;
}

function playFromStart(pl: AudioPlayer) {
  try {
    // Wait for the rewind before playing; calling play() straight after seekTo() can be dropped.
    pl.seekTo(0)
      .then(() => pl.play())
      .catch(() => pl.play());
  } catch {}
}

/** Audio + haptic cues for the session player. */
export function useCues(opts: { sound: boolean; haptics: boolean }) {
  // Two players per sound take turns (3-2-1-go comes fast).
  const tickA = useAudioPlayer(require('@/assets/sounds/tick.wav'));
  const tickB = useAudioPlayer(require('@/assets/sounds/tick.wav'));
  const goA = useAudioPlayer(require('@/assets/sounds/go.wav'));
  const goB = useAudioPlayer(require('@/assets/sounds/go.wav'));
  const gong = useAudioPlayer(require('@/assets/sounds/gong.wav'));
  const tickTurn = useRef({ i: 0 });
  const goTurn = useRef({ i: 0 });

  useEffect(() => {
    // Play over silent mode and mix with the user's music.
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => {});
    // Warm up every player silently so the first real beep isn't late.
    const all = [tickA, tickB, goA, goB, gong];
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (const pl of all) {
      try {
        pl.volume = 0;
        pl.play();
        timers.push(
          setTimeout(() => {
            try {
              pl.pause();
              pl.seekTo(0).catch(() => {});
              pl.volume = 1;
            } catch {}
          }, 250),
        );
      } catch {}
    }
    return () => timers.forEach(clearTimeout);
  }, [tickA, tickB, goA, goB, gong]);

  const buzz = (kind: 'light' | 'heavy' | 'success') => {
    if (!opts.haptics || Platform.OS === 'web') return;
    const run =
      kind === 'success'
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        : Haptics.impactAsync(kind === 'heavy' ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light);
    run.catch(() => {});
  };

  return (cue: Cue) => {
    if (opts.sound) {
      if (cue === 'tick' || cue === 'switch') playFromStart([tickA, tickB][nextInPool(tickTurn.current, 2)]);
      else if (cue === 'go' || cue === 'rest') playFromStart([goA, goB][nextInPool(goTurn.current, 2)]);
      else if (cue === 'done') playFromStart(gong);
    }
    buzz(cue === 'done' ? 'success' : cue === 'go' || cue === 'switch' ? 'heavy' : 'light');
  };
}
