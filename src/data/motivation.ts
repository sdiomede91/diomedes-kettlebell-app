/**
 * Short lines shown during rests, get-ready and the pause screen.
 * Stoic, scripture and the app's own voice. Keep them short enough to read
 * in one breath between sets.
 */
export type Motivation = { text: string; source?: string };

export const MOTIVATION: Motivation[] = [
  // Stoic
  { text: 'Waste no more time arguing what a good man should be. Be one.', source: 'Marcus Aurelius' },
  { text: 'The impediment to action advances action.', source: 'Marcus Aurelius' },
  { text: 'You have power over your mind, not outside events.', source: 'Marcus Aurelius' },
  { text: 'If it is not right, do not do it. If it is not true, do not say it.', source: 'Marcus Aurelius' },
  { text: 'Confine yourself to the present.', source: 'Marcus Aurelius' },
  { text: 'Very little is needed to make a happy life.', source: 'Marcus Aurelius' },
  { text: 'We suffer more often in imagination than in reality.', source: 'Seneca' },
  { text: 'Difficulties strengthen the mind, as labor does the body.', source: 'Seneca' },
  { text: 'No man was ever wise by chance.', source: 'Seneca' },
  { text: 'While we wait for life, life passes.', source: 'Seneca' },
  { text: 'Begin at once to live.', source: 'Seneca' },
  { text: 'No man is free who is not master of himself.', source: 'Epictetus' },
  { text: 'First say to yourself what you would be; then do what you have to do.', source: 'Epictetus' },
  { text: 'No great thing is created suddenly.', source: 'Epictetus' },
  { text: 'Don’t explain your philosophy. Embody it.', source: 'Epictetus' },
  { text: 'How long will you wait before you demand the best of yourself?', source: 'Epictetus' },

  // Scripture
  { text: 'I can do all things through Christ who strengthens me.', source: 'Philippians 4:13' },
  { text: 'They shall run, and not be weary; they shall walk, and not faint.', source: 'Isaiah 40:31' },
  { text: 'Be strong and courageous. Do not be afraid.', source: 'Joshua 1:9' },
  { text: 'I discipline my body and keep it under control.', source: '1 Corinthians 9:27' },
  { text: 'Let us not grow weary of doing good.', source: 'Galatians 6:9' },
  { text: 'Iron sharpens iron.', source: 'Proverbs 27:17' },
  { text: 'In all toil there is profit.', source: 'Proverbs 14:23' },
  { text: 'Whatever you do, work heartily.', source: 'Colossians 3:23' },
  { text: 'Run with endurance the race that is set before us.', source: 'Hebrews 12:1' },
  { text: 'He gives power to the faint.', source: 'Isaiah 40:29' },
  { text: 'Suffering produces endurance, and endurance produces character.', source: 'Romans 5:3–4' },
  { text: 'The Lord is my strength and my shield.', source: 'Psalm 28:7' },
  { text: 'Be watchful, stand firm, act like men, be strong.', source: '1 Corinthians 16:13' },
  { text: 'Do your work quietly.', source: '1 Thessalonians 4:11' },
  { text: 'When you pray, go into your room and shut the door.', source: 'Matthew 6:6' },
  { text: 'My grace is sufficient for you.', source: '2 Corinthians 12:9' },

  // Diomedes
  { text: 'One more rep. Tell no one.' },
  { text: 'Breathe. Reset. Go again.' },
  { text: 'The bell does not care who is watching.' },
  { text: 'Quiet effort. Loud results.' },
  { text: 'Nobody is coming. Pick it up.' },
  { text: 'You came here to do this. So do it.' },
  { text: 'Rest is part of the plan. Quitting is not.' },
  { text: 'Slow is smooth. Smooth is strong.' },
  { text: 'This is the part no one sees.' },
  { text: 'Control the breath, control the set.' },
  { text: 'Earn the next one.' },
  { text: 'Finish what you started.' },
  { text: 'Strength is built in rooms with no audience.' },
  { text: 'Your future self is watching this rep.' },
  { text: 'Hard now. Easy later.' },
  { text: 'Ares bled. You can do one more round.' },
];

/** A stable pick for a seed and position, so the line doesn't change on re-render. */
export function motivationFor(seed: number, n: number): Motivation {
  const i = Math.abs((seed * 31 + n * 7919) | 0) % MOTIVATION.length;
  return MOTIVATION[i];
}
