export type Focus = 'upper' | 'lower' | 'full';
export type Pattern =
  | 'hinge'
  | 'squat'
  | 'lunge'
  | 'press'
  | 'pull'
  | 'carry'
  | 'core'
  | 'ballistic'
  | 'mobility'
  /** Movements the user adds themselves. */
  | 'custom';
export type Level = 'base' | 'intermediate' | 'advanced';

export type Exercise = {
  id: string;
  name: string;
  focus: Focus[];
  pattern: Pattern;
  level: Level;
  /** Performed one side at a time — the timer splits work across sides. */
  unilateral: boolean;
  /** Done without a bell by default — load shows as a % of bodyweight. */
  bodyweight?: boolean;
  /** Share of bodyweight a rep moves (push-up ≈ 64). Used for weight moved; see bwPercentFor(). */
  bwPercent?: number;
  /** Ends with the bell overhead while standing: needs a high ceiling (see engine/ceiling.ts). */
  overhead?: boolean;
  /** false = never chosen by the automatic generator (e.g. dumbbell work); still in the catalog and Swap. */
  generate?: boolean;
  summary: string;
  cues: string[];
  mistakes: string[];
};

export const EXERCISES: Exercise[] = [
  // ── Ballistics ────────────────────────────────────────────
  {
    id: 'two-hand-swing',
    name: 'Two-Hand Swing',
    focus: ['full', 'lower'],
    pattern: 'ballistic',
    level: 'base',
    unilateral: false,
    summary: 'The foundation. A powerful hip hinge that drives the bell to chest height.',
    cues: ['Hike the bell back high between the thighs', 'Snap the hips — glutes and quads lock out', 'Bell floats; arms are ropes', 'Exhale sharply at the top'],
    mistakes: ['Squatting the swing', 'Lifting with the arms', 'Leaning back at the top'],
  },
  {
    id: 'one-hand-swing',
    name: 'One-Hand Swing',
    focus: ['full', 'lower'],
    pattern: 'ballistic',
    level: 'intermediate',
    unilateral: true,
    summary: 'A single-arm swing that adds anti-rotation demand to the hinge.',
    cues: ['Square shoulders — resist the twist', 'Pack the working shoulder', 'Free hand mirrors the bell'],
    mistakes: ['Rotating the torso', 'Shrugging the working shoulder'],
  },
  {
    id: 'hand-to-hand-swing',
    name: 'Hand-to-Hand Swing',
    focus: ['full'],
    pattern: 'ballistic',
    level: 'intermediate',
    unilateral: false,
    summary: 'Switch hands at the float of each swing. Coordination under power.',
    cues: ['Switch at the weightless point', 'Eyes on the bell during the switch at first', 'Keep the hinge identical every rep'],
    mistakes: ['Switching on the way down', 'Grabbing with a bent wrist'],
  },
  {
    id: 'clean',
    name: 'Clean',
    focus: ['full', 'upper'],
    pattern: 'ballistic',
    level: 'intermediate',
    unilateral: true,
    summary: 'Bring the bell from a swing path into the rack, quietly.',
    cues: ['Zip the bell close to the body', 'Hand slides around the handle — no flip', 'Land in rack with elbow tucked'],
    mistakes: ['Bell banging the forearm', 'Casting the bell wide'],
  },
  {
    id: 'snatch',
    name: 'Snatch',
    focus: ['full', 'upper'],
    pattern: 'ballistic',
    level: 'advanced',
    unilateral: true,
    overhead: true,
    summary: 'Swing to overhead lockout in one motion. The tsar of kettlebell lifts.',
    cues: ['Hips drive; the arm guides', 'Punch through at the top', 'Lockout: biceps by the ear'],
    mistakes: ['Pressing out the finish', 'Letting the bell flop over'],
  },
  {
    id: 'high-pull',
    name: 'High Pull',
    focus: ['upper', 'full'],
    pattern: 'pull',
    level: 'intermediate',
    unilateral: true,
    summary: 'A swing that ends in a sharp row to chest height. Teaches the snatch path.',
    cues: ['Hip snap first, then pull', 'Elbow high and back', 'Throw the bell back into the hike'],
    mistakes: ['Pulling before the hips finish', 'Shrugging'],
  },
  {
    id: 'push-press',
    name: 'Push Press',
    focus: ['upper', 'full'],
    pattern: 'press',
    level: 'intermediate',
    unilateral: true,
    overhead: true,
    summary: 'A short dip and drive to send the bell overhead. Legs help the press.',
    cues: ['Dip straight down — short and quick', 'Drive through the heels', 'Finish with a locked arm'],
    mistakes: ['Dipping forward onto the toes', 'Soft lockout'],
  },
  {
    id: 'thruster',
    name: 'Thruster',
    focus: ['full'],
    pattern: 'squat',
    level: 'intermediate',
    unilateral: false,
    overhead: true,
    summary: 'Front squat into an overhead press in one continuous drive.',
    cues: ['Stand fast — let momentum carry the press', 'Lock out overhead', 'Return to rack before the next squat'],
    mistakes: ['Pausing between squat and press', 'Pressing forward of the head'],
  },
  // ── Squat / Lunge ─────────────────────────────────────────
  {
    id: 'goblet-squat',
    name: 'Goblet Squat',
    focus: ['lower'],
    pattern: 'squat',
    level: 'base',
    unilateral: false,
    summary: 'Hold the bell by the horns at the chest and sit between the heels.',
    cues: ['Elbows inside the knees at the bottom', 'Chest proud', 'Drive up through the whole foot'],
    mistakes: ['Heels lifting', 'Knees collapsing inward'],
  },
  {
    id: 'dumbbell-front-squat',
    name: 'Dumbbell Front Squat',
    focus: ['lower', 'full'],
    pattern: 'squat',
    level: 'base',
    unilateral: false,
    generate: false,
    summary: 'A dumbbell on each shoulder, elbows high, squat to full depth.',
    cues: ['Elbows up, chest tall', 'Knees track the toes', 'Drive the floor away'],
    mistakes: ['Elbows dropping', 'Heels lifting', 'Cutting depth'],
  },
  {
    id: 'front-squat',
    name: 'Racked Front Squat',
    focus: ['lower', 'full'],
    pattern: 'squat',
    level: 'intermediate',
    unilateral: true,
    summary: 'Single bell in the rack. Squat tall against the offset load.',
    cues: ['Rack tight to the body', 'Brace against side-bend', 'Full depth, controlled'],
    mistakes: ['Leaning toward the bell', 'Losing the rack'],
  },
  {
    id: 'reverse-lunge',
    name: 'Reverse Lunge',
    focus: ['lower'],
    pattern: 'lunge',
    level: 'base',
    unilateral: true,
    summary: 'Step back and drop the knee softly. Goblet or rack hold.',
    cues: ['Long step back', 'Front shin near vertical', 'Push the floor away to stand'],
    mistakes: ['Knee slamming the floor', 'Short, choppy steps'],
  },
  {
    id: 'lateral-lunge',
    name: 'Lateral Lunge',
    focus: ['lower'],
    pattern: 'lunge',
    level: 'base',
    unilateral: true,
    summary: 'Step wide and sit into one hip. Opens the groin, loads the glute.',
    cues: ['Sit back, not down', 'Trailing leg straight', 'Feet flat'],
    mistakes: ['Knee caving past the toes', 'Rounding the back'],
  },
  {
    id: 'cossack-squat',
    name: 'Cossack Squat',
    focus: ['lower'],
    pattern: 'squat',
    level: 'advanced',
    unilateral: true,
    summary: 'A deep side-to-side squat. Strength through range.',
    cues: ['Straight-leg toes point up', 'Bell counterbalances forward', 'Go only as deep as you own'],
    mistakes: ['Heel lifting on the bent leg', 'Bouncing'],
  },
  {
    id: 'split-squat',
    name: 'Split Squat',
    focus: ['lower'],
    pattern: 'lunge',
    level: 'base',
    unilateral: true,
    summary: 'Staggered stance, straight down and up. Stable, simple, brutal.',
    cues: ['Torso tall', 'Back knee kisses the floor', 'Weight through the front heel'],
    mistakes: ['Feet on a tightrope — keep hip width', 'Pushing off the back foot'],
  },
  {
    id: 'step-up',
    name: 'Step-Up',
    focus: ['lower'],
    pattern: 'lunge',
    level: 'base',
    unilateral: true,
    summary: 'Drive up onto a box or bench with the bell in goblet or suitcase hold.',
    cues: ['Whole foot on the box', 'Stand with the top leg', 'Lower under control'],
    mistakes: ['Pushing off the bottom foot', 'Knee drifting in'],
  },
  // ── Hinge ─────────────────────────────────────────────────
  {
    id: 'deadlift',
    name: 'Kettlebell Deadlift',
    focus: ['lower'],
    pattern: 'hinge',
    level: 'base',
    unilateral: false,
    summary: 'Bell between the feet. Hips back, flat back, stand tall.',
    cues: ['Shins vertical', 'Pull the slack out before you lift', 'Finish with glutes, not lower back'],
    mistakes: ['Squatting the bell up', 'Rounding at the floor'],
  },
  {
    id: 'single-leg-deadlift',
    name: 'Single-Leg Deadlift',
    focus: ['lower'],
    pattern: 'hinge',
    level: 'intermediate',
    unilateral: true,
    summary: 'Hinge on one leg. Balance, hamstrings, and a quiet mind.',
    cues: ['Hips stay square', 'Reach the free heel back', 'Soft knee on the standing leg'],
    mistakes: ['Opening the hip', 'Rushing the descent'],
  },
  {
    id: 'suitcase-deadlift',
    name: 'Suitcase Deadlift',
    focus: ['lower', 'full'],
    pattern: 'hinge',
    level: 'base',
    unilateral: true,
    summary: 'Bell at your side. A deadlift that fights the lean.',
    cues: ['Stay vertical', 'Shoulders level', 'Brace the obliques'],
    mistakes: ['Leaning toward the bell', 'Shrugging'],
  },
  {
    id: 'good-morning',
    name: 'Goblet Good Morning',
    focus: ['lower'],
    pattern: 'hinge',
    level: 'base',
    unilateral: false,
    summary: 'Bell at the chest, hinge forward with a long spine. Hamstring patience.',
    cues: ['Hips back like closing a door', 'Spine long', 'Stop when the hips stop'],
    mistakes: ['Bending the knees into a squat', 'Rounding the back'],
  },
  // ── Press ─────────────────────────────────────────────────
  {
    id: 'military-press',
    name: 'Strict Press',
    focus: ['upper'],
    pattern: 'press',
    level: 'base',
    unilateral: true,
    overhead: true,
    summary: 'From rack to overhead with no leg drive. Strength made visible only to you.',
    cues: ['Squeeze glutes and grip', 'Forearm vertical throughout', 'Pull it back down to the rack'],
    mistakes: ['Leaning back', 'Elbow flaring early'],
  },
  {
    id: 'half-kneeling-press',
    name: 'Half-Kneeling Press',
    focus: ['upper'],
    pattern: 'press',
    level: 'base',
    unilateral: true,
    generate: false,
    summary: 'One knee down, press from the rack. A strict press that fits under a low ceiling. Alternate the down knee as you switch sides.',
    cues: ['Knee down on the same side as the bell', 'Squeeze the glute of the down leg', 'Ribs down, forearm vertical'],
    mistakes: ['Leaning back', 'Hips drifting to the side'],
  },
  {
    id: 'tall-kneeling-press',
    name: 'Tall-Kneeling Press',
    focus: ['upper'],
    pattern: 'press',
    level: 'base',
    unilateral: true,
    generate: false,
    summary: 'Both knees down, hips tall, press overhead. No legs to help and nowhere to hide.',
    cues: ['Knees hip width, toes tucked', 'Glutes tight, hips fully open', 'Press up, not forward'],
    mistakes: ['Sitting back on the heels', 'Arching the low back'],
  },
  {
    id: 'floor-press',
    name: 'Floor Press',
    focus: ['upper'],
    pattern: 'press',
    level: 'base',
    unilateral: true,
    summary: 'Lie on the floor and press. The floor protects the shoulder.',
    cues: ['Elbow at 45°', 'Triceps touch, pause, press', 'Wrist stacked over the elbow'],
    mistakes: ['Bouncing the elbow', 'Bent wrist'],
  },
  {
    id: 'bottoms-up-press',
    name: 'Bottoms-Up Press',
    focus: ['upper'],
    pattern: 'press',
    level: 'advanced',
    unilateral: true,
    overhead: true,
    summary: 'Bell upside-down. Grip and control decide every rep.',
    cues: ['Crush the handle', 'Move slowly', 'Stack the bell over the wrist'],
    mistakes: ['Loose grip', 'Rushing'],
  },
  {
    id: 'push-up',
    name: 'Kettlebell Push-Up',
    focus: ['upper'],
    pattern: 'press',
    level: 'base',
    unilateral: false,
    bodyweight: true,
    bwPercent: 64,
    summary: 'Hands on the handles for a deeper push-up and a stronger grip.',
    cues: ['Body is one plank', 'Chest between the hands', 'Elbows back, not out'],
    mistakes: ['Hips sagging', 'Half reps'],
  },
  {
    id: 'bw-push-up',
    name: 'Push-Up',
    focus: ['upper'],
    pattern: 'press',
    level: 'base',
    unilateral: false,
    bodyweight: true,
    bwPercent: 64,
    generate: false,
    summary: 'Hands on the floor, body in one line. The oldest press there is.',
    cues: ['Body is one plank', 'Chest to a fist from the floor', 'Elbows at about 45°'],
    mistakes: ['Hips sagging', 'Half reps', 'Head reaching for the floor'],
  },
  // ── Pull ──────────────────────────────────────────────────
  {
    id: 'dumbbell-row',
    name: 'Dumbbell Bent-Over Row',
    focus: ['upper'],
    pattern: 'pull',
    level: 'base',
    unilateral: false,
    generate: false,
    summary: 'A dumbbell in each hand, hinge to about 45°, row both to the hips.',
    cues: ['Flat back, soft knees', 'Row to the hip pockets', 'Pause and squeeze at the top'],
    mistakes: ['Standing up as you row', 'Shrugging', 'Jerking the weight'],
  },
  {
    id: 'bent-row',
    name: 'Bent-Over Row',
    focus: ['upper'],
    pattern: 'pull',
    level: 'base',
    unilateral: true,
    summary: 'Hinge, brace, and row the bell to the hip.',
    cues: ['Row to the hip pocket', 'Shoulder blade back and down', 'Torso still'],
    mistakes: ['Twisting to lift', 'Rowing to the chest'],
  },
  {
    id: 'gorilla-row',
    name: 'Gorilla Row',
    focus: ['upper', 'full'],
    pattern: 'pull',
    level: 'intermediate',
    unilateral: true,
    summary: 'Wide stance, bells on the floor, alternate rows from a deep hinge.',
    cues: ['Push the floor with the non-working hand', 'Hips stay level', 'Pause at the top'],
    mistakes: ['Rocking the torso', 'Short range'],
  },
  {
    id: 'renegade-row',
    name: 'Renegade Row',
    focus: ['upper', 'full'],
    pattern: 'pull',
    level: 'advanced',
    unilateral: true,
    summary: 'Plank on the bells and row one side at a time.',
    cues: ['Wide feet for stability', 'Hips square to the floor', 'Slow and silent'],
    mistakes: ['Hips rotating', 'Bell rolling'],
  },
  {
    id: 'upright-row',
    name: 'Upright Row',
    focus: ['upper'],
    pattern: 'pull',
    level: 'base',
    unilateral: false,
    summary: 'Two hands on the handle, lead with the elbows to chest height.',
    cues: ['Elbows above the wrists', 'Stop at chest height', 'Control the descent'],
    mistakes: ['Pulling too high', 'Using momentum'],
  },
  // ── Core / Get-up ─────────────────────────────────────────
  {
    id: 'turkish-get-up',
    name: 'Turkish Get-Up',
    focus: ['full', 'upper'],
    pattern: 'core',
    level: 'intermediate',
    unilateral: true,
    overhead: true,
    summary: 'From lying to standing with the bell overhead. Slow mastery.',
    cues: ['Eyes on the bell', 'Arm locked the whole way', 'Every step deliberate'],
    mistakes: ['Rushing', 'Bent working arm'],
  },
  {
    id: 'half-get-up',
    name: 'Half Get-Up',
    focus: ['full', 'upper'],
    pattern: 'core',
    level: 'intermediate',
    unilateral: true,
    generate: false,
    summary: 'The first half of the get-up: floor to elbow to a tall seat, then back down. The bell stays under a low ceiling.',
    cues: ['Eyes on the bell', 'Roll to the elbow, then to the hand', 'Sit tall before you reverse it'],
    mistakes: ['Sitting straight up like a crunch', 'Bent working arm'],
  },
  {
    id: 'halo',
    name: 'Halo',
    focus: ['upper'],
    pattern: 'mobility',
    level: 'base',
    unilateral: false,
    summary: 'Circle the bell around the head. Shoulders open, core tight.',
    cues: ['Bell close to the head', 'Ribs down', 'Alternate directions'],
    mistakes: ['Arching the low back', 'Big wide circles'],
  },
  {
    id: 'windmill',
    name: 'Windmill',
    focus: ['full', 'upper'],
    pattern: 'core',
    level: 'advanced',
    unilateral: true,
    overhead: true,
    summary: 'Bell locked overhead, hinge sideways toward the floor.',
    cues: ['Push the hip out to the bell side', 'Eyes on the bell', 'Front leg straight'],
    mistakes: ['Bending at the waist instead of the hip', 'Losing the lockout'],
  },
  {
    id: 'kneeling-windmill',
    name: 'Half-Kneeling Windmill',
    focus: ['full', 'upper'],
    pattern: 'core',
    level: 'advanced',
    unilateral: true,
    generate: false,
    summary: 'A windmill from one knee, bell locked out above you. Same hips and shoulder, less height.',
    cues: ['Eyes on the bell', 'Hinge at the hip and reach the free hand to the floor', 'Arm stays vertical'],
    mistakes: ['Bending at the waist instead of the hip', 'Losing the lockout'],
  },
  {
    id: 'russian-twist',
    name: 'Russian Twist',
    focus: ['upper', 'full'],
    pattern: 'core',
    level: 'base',
    unilateral: false,
    summary: 'Seated, lean back, rotate the bell side to side.',
    cues: ['Rotate the ribs, not just the arms', 'Long spine', 'Feet down if needed'],
    mistakes: ['Rounding forward', 'Rushing reps'],
  },
  {
    id: 'dead-bug',
    name: 'Kettlebell Dead Bug',
    focus: ['upper', 'lower', 'full'],
    pattern: 'core',
    level: 'base',
    unilateral: false,
    summary: 'Press the bell to the ceiling, extend opposite limbs, keep the back flat.',
    cues: ['Low back glued to the floor', 'Exhale as legs extend', 'Move slowly'],
    mistakes: ['Back arching', 'Holding the breath'],
  },
  {
    id: 'leg-lift',
    name: 'Leg Lift',
    focus: ['upper', 'lower', 'full'],
    pattern: 'core',
    level: 'base',
    unilateral: false,
    bodyweight: true,
    // Both legs are roughly a third of you; a lift moves about that.
    bwPercent: 30,
    generate: false,
    summary: 'Flat on your back, legs straight. Raise them to vertical, lower them slowly.',
    cues: ['Low back pressed into the floor', 'Hands under the hips if you need them', 'Two seconds down'],
    mistakes: ['Back arching off the floor', 'Swinging the legs up', 'Dropping them on the way down'],
  },
  {
    id: 'butterfly-kick',
    name: 'Butterfly Kick',
    focus: ['upper', 'lower', 'full'],
    pattern: 'core',
    level: 'base',
    unilateral: false,
    bodyweight: true,
    // Small, fast kicks: counted as reps, not as weight moved.
    bwPercent: 0,
    generate: false,
    summary: 'On your back, legs straight and just off the floor. Kick them up and down in small, quick beats.',
    cues: ['Heels a few inches off the floor', 'Short kicks from the hips', 'Count each leg as one'],
    mistakes: ['Low back lifting', 'Bending the knees', 'Holding the breath'],
  },
  {
    id: 'around-the-world',
    name: 'Around the World',
    focus: ['upper', 'full'],
    pattern: 'core',
    level: 'base',
    unilateral: false,
    summary: 'Pass the bell around the waist hand to hand.',
    cues: ['Hips stay still', 'Smooth handoffs', 'Change direction each set'],
    mistakes: ['Swaying the hips', 'Dropping the bell'],
  },
  // ── Carry ─────────────────────────────────────────────────
  {
    id: 'farmer-carry',
    name: 'Farmer Carry',
    focus: ['full', 'lower'],
    pattern: 'carry',
    level: 'base',
    unilateral: false,
    summary: 'Two bells, walk tall. Grip, posture, endurance.',
    cues: ['Tall spine', 'Short quick steps', 'Breathe behind the brace'],
    mistakes: ['Shrugging', 'Leaning'],
  },
  {
    id: 'rack-carry',
    name: 'Rack Carry',
    focus: ['full', 'upper'],
    pattern: 'carry',
    level: 'base',
    unilateral: true,
    summary: 'Bell in the rack, walk. The core works to keep you straight.',
    cues: ['Elbow tight to the ribs', 'Stay upright', 'Switch sides halfway'],
    mistakes: ['Leaning away', 'Losing the rack'],
  },
  {
    id: 'overhead-carry',
    name: 'Overhead Carry',
    focus: ['upper', 'full'],
    pattern: 'carry',
    level: 'intermediate',
    unilateral: true,
    overhead: true,
    summary: 'Bell locked out overhead, walk with a steady arm.',
    cues: ['Biceps by the ear', 'Ribs down', 'Slow steps'],
    mistakes: ['Arm drifting forward', 'Arched low back'],
  },
  // ── Mobility / Warm-up ────────────────────────────────────
  {
    id: 'prying-goblet-squat',
    name: 'Prying Goblet Squat',
    focus: ['lower', 'full'],
    pattern: 'mobility',
    level: 'base',
    unilateral: false,
    summary: 'Sit in the bottom of the goblet squat and gently pry the hips open.',
    cues: ['Elbows push the knees out', 'Shift side to side', 'Breathe slowly'],
    mistakes: ['Heels lifting', 'Forcing the range'],
  },
  {
    id: 'hip-hinge-drill',
    name: 'Hip Hinge Drill',
    focus: ['lower', 'full'],
    pattern: 'mobility',
    level: 'base',
    unilateral: false,
    summary: 'Light bell, slow hinges to groove the pattern before swinging.',
    cues: ['Hips back to the wall', 'Shins vertical', 'Feel the hamstrings'],
    mistakes: ['Bending the knees too much', 'Rounding'],
  },
  {
    id: 'arm-bar',
    name: 'Kettlebell Arm Bar',
    focus: ['upper'],
    pattern: 'mobility',
    level: 'intermediate',
    unilateral: true,
    summary: 'Lie with the bell locked overhead and roll to the side. Shoulder stability.',
    cues: ['Eyes on the bell', 'Shoulder packed', 'Breathe and hold'],
    mistakes: ['Bent elbow', 'Rolling too far too soon'],
  },
];

