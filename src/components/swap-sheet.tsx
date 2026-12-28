import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

import { EXERCISES, PATTERN_LABEL, type Exercise, type Pattern } from '@/data/exercises';
import { useStore } from '@/store';
import { Font, Radius, Space, usePalette } from '@/theme';

import { Sheet } from './sheet';
import { Button, Chip, Row, T } from './ui';

const PATTERN_ORDER: Pattern[] = ['ballistic', 'hinge', 'squat', 'lunge', 'press', 'pull', 'core', 'carry', 'mobility'];

/**
 * Pick any movement to put in a slot: the whole catalog, your own movements,
 * or a new one you name yourself. No restrictions on what goes where.
 */
export function SwapSheet({
  visible,
  onClose,
  original,
  current,
  context,
  onPick,
}: {
  visible: boolean;
  onClose: () => void;
  /** The movement the generator put here. */
  original: Exercise;
  /** What's in the slot now (the original, or a swap). */
  current: Exercise;
  context: string;
  onPick: (ex: Exercise) => void;
}) {
  const p = usePalette();
  const custom = useStore((s) => s.customExercises);
  const addCustom = useStore((s) => s.addCustomExercise);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [bodyweight, setBodyweight] = useState(false);
  const [perSide, setPerSide] = useState(false);

  const pick = (ex: Exercise) => {
    onPick(ex);
    onClose();
  };

  const sections = useMemo(() => {
    const all = [...custom, ...EXERCISES];
    const term = q.trim().toLowerCase();
    if (term) {
      const hits = all.filter((e) => e.name.toLowerCase().includes(term) || PATTERN_LABEL[e.pattern].toLowerCase().includes(term));
      return [{ title: hits.length ? `${hits.length} found` : 'No matches', items: hits }];
    }
    const out: { title: string; items: Exercise[] }[] = [];
    if (current.id !== original.id) out.push({ title: 'Original', items: [original] });
    const similar = EXERCISES.filter((e) => e.pattern === original.pattern && e.id !== original.id && e.id !== current.id);
    if (similar.length) out.push({ title: `Similar · ${PATTERN_LABEL[original.pattern]}`, items: similar });
    if (custom.length) out.push({ title: 'Your movements', items: custom });
    for (const pt of PATTERN_ORDER) {
      if (pt === original.pattern) continue;
      out.push({ title: PATTERN_LABEL[pt], items: EXERCISES.filter((e) => e.pattern === pt) });
    }
    return out;
  }, [q, custom, current.id, original]);

  const save = () => {
    const name = newName.trim();
    if (!name) return;
    const ex = addCustom(name, bodyweight, perSide);
    setNewName('');
    setAdding(false);
    setQ('');
    pick(ex);
  };

  const input = {
    borderWidth: 1,
    borderColor: p.border,
    borderRadius: Radius.md,
    paddingHorizontal: Space.md,
    paddingVertical: 11,
    fontFamily: Font.body,
    fontSize: 16,
    color: p.text,
    backgroundColor: p.surface,
  } as const;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Swap movement"
      subtitle={`${current.name} · ${context}`}
      maxHeight={0.9}
      header={
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search movements"
          placeholderTextColor={p.textMuted}
          autoCorrect={false}
          clearButtonMode="while-editing"
          style={[input, { width: '100%' }]}
        />
      }>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: Space.md }}>
        {/* Add your own: always first, so it's never buried */}
        <View style={{ paddingHorizontal: Space.md, paddingTop: Space.md, gap: Space.sm }}>
          {adding ? (
            <View style={{ gap: Space.sm, padding: Space.md, borderRadius: Radius.md, borderWidth: 1, borderColor: p.border, backgroundColor: p.surface }}>
              <T variant="label">Your own movement</T>
              <TextInput
                value={newName}
                onChangeText={setNewName}
                placeholder="e.g. Dumbbell Floor Press"
                placeholderTextColor={p.textMuted}
                autoFocus
                autoCapitalize="words"
                returnKeyType="done"
                onSubmitEditing={save}
                style={[input, { backgroundColor: p.bg }]}
              />
              <Row style={{ flexWrap: 'wrap' }} gap={6}>
                <Chip label="Bodyweight" selected={bodyweight} onPress={() => setBodyweight(!bodyweight)} />
                <Chip label="One side at a time" selected={perSide} onPress={() => setPerSide(!perSide)} />
              </Row>
              <Row gap={Space.sm}>
                <Button title="Cancel" kind="ghost" style={{ flex: 1 }} onPress={() => setAdding(false)} />
                <Button title="Add & swap" style={{ flex: 1 }} disabled={!newName.trim()} onPress={save} />
              </Row>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setNewName(q.trim());
                setAdding(true);
              }}
              style={({ pressed }) => ({
                paddingVertical: 13,
                borderRadius: Radius.md,
                borderWidth: 1,
                borderStyle: 'dashed',
                borderColor: p.accent,
                alignItems: 'center',
                opacity: pressed ? 0.6 : 1,
              })}>
              <T style={{ fontFamily: Font.semibold, color: p.accent }}>
                {q.trim() ? `+ Add “${q.trim()}” as your own movement` : '+ Add your own movement'}
              </T>
            </Pressable>
          )}
        </View>

        {sections.map((s) => (
          <View key={s.title}>
            <View style={{ paddingHorizontal: Space.md, paddingTop: Space.md, paddingBottom: 4 }}>
              <T variant="label">{s.title}</T>
            </View>
            {s.items.map((e) => {
              const sel = e.id === current.id;
              return (
                <Pressable
                  key={e.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: sel }}
                  onPress={() => pick(e)}
                  style={({ pressed }) => ({
                    minHeight: 52,
                    paddingHorizontal: Space.md,
                    paddingVertical: 8,
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: sel ? p.accentSoft : pressed ? p.surfaceAlt : 'transparent',
                  })}>
                  <View style={{ flex: 1 }}>
                    <T style={{ fontFamily: sel ? Font.semibold : Font.body, fontSize: 16 }}>{e.name}</T>
                    <T variant="small">
                      {PATTERN_LABEL[e.pattern]}
                      {e.bodyweight ? ' · bodyweight' : ''}
                      {e.unilateral ? ' · per side' : ''}
                      {e.overhead ? ' · overhead' : ''}
                      {e.id === original.id ? ' · original' : ''}
                    </T>
                  </View>
                  {sel ? <T style={{ fontSize: 18 }}>✓</T> : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </Sheet>
  );
}
