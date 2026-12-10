import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useState } from 'react';
import { Linking, Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesOffering, type PurchasesPackage } from 'react-native-purchases';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { canTrain, ENTITLEMENT, fromEntitlement, type Membership } from './membership-rules';

/**
 * The bridge to the App Store and Google Play, through RevenueCat.
 *
 * Real purchases only happen in a store build with keys in app.json → extra.revenuecat.
 * Expo Go, web and keyless builds run in "preview": nothing is locked, so testing keeps working.
 */

type Keys = { ios?: string; android?: string };
const keys = (Constants.expoConfig?.extra?.revenuecat ?? {}) as Keys;
const apiKey = Platform.OS === 'ios' ? keys.ios : Platform.OS === 'android' ? keys.android : undefined;
const inExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** True when this build can take real payments. */
export const storeEnabled = !!apiKey && !inExpoGo && Platform.OS !== 'web';

/** Web-only override so the locked and trial screens can be checked in a browser. */
function webPreview(): Membership | null {
  if (Platform.OS !== 'web') return null;
  try {
    const v = globalThis.localStorage?.getItem('diomedes-membership-preview');
    if (v === 'none') return { status: 'none' };
    if (v === 'trial') return { status: 'trial', plan: 'yearly', expiresAt: new Date(Date.now() + 5 * 86400000).toISOString(), willRenew: true };
  } catch {}
  return null;
}

type MembershipState = {
  membership: Membership;
  offering: PurchasesOffering | null;
  set: (m: Membership) => void;
  setOffering: (o: PurchasesOffering | null) => void;
};

/** Remembers the last answer so the app opens unlocked offline and without a flicker. */
export const useMembershipStore = create<MembershipState>()(
  persist(
    (set) => ({
      membership: { status: storeEnabled ? 'none' : 'preview' },
      offering: null,
      set: (membership) => set({ membership }),
      setOffering: (offering) => set({ offering }),
    }),
    {
      name: 'diomedes-membership',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ membership: s.membership }),
      // A preview answer saved by Expo Go must never unlock a store build, and the other way round.
      merge: (saved, current) => {
        const m = (saved as Partial<MembershipState> | undefined)?.membership;
        if (!m) return current;
        if (storeEnabled === (m.status === 'preview')) return current;
        return { ...current, membership: m };
      },
    },
  ),
);

function apply(info: CustomerInfo) {
  useMembershipStore.getState().set(fromEntitlement(info.entitlements.active[ENTITLEMENT], Date.now()));
}

let started = false;

/** Call once at launch. */
export async function startMembership() {
  if (started) return;
  started = true;
  const preview = webPreview();
  if (preview) return useMembershipStore.getState().set(preview);
  if (!storeEnabled) return useMembershipStore.getState().set({ status: 'preview' });
  try {
    Purchases.configure({ apiKey: apiKey! });
    Purchases.addCustomerInfoUpdateListener(apply);
    apply(await Purchases.getCustomerInfo());
  } catch {
    // Offline: keep the last answer.
  }
  loadOffering();
}

/** The two plans, with prices from the store. */
export async function loadOffering() {
  if (!storeEnabled) return null;
  try {
    const o = (await Purchases.getOfferings()).current;
    useMembershipStore.getState().setOffering(o);
    return o;
  } catch {
    return null;
  }
}

export type PurchaseOutcome = 'done' | 'cancelled' | 'failed';

export async function buy(pkg: PurchasesPackage): Promise<PurchaseOutcome> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    apply(customerInfo);
    return customerInfo.entitlements.active[ENTITLEMENT] ? 'done' : 'failed';
  } catch (e) {
    return (e as { userCancelled?: boolean }).userCancelled ? 'cancelled' : 'failed';
  }
}

/** Restore a subscription bought on another phone or before a reinstall. */
export async function restore(): Promise<boolean> {
  if (!storeEnabled) return false;
  try {
    const info = await Purchases.restorePurchases();
    apply(info);
    return !!info.entitlements.active[ENTITLEMENT];
  } catch {
    return false;
  }
}

/** Open the store's own subscription page (change plan, cancel). */
export async function manage() {
  if (Platform.OS === 'ios' && storeEnabled) {
    try {
      return await Purchases.showManageSubscriptions();
    } catch {}
  }
  const url = Platform.OS === 'android' ? 'https://play.google.com/store/account/subscriptions' : 'https://apps.apple.com/account/subscriptions';
  Linking.openURL(url);
}

export function useMembership() {
  const membership = useMembershipStore((s) => s.membership);
  const offering = useMembershipStore((s) => s.offering);
  // The time this screen opened is close enough for an expiry measured in days.
  const [now] = useState(() => Date.now());
  return { membership, offering, canTrain: canTrain(membership, now) };
}