export const EXERCISE_BY_ID: Record<string, Exercise> = Object.fromEntries(
  EXERCISES.map((e) => [e.id, e]),
);

export const PATTERN_LABEL: Record<Pattern, string> = {
  hinge: 'Hinge',
  squat: 'Squat',
  lunge: 'Lunge',
  press: 'Press',
  pull: 'Pull',
  carry: 'Carry',
  core: 'Core',
  ballistic: 'Ballistic',
  mobility: 'Mobility',
  custom: 'Your movements',
};

// ── Custom movements ─────────────────────────────────────────
// The store keeps the user's own movements; it registers them here so every
// screen can resolve an id with getExercise() without reading the store.
let CUSTOM: Record<string, Exercise> = {};

export function registerCustomExercises(list: Exercise[]) {
  CUSTOM = Object.fromEntries(list.map((e) => [e.id, e]));
}

/** Catalog movement or one of the user's own. */
export function getExercise(id: string): Exercise | undefined {
  return EXERCISE_BY_ID[id] ?? CUSTOM[id];
}

/** How much of your bodyweight one rep moves, in %. Your own movements get a best guess from the name. */
export function bwPercentFor(ex: Exercise): number {
  if (ex.bwPercent !== undefined) return ex.bwPercent;
  const n = ex.name.toLowerCase();
  if (/pull|chin|muscle/.test(n)) return 100;
  if (/dip/.test(n)) return 95;
  if (/squat|lunge|step|pistol/.test(n)) return 70;
  if (/inverted|ring row|bodyweight row|australian/.test(n)) return 50;
  if (/push|press/.test(n)) return 64;
  return 65;
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** A user-defined movement: no cues, no video, works anywhere in a workout. */
export function makeCustomExercise(name: string, bodyweight: boolean, unilateral = false): Exercise {
  const clean = name.trim().replace(/\s+/g, ' ');
  return {
    id: `custom-${slugify(clean) || 'movement'}`,
    name: clean,
    focus: ['upper', 'lower', 'full'],
    pattern: 'custom',
    level: 'base',
    unilateral,
    bodyweight: bodyweight || undefined,
    summary: 'Your own movement.',
    cues: [],
    mistakes: [],
  };
}

export const LEVEL_RANK: Record<Level, number> = { base: 0, intermediate: 1, advanced: 2 };
