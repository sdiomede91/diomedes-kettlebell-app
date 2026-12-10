import { canTrain, fromEntitlement, membershipLine, planFor } from '../membership-rules';

const NOW = new Date('2026-12-10T12:00:00Z').getTime();
const ent = (o: Partial<Parameters<typeof fromEntitlement>[0] & object> = {}) => ({
  isActive: true,
  periodType: 'TRIAL',
  productIdentifier: 'diomedes_yearly',
  expirationDate: '2026-12-17T12:00:00Z',
  willRenew: true,
  ...o,
});

describe('membership', () => {
  it('reads a free week', () => {
    const m = fromEntitlement(ent(), NOW);
    expect(m.status).toBe('trial');
    expect(m.plan).toBe('yearly');
    expect(canTrain(m, NOW)).toBe(true);
  });

  it('reads a paying member', () => {
    const m = fromEntitlement(ent({ periodType: 'NORMAL', productIdentifier: 'diomedes_monthly' }), NOW);
    expect(m.status).toBe('active');
    expect(m.plan).toBe('monthly');
  });

  it('locks workouts with no entitlement, or an expired one', () => {
    expect(canTrain(fromEntitlement(undefined, NOW), NOW)).toBe(false);
    expect(canTrain(fromEntitlement(ent({ isActive: false }), NOW), NOW)).toBe(false);
  });

  it('trusts the last answer offline until a day past its expiry', () => {
    const m = fromEntitlement(ent(), NOW);
    const sevenDaysOn = new Date('2026-12-17T20:00:00Z').getTime();
    const nineDaysOn = new Date('2026-12-19T12:00:00Z').getTime();
    expect(canTrain(m, sevenDaysOn)).toBe(true);
    expect(canTrain(m, nineDaysOn)).toBe(false);
  });

  it('never locks a preview build', () => {
    expect(canTrain({ status: 'preview' }, NOW)).toBe(true);
  });

  it('maps product ids, including Google base-plan suffixes', () => {
    expect(planFor('diomedes_yearly:yearly')).toBe('yearly');
    expect(planFor('something_else')).toBeUndefined();
  });

  it('writes a line for Settings', () => {
    expect(membershipLine({ status: 'none' })).toBe('Not a member');
    expect(membershipLine(fromEntitlement(ent(), NOW))).toMatch(/^Free week · yearly starts Dec 17/);
    expect(membershipLine(fromEntitlement(ent({ periodType: 'NORMAL', willRenew: false }), NOW))).toMatch(/^Yearly · ends/);
  });
});
