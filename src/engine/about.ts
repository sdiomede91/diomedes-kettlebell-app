import type { Workout } from './types';

/** Plain guidance for the preview's About box, built from the blocks in the workout. */
export function aboutFor(w: Workout): string[] {
  const out: string[] = [];
  if (w.dayType === 'mobility') {
    out.push('Warm up on your own first — a few minutes of easy walking or light movement.');
  } else {
    out.push('Warm up on your own before you start: five minutes of halos, hip hinges and light swings.');
  }
  const rpe = (b: { rpe?: string }) => (b.rpe ? ` Effort: RPE ${b.rpe}.` : '');
  for (const b of w.blocks) {
    if (b.format === 'SETS')
      out.push(
        `${b.title} — ${b.rounds} rounds. One set of each movement, then rest ${b.rest ?? '1–2 min between rounds'}. Pick a weight that leaves 2–3 good reps in the tank.${rpe(b)}`,
      );
    else if (b.format === 'EMOM')
      out.push(`${b.title} — every minute on the minute, a new movement each minute. Finish the reps, rest whatever is left of the minute.${rpe(b)}`);
    else if (b.format === 'INTERVAL' && w.dayType === 'mobility')
      out.push(`${b.title} — ${b.workSec}s on, ${b.restSec}s off. Slow and deliberate. Breathe through the range.`);
    else if (b.format === 'INTERVAL')
      out.push(`${b.title} — ${b.workSec}s on, ${b.restSec}s off. Keep a steady pace; don't race. Single-arm work switches sides at the halfway beep.`);
    else if (b.format === 'AMRAP') out.push(`${b.title} — as many rounds as you can. Rest as needed; keep every rep clean.${rpe(b)}`);
  }
  if (w.blocks.length > 1) out.push('Between sections the clock waits for you. Get the next bells ready, then tap Start.');
  if (w.dayType !== 'mobility') {
    if (w.blocks.some((b) => b.rpe)) out.push('RPE is how hard it feels, 1–10. RPE 10 means nothing left; RPE 7 means about three more reps were there.');
    out.push('If you can’t finish the reps in one set, break them up and finish them. If the last reps feel easy, go heavier next time.');
  }
  return out;
}
