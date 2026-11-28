import { MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePalette } from './theme';

type IconName = ComponentProps<typeof MaterialIcons>['name'];

/** One choice among a few, shown as wrapping chips. */
export function Chips<T extends string>({
  options,
  value,
  onChange,
  label,
  icon,
  testPrefix,
}: {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  label: (value: T) => string;
  icon?: (value: T) => IconName;
  testPrefix: string;
}) {
  const p = usePalette();
  return (
    <View style={s.wrap} accessibilityRole="radiogroup">
      {options.map((o) => {
        const selected = o === value;
        return (
          <Pressable
            key={o}
            testID={`${testPrefix}-${o}`}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(o)}
            style={[s.chip, { borderColor: selected ? p.accent : p.border, backgroundColor: selected ? p.accent : p.surface }]}
          >
            {icon ? <MaterialIcons name={icon(o)} size={18} color={selected ? p.accentText : p.accent} /> : null}
            <Text style={[s.text, { color: selected ? p.accentText : p.text }]}>{label(o)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, minHeight: 44 },
  text: { fontSize: 15, fontWeight: '500' },
});
