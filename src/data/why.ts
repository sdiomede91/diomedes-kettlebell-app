/**
 * The "Why Diomedes" story. Shown on first launch and always reachable from
 * Home (tap the logo) and Settings. Edit the words here; the layout is in
 * src/app/why.tsx.
 */
export type WhyPoint = { lead?: string; text: string };
export type WhySection = { numeral: string; title: string; body?: string[]; points?: WhyPoint[]; close?: string };

export const WHY_TAGLINE = 'The hero who just did the work.';

/** The last words on the page, set large before the button. */
export const WHY_CLOSING = [
  'Everyone wants to be the main character.',
  'Be the one who gets cut from the story — because you never messed up.',
  'The people counting on you were never let down.',
];

export const WHY_SECTIONS: WhySection[] = [
  {
    numeral: 'I',
    title: 'The King of Argos',
    body: [
      'Diomedes ruled Argos and sailed to Troy as one of the greatest Greek warriors — second only to Achilles. Homer gives him the battlefield more than almost anyone.',
    ],
  },
  {
    numeral: 'II',
    title: 'What he did',
    points: [
      { text: 'Guided by Athena, he is the only mortal in the Iliad to wound two Olympian gods: Aphrodite, then Ares — the god of war himself.' },
      { text: 'With Odysseus, he slipped into Troy at night and stole the Palladium, Athena’s sacred statue. Troy could not fall without it.' },
      { text: 'While Achilles sulked in his tent, Diomedes carried the war.' },
    ],
  },
  {
    numeral: 'III',
    title: 'Why you’ve never heard of him',
    points: [
      { text: 'No fatal flaw. No famous heel. No dramatic death.' },
      { text: 'He was calm, respectful, and did his job. He fought well, survived the war, and went home.' },
      { text: 'In his greatest raids he was the muscle — and Odysseus got the credit.' },
      { text: 'He was cut entirely from the 2004 film Troy.' },
    ],
    close: 'Discipline doesn’t make a good movie. It makes a good life.',
  },
  {
    numeral: 'IV',
    title: 'Discipline',
    points: [
      { text: 'When Agamemnon unfairly called him a coward in front of the army, Diomedes said nothing. He let the battle answer.' },
      { text: 'When Apollo warned him off, he stepped back. Brave, but never reckless.' },
      { text: 'He knew when to push and when to hold. Strength without control is just noise.' },
    ],
  },
  {
    numeral: 'V',
    title: 'The way',
    points: [
      { lead: 'Show up.', text: 'Every day has its work.' },
      { lead: 'Be honest about effort.', text: 'Leave reps in the tank when the plan says so.' },
      { lead: 'Consistency over intensity.', text: 'The streak is the trophy.' },
      { lead: 'Move in silence.', text: 'No spotlight needed. Let the work speak.' },
    ],
  },
];
