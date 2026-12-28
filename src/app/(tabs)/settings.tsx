import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, Switch, View } from 'react-native';

import { Meander } from '@/components/meander';
import { Button, Card, Chip, Divider, PageHeader, Row, Screen, T } from '@/components/ui';
import type { Level } from '@/data/exercises';
import { exportBackup, importBackup } from '@/lib/backup';
import { syncReminder } from '@/lib/reminder';
import { DEFAULT_ROTATION, WEEKDAY_SHORT } from '@/engine/rotation';
import { enabledStyles, STYLES, type WorkoutStyle } from '@/engine/styles';
import { DAY_SHORT, type DayType, type Rotation, type SessionLength } from '@/engine/types';
import { BELLS, type WeightUnit } from '@/data/bells';
import { convert } from '@/engine/config';
import { manage, restore, storeEnabled, useMembership } from '@/lib/membership';
import { membershipLine } from '@/lib/membership-rules';
import { useStore } from '@/store';
import { dayColor, Font, Space, usePalette } from '@/theme';

const DAY_TYPES: DayType[] = ['upper', 'lower', 'full', 'mobility', 'rest'];
// Monday-first display order (index into Rotation, 0 = Sunday)
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export default function Settings() {
  const p = usePalette();
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const resetAll = useStore((s) => s.resetAll);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const setRotationDay = (i: number, d: DayType) => {
    const r = [...settings.rotation] as Rotation;
    r[i] = d;
    update({ rotation: r });
  };

  const owned = settings.bells[settings.unit];
  const toggleBell = (b: number) => {
    const has = owned.includes(b);
    const list = has ? owned.filter((x) => x !== b) : [...owned, b].sort((a, c) => a - c);
    if (list.length) update({ bells: { ...settings.bells, [settings.unit]: list } });
  };

  // Bodyweight has its own kg/lb, separate from the bells.
  const bwUnit: WeightUnit = settings.bodyweight?.unit ?? settings.unit;
  const bwShown = settings.bodyweight ? Math.round(settings.bodyweight.value) : null;
  const setBodyweight = (value: number, unit: WeightUnit = bwUnit) =>
    update({ bodyweight: { value: Math.max(unit === 'kg' ? 30 : 66, Math.round(value)), unit } });
  const changeBwUnit = (unit: WeightUnit) => {
    if (unit === bwUnit) return;
    if (settings.bodyweight) setBodyweight(convert(settings.bodyweight.value, settings.bodyweight.unit, unit), unit);
    else setBodyweight(unit === 'kg' ? 80 : 175, unit);
  };

  const setReminder = async (patch: Partial<typeof settings.reminder>) => {
    const reminder = { ...settings.reminder, ...patch };
    update({ reminder });
    try {
      const ok = await syncReminder(reminder);
      if (!ok) {
        update({ reminder: { ...reminder, enabled: false } });
        setMsg('Notifications are off for Diomedes. Enable them in system settings.');
      }
    } catch {
      setMsg('Could not schedule the reminder on this device.');
    }
  };

  const changeUnit = (unit: WeightUnit) => update({ unit });

  // At least one style stays on.
  const styles = enabledStyles(settings.styles);
  const toggleStyle = (id: WorkoutStyle, on: boolean) => {
    const next = on ? [...styles, id] : styles.filter((x) => x !== id);
    if (next.length) update({ styles: next });
  };

  return (
    <Screen>
      <PageHeader overline="Your setup" title="Settings" />

      <MembershipCard />

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="label">Weekly rotation</T>
          <Pressable onPress={() => update({ rotation: DEFAULT_ROTATION })} hitSlop={8}>
            <T variant="small" color={p.accent}>
              Reset
            </T>
          </Pressable>
        </Row>
        <T variant="muted">Your standard week. You can always flex on the day itself.</T>
        {ORDER.map((i) => (
          <Row key={i} gap={4} style={{ paddingVertical: 2 }}>
            <T variant="heading" style={{ fontSize: 13, width: 36 }}>
              {WEEKDAY_SHORT[i]}
            </T>
            {DAY_TYPES.map((d) => (
              <Chip
                key={d}
                small
                label={d === 'mobility' ? 'Mob' : DAY_SHORT[d]}
                selected={settings.rotation[i] === d}
                color={dayColor(d, p)}
                onPress={() => setRotationDay(i, d)}
              />
            ))}
          </Row>
        ))}
      </Card>

      <Card>
        <T variant="label">Workout styles</T>
        <T variant="muted">Each day takes the next style on your list, so no two days in a row are built the same. Change one day on its workout screen.</T>
        {STYLES.map((st, i) => (
          <View key={st.id} style={{ gap: Space.sm }}>
            {i > 0 ? <Divider /> : null}
            <ToggleRow
              label={st.name}
              sub={st.line}
              value={styles.includes(st.id)}
              disabled={styles.length === 1 && styles.includes(st.id)}
              onChange={(v) => toggleStyle(st.id, v)}
            />
          </View>
        ))}
      </Card>

      <Card>
        <T variant="label">Session length</T>
        <Row>
          {([20, 30, 45] as SessionLength[]).map((m) => (
            <Chip key={m} label={`${m} min`} selected={settings.minutes === m} onPress={() => update({ minutes: m })} />
          ))}
        </Row>
        <Divider />
        <T variant="label">Movement level</T>
        <T variant="muted">The generator only picks movements at or below this level.</T>
        <Row style={{ flexWrap: 'wrap' }}>
          {(['base', 'intermediate', 'advanced'] as Level[]).map((l) => (
            <Chip key={l} label={l[0].toUpperCase() + l.slice(1)} selected={settings.maxLevel === l} onPress={() => update({ maxLevel: l })} />
          ))}
        </Row>
        <Divider />
        <ToggleRow
          label="Low ceiling"
          sub="No room to go overhead. Presses go kneeling, thrusters become squats, snatches become high pulls. You can also flip it on the workout screen."
          value={!!settings.lowCeiling}
          onChange={(v) => update({ lowCeiling: v })}
        />
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="label">Your bells</T>
          <Row gap={6}>
            {(['kg', 'lb'] as WeightUnit[]).map((u) => (
              <Chip key={u} label={u} selected={settings.unit === u} onPress={() => changeUnit(u)} />
            ))}
          </Row>
        </Row>
        <T variant="muted">The bells you own. Used for quick logging.</T>
        <Row style={{ flexWrap: 'wrap' }} gap={6}>
          {BELLS[settings.unit].map((b) => (
            <Chip key={b} label={`${b}`} selected={owned.includes(b)} onPress={() => toggleBell(b)} />
          ))}
        </Row>
        <Divider />
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="label">Bodyweight</T>
          <Row gap={6}>
            {(['kg', 'lb'] as WeightUnit[]).map((u) => (
              <Chip key={u} label={u} selected={bwUnit === u} onPress={() => changeBwUnit(u)} />
            ))}
          </Row>
        </Row>
        <T variant="muted">Used to show bodyweight movements as a % of your bodyweight. Stays on this phone. Hold − or + to move by 5.</T>
        {bwShown === null ? (
          <Button title="Set bodyweight" kind="secondary" onPress={() => setBodyweight(bwUnit === 'kg' ? 80 : 175)} />
        ) : (
          <Row style={{ justifyContent: 'center', paddingVertical: Space.sm }} gap={Space.md}>
            <Step label="−" onPress={() => setBodyweight(bwShown - 1)} onLongPress={() => setBodyweight(bwShown - 5)} />
            <T style={{ fontFamily: Font.display, fontSize: 26, lineHeight: 36, paddingTop: 2, minWidth: 130, textAlign: 'center' }}>
              {bwShown} {bwUnit}
            </T>
            <Step label="+" onPress={() => setBodyweight(bwShown + 1)} onLongPress={() => setBodyweight(bwShown + 5)} />
          </Row>
        )}
      </Card>

      <Card>
        <ToggleRow label="Sound cues" value={settings.sound} onChange={(v) => update({ sound: v })} />
        <Divider />
        <ToggleRow label="Haptics" value={settings.haptics} onChange={(v) => update({ haptics: v })} />
        <ToggleRow label="Words between sets" value={settings.words !== false} onChange={(v) => update({ words: v })} />
        <Divider />
        <ToggleRow label="Daily reminder" value={settings.reminder.enabled} onChange={(v) => setReminder({ enabled: v })} />
        {settings.reminder.enabled && (
          <Row style={{ justifyContent: 'center', paddingVertical: Space.sm }} gap={Space.md}>
            <Step label="−" onPress={() => setReminder(shift(settings.reminder, -15))} />
            <T style={{ fontFamily: Font.display, fontSize: 26, lineHeight: 36, paddingTop: 2, minWidth: 110, textAlign: 'center' }}>
              {String(settings.reminder.hour).padStart(2, '0')}:{String(settings.reminder.minute).padStart(2, '0')}
            </T>
            <Step label="+" onPress={() => setReminder(shift(settings.reminder, 15))} />
          </Row>
        )}
      </Card>

      <Card>
        <T variant="label">Your data</T>
        <T variant="muted">Everything lives on this device. No account, no cloud. Back it up yourself.</T>
        <Row>
          <Button title="Export" kind="secondary" style={{ flex: 1 }} onPress={() => exportBackup().catch((e) => setMsg(String(e?.message ?? e)))} />
          <Button
            title="Import"
            kind="secondary"
            style={{ flex: 1 }}
            onPress={() =>
              importBackup()
                .then(setMsg)
                .catch(() => setMsg('Could not read that file.'))
            }
          />
        </Row>
        {confirmReset ? (
          <Row>
            <Button
              title="Erase everything"
              kind="danger"
              style={{ flex: 1 }}
              onPress={() => {
                resetAll();
                setConfirmReset(false);
                setMsg('All data erased.');
              }}
            />
            <Button title="Cancel" kind="ghost" style={{ flex: 1 }} onPress={() => setConfirmReset(false)} />
          </Row>
        ) : (
          <Button title="Reset all data" kind="ghost" onPress={() => setConfirmReset(true)} />
        )}
        {msg && <T variant="small">{msg}</T>}
      </Card>

      <Pressable accessibilityRole="button" onPress={() => router.push('/why')}>
        <Card style={{ gap: Space.md }}>
          <Meander height={12} opacity={0.6} />
          <T variant="title" style={{ textAlign: 'center' }}>
            Why Diomedes
          </T>
          <T style={{ textAlign: 'center' }}>While Achilles sulked in his tent, Diomedes went to work. Disciplined, steady, almost forgotten.</T>
          <T style={{ textAlign: 'center', fontFamily: Font.semibold, color: p.accent }}>Read the story ›</T>
          <Meander height={12} opacity={0.6} />
        </Card>
      </Pressable>
    </Screen>
  );
}

