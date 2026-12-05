import { Stack } from 'expo-router';

import { usePalette } from '@/theme';

/** No tab bar: Home is a hub of tiles that lead to everything else. */
export default function HubLayout() {
  const p = usePalette();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: p.bg } }} />;
}
