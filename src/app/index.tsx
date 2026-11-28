import { MaterialIcons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StatusBadge } from '@/components/StatusBadge';
import { usePalette } from '@/components/theme';
import { Button, IconButton } from '@/components/ui';
import { useStore } from '@/data/store';
import { t } from '@/i18n';
import { formatDistance, nameOf, remainingText } from '@/i18n/labels';
import { dayFromDate } from '@/lib/dates';
import { currentMileage } from '@/lib/logbook';
import { dueList } from '@/lib/reminders';

export default function VehiclesScreen() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { vehicles, services, fuel, reminders, ready, persistent } = useStore();
  const today = dayFromDate(new Date());

  return (
    <View style={[s.screen, { backgroundColor: p.bg }]}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton testID="settings" icon="settings" label={t('settings')} onPress={() => router.push('/settings')} />
          ),
        }}
      />
      {!persistent ? <Text style={[s.banner, { backgroundColor: p.warnBg, color: p.text }]}>{t('webPreview')}</Text> : null}
      <FlatList
        data={vehicles}
        keyExtractor={(v) => String(v.id)}
        contentContainerStyle={[s.list, { paddingBottom: insets.bottom + 96 }]}
        ListEmptyComponent={
          ready ? (
            <View style={s.empty}>
              <MaterialIcons name="directions-car" size={48} color={p.muted} />
              <Text style={[s.emptyTitle, { color: p.text }]}>{t('noVehicles')}</Text>
              <Text style={[s.emptyText, { color: p.muted }]}>{t('noVehiclesHint')}</Text>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => {
          const mileage = currentMileage(item, services, fuel).mileage;
          const next = dueList(
            reminders.filter((r) => r.vehicleId === item.id),
            services,
            mileage,
            today,
            item.units,
          )[0];
          return (
            <Pressable
              accessibilityRole="button"
              testID={`vehicle-${item.id}`}
              onPress={() => router.push({ pathname: '/vehicle/[id]', params: { id: String(item.id) } })}
              style={({ pressed }) => [s.row, { backgroundColor: p.surface, borderColor: p.border, opacity: pressed ? 0.7 : 1 }]}
            >
              <View style={[s.icon, { backgroundColor: p.bg }]}>
                <MaterialIcons name="directions-car" size={24} color={p.accent} />
              </View>
              <View style={s.rowText}>
                <Text style={[s.name, { color: p.text }]} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={[s.meta, { color: p.muted }]} numberOfLines={1}>
                  {formatDistance(mileage, item.units)}
                  {item.plate ? ` · ${item.plate}` : ''}
                </Text>
                {next ? (
                  <View style={s.nextRow}>
                    <Text style={[s.next, { color: p.text }]} numberOfLines={2}>
                      {nameOf(next.reminder)} · {remainingText(next.due, item.units)}
                    </Text>
                    <StatusBadge status={next.due.status} />
                  </View>
                ) : null}
              </View>
              <MaterialIcons name="chevron-right" size={24} color={p.muted} />
            </Pressable>
          );
        }}
      />
      <View style={[s.fab, { bottom: insets.bottom + 16 }]}>
        <Button testID="add-vehicle" icon="add" label={t('addVehicle')} onPress={() => router.push('/vehicle/edit')} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  banner: { paddingHorizontal: 16, paddingVertical: 8, fontSize: 13 },
  list: { padding: 16, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 12, borderWidth: 1 },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, gap: 2 },
  name: { fontSize: 17, fontWeight: '600' },
  meta: { fontSize: 14 },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  next: { flexShrink: 1, fontSize: 14, fontWeight: '500' },
  empty: { alignItems: 'center', paddingTop: 64, paddingHorizontal: 24, gap: 10 },
  emptyTitle: { fontSize: 20, fontWeight: '700' },
  emptyText: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
  fab: { position: 'absolute', left: 16, right: 16 },
});
