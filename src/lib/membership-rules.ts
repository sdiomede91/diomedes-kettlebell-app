/**
 * Membership, kept free of RevenueCat and React so it can be tested on its own.
 *
 * - trial:   inside the free week
 * - active:  paying (monthly or yearly)
 * - none:    trial over or never started; workouts are locked, everything else stays open
 * - preview: Expo Go, web, or a build without store keys; nothing is locked
 */
export type MembershipStatus = 'trial' | 'active' | 'none' | 'preview';
export type Plan = 'monthly' | 'yearly';

export type Membership = {
  status: MembershipStatus;
  plan?: Plan;
  /** When the trial ends or the current period renews (ISO). */
  expiresAt?: string | null;
  willRenew?: boolean;
  /** When the store last answered (ms). */
  checkedAt?: number;
};

/** The RevenueCat entitlement that unlocks workouts. */
export const ENTITLEMENT = 'member';

export const PRODUCT = { monthly: 'diomedes_monthly', yearly: 'diomedes_yearly' } as const;

/** The parts of a RevenueCat entitlement we read. */
export type EntitlementLike = {
  isActive: boolean;
  periodType: string;
  productIdentifier: string;
  expirationDate: string | null;
  willRenew: boolean;
};

export function planFor(productId: string): Plan | undefined {
  if (productId.startsWith(PRODUCT.yearly)) return 'yearly';
  if (productId.startsWith(PRODUCT.monthly)) return 'monthly';
  return undefined;
}

/** Turn the store's answer into a Membership. */
export function fromEntitlement(ent: EntitlementLike | undefined, now: number): Membership {
  if (!ent || !ent.isActive) return { status: 'none', checkedAt: now };
  return {
    status: ent.periodType === 'TRIAL' ? 'trial' : 'active',
    plan: planFor(ent.productIdentifier),
    expiresAt: ent.expirationDate,
    willRenew: ent.willRenew,
    checkedAt: now,
  };
}

/**
 * Can a workout be started?
 * Offline, we trust the last answer until its expiry date (plus a day's grace),
 * so a lapsed signal never locks someone out mid-week.
 */
export function canTrain(m: Membership, now: number): boolean {
  if (m.status === 'preview') return true;
  if (m.status === 'none') return false;
  if (!m.expiresAt) return true;
  return new Date(m.expiresAt).getTime() + 24 * 3600 * 1000 > now;
}

/** "Trial ends Dec 16" / "Renews Dec 9, 2027" / "Ends Jan 9" — for Settings. */
export function membershipLine(m: Membership): string {
  if (m.status === 'preview') return 'Preview build · everything open';
  if (m.status === 'none') return 'Not a member';
  const plan = m.plan === 'yearly' ? 'Yearly' : m.plan === 'monthly' ? 'Monthly' : 'Member';
  if (!m.expiresAt) return plan;
  const d = new Date(m.expiresAt);
  const date = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined });
  if (m.status === 'trial') return `Free week · ${m.willRenew === false ? 'ends' : `${plan.toLowerCase()} starts`} ${date}`;
  return `${plan} · ${m.willRenew === false ? 'ends' : 'renews'} ${date}`;
}
