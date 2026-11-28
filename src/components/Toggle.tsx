import { StyleSheet, Switch, Text, View } from 'react-native';

import { usePalette } from './theme';

/** A switch with a title and a hint, in a bordered row. */
export function Toggle({
  label,
  hint,
  value,
  onChange,
  testID,
  disabled,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  testID?: string;
  disabled?: boolean;
}) {
  const p = usePalette();
  return (
    <View style={[s.row, { borderColor: p.border, backgroundColor: p.surface }]}>
      <View style={s.text}>
        <Text style={[s.label, { color: p.text }]}>{label}</Text>
        {hint ? <Text style={[s.small, { color: p.muted }]}>{hint}</Text> : null}
      </View>
      <Switch
        testID={testID}
        accessibilityLabel={label}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ true: p.accent }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 18 },
  text: { flex: 1, gap: 4 },
  label: { fontSize: 15, fontWeight: '600' },
  small: { fontSize: 13, lineHeight: 18 },
});
