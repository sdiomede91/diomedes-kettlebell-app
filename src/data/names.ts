/**
 * Workout names, from ancient Greek and Latin. Each day's workout takes one at
 * random (the same one every time for that day, until you reshuffle).
 *
 * Edit freely: add, remove or rename entries. `meaning` shows in small text
 * under the name.
 */
export type WorkoutName = { name: string; meaning: string };

export const WORKOUT_NAMES: WorkoutName[] = [
  // ── Greek ───────────────────────────────────────────────
  { name: 'Aretē', meaning: 'Excellence' },
  { name: 'Kairos', meaning: 'The right moment' },
  { name: 'Ataraxia', meaning: 'Calm, unshaken' },
  { name: 'Askēsis', meaning: 'Training, discipline' },
  { name: 'Ponos', meaning: 'Toil' },
  { name: 'Karteria', meaning: 'Endurance' },
  { name: 'Agōn', meaning: 'The contest' },
  { name: 'Thymos', meaning: 'Spirit, drive' },
  { name: 'Telos', meaning: 'Purpose' },
  { name: 'Mētis', meaning: 'Cunning' },
  { name: 'Dynamis', meaning: 'Power' },
  { name: 'Kratos', meaning: 'Strength' },
  { name: 'Bia', meaning: 'Force' },
  { name: 'Enkrateia', meaning: 'Self-command' },
  { name: 'Sōphrosynē', meaning: 'Self-restraint' },
  { name: 'Hēsychia', meaning: 'Stillness' },
  { name: 'Ergon', meaning: 'The work' },
  { name: 'Ethos', meaning: 'Character' },
  { name: 'Logos', meaning: 'Reason' },
  { name: 'Nostos', meaning: 'The return home' },
  { name: 'Xenia', meaning: 'Guest-friendship' },
  { name: 'Phalanx', meaning: 'Shield wall' },
  { name: 'Hoplite', meaning: 'Armoured foot soldier' },
  { name: 'Aegis', meaning: 'Athena’s shield' },
  { name: 'Tydides', meaning: 'Son of Tydeus — Diomedes' },
  { name: 'Argos', meaning: 'Diomedes’ kingdom' },
  { name: 'Stoa', meaning: 'The porch of the Stoics' },
  { name: 'Palaistra', meaning: 'The wrestling school' },
  { name: 'Gymnasion', meaning: 'Where athletes trained' },
  { name: 'Pankration', meaning: 'All of one’s strength' },
  { name: 'Hamilla', meaning: 'Striving' },
  { name: 'Kleos', meaning: 'Glory — earned, not sought' },
  { name: 'Mēden Agan', meaning: 'Nothing in excess' },
  { name: 'Gnōthi Seauton', meaning: 'Know yourself' },

  // ── Latin ───────────────────────────────────────────────
  { name: 'Virtus', meaning: 'Courage, worth' },
  { name: 'Gravitas', meaning: 'Seriousness' },
  { name: 'Constantia', meaning: 'Steadfastness' },
  { name: 'Fortitudo', meaning: 'Fortitude' },
  { name: 'Disciplina', meaning: 'Discipline' },
  { name: 'Patientia', meaning: 'Patience' },
  { name: 'Labor', meaning: 'Hard work' },
  { name: 'Ferrum', meaning: 'Iron' },
  { name: 'Pondus', meaning: 'Weight' },
  { name: 'Robur', meaning: 'Oak-strength' },
  { name: 'Vigil', meaning: 'Watchful' },
  { name: 'Silentium', meaning: 'Silence' },
  { name: 'Tacitus', meaning: 'Silent' },
  { name: 'Obduro', meaning: 'I endure' },
  { name: 'Perseverantia', meaning: 'Persistence' },
  { name: 'Legio', meaning: 'The legion' },
  { name: 'Testudo', meaning: 'The tortoise formation' },
  { name: 'Castra', meaning: 'The camp' },
  { name: 'Amor Fati', meaning: 'Love your fate' },
  { name: 'Memento Mori', meaning: 'Remember you will die' },
  { name: 'Festina Lente', meaning: 'Make haste slowly' },
  { name: 'Per Aspera', meaning: 'Through hardship' },
  { name: 'Sine Strepitu', meaning: 'Without noise' },
  { name: 'Fac Tacendo', meaning: 'Do it in silence' },
  { name: 'Esse Quam Videri', meaning: 'To be, not to seem' },
  { name: 'Nulla Dies', meaning: 'Not a day without a line' },
];

/** Names used only by hand-programmed workouts (data/programmed.ts), not picked at random. */
export const PROGRAMMED_NAMES: WorkoutName[] = [{ name: 'Tetraktys', meaning: 'The sacred four — four movements that make a whole' }];

export const NAME_MEANING: Record<string, string> = Object.fromEntries([...WORKOUT_NAMES, ...PROGRAMMED_NAMES].map((n) => [n.name, n.meaning]));