function shift(r: { hour: number; minute: number }, mins: number) {
  const t = (((r.hour * 60 + r.minute + mins) % 1440) + 1440) % 1440;
  return { hour: Math.floor(t / 60), minute: t % 60 };
}

function ToggleRow({
  label,
  sub,
  value,
  disabled,
  onChange,
}: {
  label: string;
  sub?: string;
  value: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  const p = usePalette();
  return (
    <Row style={{ justifyContent: 'space-between' }} gap={Space.md}>
      <View style={{ flex: 1 }}>
        <T variant="heading" style={{ fontSize: 15 }}>
          {label}
        </T>
        {sub ? <T variant="small">{sub}</T> : null}
      </View>
      <Switch value={value} disabled={disabled} onValueChange={onChange} trackColor={{ true: p.accent, false: p.border }} thumbColor={p.surface} />
    </Row>
  );
}

function Step({ label, onPress, onLongPress }: { label: string; onPress: () => void; onLongPress?: () => void }) {
  const p = usePalette();
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityLabel={label === '−' ? 'Less' : 'More'}
      accessibilityRole="button"
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: p.surfaceAlt, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <T style={{ fontSize: 22, fontFamily: Font.semibold }}>{label}</T>
    </Pressable>
  );
}

/** Your plan, when it renews, and the two things the stores ask us to offer: manage and restore. */
function MembershipCard() {
  const p = usePalette();
  const { membership } = useMembership();
  const [note, setNote] = useState<string | null>(null);
  const member = membership.status === 'trial' || membership.status === 'active';
  return (
    <Card style={{ gap: Space.sm }}>
      <T variant="label">Membership</T>
      <T style={{ fontFamily: Font.display, fontSize: 18, letterSpacing: 1 }}>{membershipLine(membership)}</T>
      {member ? (
        <Button title="Manage subscription" kind="secondary" onPress={manage} />
      ) : membership.status === 'none' ? (
        <Button title="Start 7 days free" onPress={() => router.push('/paywall')} />
      ) : null}
      {storeEnabled ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={async () => setNote((await restore()) ? 'Membership restored.' : 'No membership found for this account.')}
          style={{ alignSelf: 'center', paddingVertical: 4 }}>
          <T style={{ fontFamily: Font.medium, fontSize: 14, color: p.textMuted }}>Restore purchases</T>
        </Pressable>
      ) : null}
      {note ? (
        <T variant="small" style={{ textAlign: 'center' }} color={p.accent}>
          {note}
        </T>
      ) : null}
    </Card>
  );
}
