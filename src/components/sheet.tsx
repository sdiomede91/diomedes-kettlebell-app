import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { WeightUnit } from '@/data/bells';
import { Font, Radius, Space, usePalette } from '@/theme';

import { CloseIcon } from './icons';
import { Row, T } from './ui';

type SheetProps = {
  visible: boolean;
  onClose: () => void;
  /** Omit for a sheet that sets its own heading (only the × shows). */
  title?: string;
  subtitle?: string;
  /** Rendered under the title, above the scroll area (e.g. a unit toggle). */
  header?: ReactNode;
  /** Pinned to the bottom (e.g. action buttons). */
  footer?: ReactNode;
  children: ReactNode;
  /** Max height as a fraction of the screen. */
  maxHeight?: number;
};

/** Bottom sheet: dimmed backdrop, handle bar, a Cinzel title on the left, close ×. */
export function Sheet({ visible, onClose, title, subtitle, header, footer, children, maxHeight = 0.85 }: SheetProps) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [slide] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (visible) {
      slide.setValue(1);
      Animated.timing(slide, { toValue: 0, duration: 240, useNativeDriver: Platform.OS !== 'web' }).start();
    }
  }, [visible, slide]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end', paddingLeft: insets.left, paddingRight: insets.right }}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(8,12,20,0.55)' }} />
        <Animated.View
          style={{
            maxHeight: height * maxHeight,
            backgroundColor: p.bg,
            borderTopLeftRadius: Radius.lg + 6,
            borderTopRightRadius: Radius.lg + 6,
            paddingBottom: insets.bottom + Space.md,
            width: '100%',
            maxWidth: 640,
            alignSelf: 'center',
            transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [0, height * 0.6] }) }],
          }}>
          <View style={{ alignItems: 'center', paddingTop: 10 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: p.border }} />
          </View>
          <View style={{ paddingHorizontal: Space.md, paddingTop: Space.sm, paddingBottom: Space.sm, paddingRight: 56, minHeight: 36 }}>
            {title ? <T style={{ fontFamily: Font.display, fontSize: 22, letterSpacing: 1 }}>{title}</T> : null}
            {subtitle ? (
              <T style={{ fontFamily: Font.body, fontStyle: 'italic', fontSize: 14, color: p.textMuted, marginTop: 2 }}>{subtitle}</T>
            ) : null}
            <Pressable
              accessibilityLabel="Close"
              accessibilityRole="button"
              onPress={onClose}
              hitSlop={12}
              style={{ position: 'absolute', right: Space.md, top: Space.sm + 2 }}>
              <CloseIcon color={p.textMuted} />
            </Pressable>
          </View>
          {header ? <View style={{ paddingHorizontal: Space.md, paddingBottom: Space.sm, alignItems: 'flex-start' }}>{header}</View> : null}
          {children}
          {footer ? <View style={{ paddingHorizontal: Space.md, paddingTop: Space.sm, gap: Space.sm }}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export type SelectOption<T> = { value: T; label: string; detail?: string; starred?: boolean };
export type SelectSection<T> = { title?: string; options: SelectOption<T>[] };

const ENTRY_H = 64;

/** A free-entry row for values the list doesn't have (e.g. 40 reps, a 22.5 kg dumbbell). */
export type CustomEntry = { label: string; suffix?: string; decimals?: boolean; onSubmit: (n: number) => void };

/** A picker in a bottom sheet: round chips that wrap, the chosen one filled, opens scrolled to it. */
export function SelectSheet<T>({
  visible,
  onClose,
  title,
  subtitle,
  header,
  sections,
  isSelected,
  onSelect,
  custom,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  header?: ReactNode;
  sections: SelectSection<T>[];
  isSelected: (v: T) => boolean;
  onSelect: (v: T) => void;
  custom?: CustomEntry;
}) {
  const p = usePalette();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // Bring the chosen chip into view once it has been laid out.
  const sectionY = useRef<Record<number, number>>({});
  const scrolled = useRef(false);

  return (
    <Sheet visible={visible} onClose={onClose} title={title} subtitle={subtitle} header={header}>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: Space.md, paddingBottom: Space.md, gap: Space.md }}>
        {sections.map((s, si) => (
          <View key={si} style={{ gap: Space.sm }} onLayout={(e) => (sectionY.current[si] = e.nativeEvent.layout.y)}>
            {s.title ? <T variant="label">{s.title}</T> : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {s.options.map((o, oi) => {
                const sel = isSelected(o.value);
                return (
                  <Pressable
                    key={oi}
                    accessibilityRole="button"
                    accessibilityState={{ selected: sel }}
                    accessibilityLabel={o.detail ? `${o.label}, ${o.detail}` : o.label}
                    onLayout={
                      sel
                        ? (e) => {
                            if (scrolled.current) return;
                            scrolled.current = true;
                            const y = (sectionY.current[si] ?? 0) + e.nativeEvent.layout.y;
                            scroll.current?.scrollTo({ y: Math.max(0, y - 120), animated: false });
                          }
                        : undefined
                    }
                    onPress={() => {
                      onSelect(o.value);
                      onClose();
                    }}
                    style={({ pressed }) => ({
                      minWidth: 52,
                      minHeight: 44,
                      paddingHorizontal: 14,
                      paddingVertical: o.detail ? 6 : 10,
                      borderRadius: 999,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 1,
                      borderColor: sel ? p.primary : o.starred ? p.textMuted : p.border,
                      backgroundColor: sel ? p.primary : pressed ? p.surfaceAlt : 'transparent',
                    })}>
                    <T style={{ fontFamily: Font.semibold, fontSize: 15, color: sel ? p.onPrimary : p.text }}>{o.label}</T>
                    {o.detail ? (
                      <T style={{ fontFamily: Font.medium, fontSize: 11, color: sel ? p.onPrimary : p.textMuted, opacity: sel ? 0.8 : 1 }}>{o.detail}</T>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
        {custom ? (
          <CustomEntryRow
            entry={custom}
            onDone={(n) => {
              custom.onSubmit(n);
              onClose();
            }}
          />
        ) : null}
      </ScrollView>
    </Sheet>
  );
}

function CustomEntryRow({ entry, onDone }: { entry: CustomEntry; onDone: (n: number) => void }) {
  const p = usePalette();
  const [text, setText] = useState('');
  const n = Number(text.replace(',', '.'));
  const ok = text.trim() !== '' && Number.isFinite(n) && n > 0;
  const submit = () => ok && onDone(entry.decimals ? Math.round(n * 10) / 10 : Math.round(n));
  return (
    <Row style={{ height: ENTRY_H, borderTopWidth: 1, borderTopColor: p.border }} gap={Space.sm}>
      <T style={{ fontFamily: Font.semibold, fontSize: 15 }}>{entry.label}</T>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="—"
        placeholderTextColor={p.textMuted}
        keyboardType={entry.decimals ? 'decimal-pad' : 'number-pad'}
        returnKeyType="done"
        onSubmitEditing={submit}
        style={{
          flex: 1,
          minWidth: 0,
          width: 40,
          textAlign: 'center',
          borderWidth: 1,
          borderColor: p.border,
          borderRadius: Radius.sm,
          paddingVertical: 8,
          fontFamily: Font.semibold,
          fontSize: 16,
          color: p.text,
          backgroundColor: p.surface,
        }}
      />
      {entry.suffix ? <T variant="muted">{entry.suffix}</T> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Set ${entry.label}`}
        disabled={!ok}
        onPress={submit}
        style={{ paddingVertical: 8, paddingHorizontal: 16, borderRadius: Radius.pill, backgroundColor: p.primary, opacity: ok ? 1 : 0.35 }}>
        <T style={{ fontFamily: Font.semibold, fontSize: 14, color: p.onPrimary }}>Set</T>
      </Pressable>
    </Row>
  );
}

/** Two-option segmented toggle (e.g. Single | Doubles). */
export function Segmented<V extends string>({ value, options, onChange }: { value: V; options: { value: V; label: string }[]; onChange: (v: V) => void }) {
  const p = usePalette();
  return (
    <Row gap={0} style={{ borderWidth: 1, borderColor: p.border, borderRadius: Radius.pill, padding: 3, backgroundColor: p.surface }}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={{ paddingVertical: 6, paddingHorizontal: 14, borderRadius: Radius.pill, backgroundColor: on ? p.primary : 'transparent' }}>
            <T style={{ fontFamily: Font.semibold, fontSize: 13, letterSpacing: 1, color: on ? p.onPrimary : p.textMuted }}>{o.label.toUpperCase()}</T>
          </Pressable>
        );
      })}
    </Row>
  );
}

/** KG | LB segmented toggle. */
export function UnitToggle({ unit, onChange }: { unit: WeightUnit; onChange: (u: WeightUnit) => void }) {
  const p = usePalette();
  return (
    <Row gap={0} style={{ borderWidth: 1, borderColor: p.border, borderRadius: Radius.pill, padding: 3, backgroundColor: p.surface }}>
      {(['kg', 'lb'] as WeightUnit[]).map((u) => {
        const on = unit === u;
        return (
          <Pressable
            key={u}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={u === 'kg' ? 'Kilograms' : 'Pounds'}
            onPress={() => onChange(u)}
            style={{ paddingVertical: 6, paddingHorizontal: 18, borderRadius: Radius.pill, backgroundColor: on ? p.primary : 'transparent' }}>
            <T style={{ fontFamily: Font.semibold, fontSize: 13, letterSpacing: 1, color: on ? p.onPrimary : p.textMuted }}>{u.toUpperCase()}</T>
          </Pressable>
        );
      })}
    </Row>
  );
}
