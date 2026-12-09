jest.mock('expo-audio', () => ({ useAudioPlayer: jest.fn(), setAudioModeAsync: jest.fn() }));
jest.mock('expo-haptics', () => ({}));

// eslint-disable-next-line import/first
import { nextInPool } from '../cues';

describe('nextInPool', () => {
  it('takes turns between players so back-to-back beeps never share one', () => {
    const c = { i: 0 };
    expect([0, 1, 2, 3, 4].map(() => nextInPool(c, 2))).toEqual([0, 1, 0, 1, 0]);
  });
});
