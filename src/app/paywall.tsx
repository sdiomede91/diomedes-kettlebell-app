import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, View } from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Meander } from '@/components/meander';
import { Button, Row, T } from '@/components/ui';
import { PRIVACY_URL, TERMS_URL } from '@/data/legal';
import { buy, loadOffering, restore, storeEnabled, useMembership } from '@/lib/membership';
import { Font, Radius, Space, usePalette } from '@/theme';

type PlanKey = 'yearly' | 'monthly';

// Shown until the store answers (and in preview builds). The store's own prices replace these.
const FALLBACK: Record<PlanKey, { price: string; per: string }> = {
  yearly: { price: '$39.99', per: 'year' },
  monthly: { price: '$4.99', per: 'month' },
};

const GIVES = [
  'A new workout every day, built around your bells',
  'Change reps and weight mid-session',
  'Weight moved, tracked as you go',
  'Your history stays on your phone, always',
];

/** Membership: one free week, then monthly or yearly. */
export default function Paywall() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { offering, canTrain } = useMembership();
  const [plan, setPlan] = useState<PlanKey>('yearly');
  const [busy, setBusy] = useState<null | 'buy' | 'restore'>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!offering) loadOffering();
  }, [offering]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const pkg: PurchasesPackage | null = (plan === 'yearly' ? offering?.annual : offering?.monthly) ?? null;
  const priceOf = (k: PlanKey) => {
    const pk = k === 'yearly' ? offering?.annual : offering?.monthly;
    return pk ? pk.product.priceString : FALLBACK[k].price;
  };
  const monthlyOfYearly = offering?.annual?.product.pricePerMonthString ?? '$3.33';
  // Saving against twelve months, from the store's real prices when it has them.
  const y = offering?.annual?.product.price;
  const m = offering?.monthly?.product.price;
  const save = y && m ? Math.round((1 - y / (12 * m)) * 100) : 33;

  const start = async () => {
    if (!pkg) {
      setNote(storeEnabled ? 'The store isn’t answering. Check your connection and try again.' : 'Purchases open in the App Store and Google Play builds.');
      return;
    }
    setBusy('buy');
    setNote(null);
    const r = await buy(pkg);
    setBusy(null);
    if (r === 'done') close();
    else if (r === 'failed') setNote('That didn’t go through. Nothing was charged.');
  };

  const doRestore = async () => {
    setBusy('restore');
    setNote(null);
    const ok = await restore();
    setBusy(null);
    if (ok) close();
    else setNote(storeEnabled ? 'No membership found for this account.' : 'Restore works in the App Store and Google Play builds.');
  };

  return (
    <View style={{ flex: 1, backgroundColor: p.bg, paddingLeft: insets.left, paddingRight: insets.right }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + Space.md, paddingBottom: insets.bottom + Space.xl, paddingHorizontal: Space.lg, gap: Space.lg, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <Row style={{ justifyContent: 'flex-end' }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Not now" onPress={close} hitSlop={12}>
            <T style={{ fontFamily: Font.medium, fontSize: 15, color: p.textMuted }}>{canTrain ? 'Close' : 'Not now'}</T>
          </Pressable>
        </Row>

        <View style={{ alignItems: 'center', gap: Space.sm }}>
          <Image source={require('@/assets/brand/logo.png')} style={{ width: 88, height: 88, borderRadius: 44 }} />
          <T style={{ fontFamily: Font.display, fontSize: 30, lineHeight: 40, letterSpacing: 1.5, textAlign: 'center' }}>Seven days.</T>
          <T style={{ fontFamily: Font.body, fontStyle: 'italic', fontSize: 16, color: p.textMuted, textAlign: 'center' }}>No noise. Then decide.</T>
        </View>

        <Meander height={10} opacity={0.4} />

        <View style={{ gap: 12 }}>
          {GIVES.map((g) => (
            <Row key={g} gap={Space.md} style={{ alignItems: 'flex-start' }}>
              <T style={{ fontFamily: Font.display, fontSize: 14, color: p.accent, marginTop: 1 }}>✦</T>
              <T style={{ flex: 1, fontSize: 16, lineHeight: 23 }}>{g}</T>
            </Row>
          ))}
        </View>

        {/* The two plans */}
        <View style={{ gap: Space.sm }}>
          <PlanCard
            selected={plan === 'yearly'}
            onPress={() => setPlan('yearly')}
            title="Yearly"
            price={`${priceOf('yearly')} / year`}
            note={`${monthlyOfYearly} a month · save ${save}%`}
          />
          <PlanCard selected={plan === 'monthly'} onPress={() => setPlan('monthly')} title="Monthly" price={`${priceOf('monthly')} / month`} />
        </View>

        <View style={{ gap: Space.sm }}>
          <Button title={busy === 'buy' ? 'One moment…' : 'Start 7 days free'} onPress={start} disabled={!!busy} />
          <T variant="small" style={{ textAlign: 'center', lineHeight: 18 }} color={p.textMuted}>
            Free for 7 days, then {priceOf(plan)} a {FALLBACK[plan].per}. Renews automatically until you cancel. Cancel anytime in your{' '}
            {'App Store or Google Play'} settings, at least 24 hours before the free week ends, and you won’t be charged.
          </T>
          {note ? (
            <T variant="small" style={{ textAlign: 'center' }} color={p.accent}>
              {note}
            </T>
          ) : null}
        </View>

        <Row style={{ justifyContent: 'center', flexWrap: 'wrap' }} gap={Space.lg}>
          <Pressable accessibilityRole="button" onPress={doRestore} disabled={!!busy} hitSlop={8}>
            {busy === 'restore' ? <ActivityIndicator color={p.textMuted} /> : <T style={{ fontFamily: Font.medium, fontSize: 14, color: p.textMuted }}>Restore purchases</T>}
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(TERMS_URL)} hitSlop={8}>
            <T style={{ fontFamily: Font.medium, fontSize: 14, color: p.textMuted }}>Terms</T>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(PRIVACY_URL)} hitSlop={8}>
            <T style={{ fontFamily: Font.medium, fontSize: 14, color: p.textMuted }}>Privacy</T>
          </Pressable>
        </Row>
      </ScrollView>
    </View>
  );
}

function PlanCard({ title, price, note, selected, onPress }: { title: string; price: string; note?: string; selected: boolean; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${title}, ${price}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: Space.md,
        padding: Space.md,
        borderRadius: Radius.lg,
        borderWidth: selected ? 1.5 : 1,
        borderColor: selected ? p.text : p.border,
        backgroundColor: pressed ? p.surfaceAlt : selected ? p.surface : 'transparent',
      })}>
      <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: selected ? p.text : p.border, alignItems: 'center', justifyContent: 'center' }}>
        {selected ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: p.text }} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <T style={{ fontFamily: Font.display, fontSize: 18, letterSpacing: 1 }}>{title}</T>
        {note ? (
          <T variant="small" color={p.accent}>
            {note}
          </T>
        ) : null}
      </View>
      <T style={{ fontFamily: Font.semibold, fontSize: 15 }}>{price}</T>
    </Pressable>
  );
}
