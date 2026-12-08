/** What an RPE target feels like (RPE 10 = nothing left). */
export function rpeHint(rpe: string): string {
  const top = Number(rpe.match(/(\d+)\s*$/)?.[1] ?? 0);
  if (top <= 4) return 'easy, smooth breathing';
  if (top <= 7) return 'steady, you could still talk';
  if (top <= 8) return '2–3 reps left in the tank';
  return 'hard — 1–2 reps left, clean form';
}
