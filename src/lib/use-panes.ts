import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Space } from '@/theme';

/**
 * Two panes when the window is wider than tall with room for both (an iPhone Duo
 * held open sideways). The gap sits on the middle of the window, where the fold is,
 * even when the system bar takes space from one side only.
 */
export function usePanes(pad: number = Space.md) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width > height && width - insets.left - insets.right >= 560;
  const gap = Space.xl;
  return { wide, gap, leftWidth: width / 2 - insets.left - pad - gap / 2 };
}
