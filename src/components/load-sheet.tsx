import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { BELLS, BW_EXTRA, type WeightUnit } from '@/data/bells';
import type { Exercise } from '@/data/exercises';
import { bodyweightPercent, convert, roundWeight, type Bodyweight, type Load } from '@/engine/config';
import { Space, usePalette } from '@/theme';

import { Segmented, SelectSheet, UnitToggle, type SelectSection } from './sheet';
import { Row, T } from './ui';

function same(a: Load, b: Load) {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'bw' && b.kind === 'bw') return Math.abs(convert(a.extra ?? 0, a.unit, 'kg') - convert(b.extra ?? 0, b.unit, 'kg')) < 0.3;
  if (a.kind === 'bell' && b.kind === 'bell') return (a.count ?? 1) === (b.count ?? 1) && Math.abs(convert(a.value, a.unit, 'kg') - convert(b.value, b.unit, 'kg')) < 0.3;
  return false;
}

/** Load picker: KG/LB and Single/Doubles toggles, your bells first, all sizes, bodyweight (with % when known), or any weight typed in. */
export function LoadSheet({
  visible,
  onClose,
  exercise,
  context,
  value,
  onChange,
  unit,
  onUnit,
  owned,
  bodyweight,
}: {
  visible: boolean;
  onClose: () => void;
  exercise: Exercise;
  context: string;
  value: Load;
  onChange: (l: Load) => void;
  unit: WeightUnit;
  onUnit: (u: WeightUnit) => void;
  owned: number[];
  bodyweight?: Bodyweight;
}) {
  const p = usePalette();
  const bwShown = bodyweight ? `${roundWeight(convert(bodyweight.value, bodyweight.unit, unit))} ${unit}` : undefined;
  const pct = (l: Load) => {
    const v = bodyweightPercent(l, bodyweight);
    return v === null ? undefined : `${v}%`;
  };

  const bwOptions = [
    { value: { kind: 'bw', unit } as Load, label: 'Bodyweight', detail: bwShown },
    ...BW_EXTRA[unit].map((x) => {
      const l: Load = { kind: 'bw', extra: x, unit };
      return { value: l, label: `+${x} ${unit}`, detail: pct(l) };
    }),
  ];
  const count: 1 | 2 = value.kind === 'bell' && value.count === 2 ? 2 : 1;
  const x = count === 2 ? '2 × ' : '';
  const bell = (v: number) => {
    const l: Load = count === 2 ? { kind: 'bell', value: v, unit, count } : { kind: 'bell', value: v, unit };
    const other: WeightUnit = unit === 'kg' ? 'lb' : 'kg';
    return { value: l, label: `${x}${v}`, detail: `${x}${roundWeight(convert(v, unit, other))} ${other}`, starred: owned.includes(v) };
  };

  const sections: SelectSection<Load>[] = exercise.bodyweight
    ? [
        { title: 'Your bodyweight, or with a vest', options: bwOptions },
        { title: `Kettlebell · ${unit}`, options: BELLS[unit].map(bell) },
      ]
    : [
        { title: `Your bells · ${unit}`, options: owned.map(bell) },
        { title: `Other weights · ${unit}`, options: BELLS[unit].filter((b) => !owned.includes(b)).map(bell) },
        { title: 'No bell', options: bwOptions.slice(0, 1) },
      ];

  return (
    <SelectSheet
      visible={visible}
      onClose={onClose}
      title="The weight"
      subtitle={`${exercise.name} · ${context}`}
      header={
        <View style={{ gap: Space.sm }}>
          <Row gap={Space.sm} style={{ flexWrap: 'wrap' }}>
            <UnitToggle unit={unit} onChange={onUnit} />
            <Segmented
              value={count === 2 ? 'doubles' : 'single'}
              options={[
                { value: 'single', label: 'Single' },
                { value: 'doubles', label: 'Doubles' },
              ]}
              onChange={(v) => {
                const c = v === 'doubles' ? 2 : 1;
                // Keep the same bell size; a bodyweight load moves to your usual bell.
                const base = value.kind === 'bell' ? value : { kind: 'bell' as const, value: owned[1] ?? owned[0] ?? BELLS[unit][4], unit };
                onChange(c === 2 ? { ...base, count: 2 } : { kind: 'bell', value: base.value, unit: base.unit });
              }}
            />
          </Row>
          {exercise.bodyweight && !bodyweight ? (
            <Pressable
              onPress={() => {
                onClose();
                router.push('/settings');
              }}>
              <T variant="small" color={p.accent}>
                Set your bodyweight in Settings to count it
              </T>
            </Pressable>
          ) : null}
        </View>
      }
      sections={sections}
      isSelected={(l) => same(l, value)}
      onSelect={onChange}
      custom={{
        label: 'Other',
        suffix: count === 2 ? `${unit} each` : unit,
        decimals: true,
        onSubmit: (v) => onChange(count === 2 ? { kind: 'bell', value: v, unit, count } : { kind: 'bell', value: v, unit }),
      }}
    />
  );
}
