import { StyleSheet, Text, View } from 'react-native';

import { t } from '@/i18n';
import type { DueStatus } from '@/lib/reminders';

import { usePalette } from './theme';

export function StatusBadge({ status }: { status: DueStatus }) {
  const p = usePalette();
  const color = { ok: p.accent, soon: p.soon, overdue: p.danger }[status];
  const bg = { ok: p.okBg, soon: p.soonBg, overdue: p.overdueBg }[status];
  return (
    <View style={[s.badge, { backgroundColor: bg }]}>
      <Text style={[s.text, { color }]}>{t(`status_${status}`)}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  badge: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  text: { fontSize: 12, fontWeight: '700' },
});
