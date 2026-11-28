import { MaterialIcons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { StatusBadge } from '@/components/StatusBadge';
import { SERVICE_ICONS, usePalette } from '@/components/theme';
import { Button, IconButton, Section } from '@/components/ui';
import { useVehicle } from '@/data/useVehicle';
import { currency, locale, t } from '@/i18n';
import { formatDistance, nameOf, remainingFull, targetText } from '@/i18n/labels';
import { daysBetween } from '@/lib/dates';
import { formatDay, formatMoney } from '@/lib/format';
import { history, mileageIsStale } from '@/lib/logbook';

export default function VehicleScreen() {
  const p = usePalette();
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useVehicle(Number(id));

  if (!data) return <View style={{ flex: 1, backgroundColor: p.bg }} />;
  const { vehicle, mileage, mileageDate, due, today } = data;
  const vid = String(vehicle.id);
  const stale = mileageIsStale(mileageDate, today);
  const items = history(vehicle.id, data.services);

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <Stack.Screen
        options={{
          title: vehicle.name,
          headerRight: () => (
            <IconButton
              testID="edit-vehicle"
              icon="edit"
              label={t('editVehicle')}
              onPress={() => router.push({ pathname: '/vehicle/edit', params: { id: vid } })}
            />
          ),
        }}
      />
      <ScrollView contentContainerStyle={s.content}>
        <View style={[s.mileageCard, { backgroundColor: p.surface, borderColor: p.border }]}>
          <View style={s.flex}>
            <Text style={[s.bigValue, { color: p.text }]}>{formatDistance(mileage)}</Text>
            <Text style={[s.small, { color: stale ? p.soon : p.muted }]}>
              {stale
                ? t('mileageStale', { days: daysBetween(mileageDate, today) })
                : t('mileageUpdated', { date: formatDay(mileageDate, locale) })}
            </Text>
          </View>
          <Button
            testID="update-mileage"
            icon="speed"
            variant={stale ? 'primary' : 'secondary'}
            label={t('updateMileage')}
            onPress={() => router.push({ pathname: '/mileage', params: { vehicleId: vid } })}
          />
        </View>

        <View style={s.actions}>
          <Button
            testID="add-service"
            icon="build"
            label={t('addService')}
            onPress={() => router.push({ pathname: '/service', params: { vehicleId: vid } })}
          />
        </View>

        <Section title={t('nextDue')}>
          {due.length === 0 ? <Text style={[s.hint, s.pad, { color: p.muted }]}>{t('noReminders')}</Text> : null}
          {due.map(({ reminder, due: d }, i) => (
            <Pressable
              key={reminder.id}
              testID={`reminder-${reminder.id}`}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/reminder', params: { vehicleId: vid, id: String(reminder.id) } })}
              style={({ pressed }) => [
                s.item,
                { borderTopColor: p.border, borderTopWidth: i === 0 ? 0 : StyleSheet.hairlineWidth, opacity: pressed ? 0.6 : 1 },
              ]}
            >
              <MaterialIcons name={SERVICE_ICONS[reminder.type]} size={22} color={p.accent} />
              <View style={s.flex}>
                <Text style={[s.itemTitle, { color: p.text }]}>{nameOf(reminder)}</Text>
                <Text style={[s.small, { color: p.muted }]}>{targetText(d)}</Text>
                {remainingFull(d) ? <Text style={[s.small, { color: p.text }]}>{remainingFull(d)}</Text> : null}
              </View>
              <StatusBadge status={d.status} />
            </Pressable>
          ))}
          <View style={[s.sectionFooter, { borderTopColor: p.border }]}>
            <Button
              testID="add-reminder"
              icon="notifications-active"
              variant="secondary"
              label={t('addReminder')}
              onPress={() => router.push({ pathname: '/reminder', params: { vehicleId: vid } })}
            />
          </View>
        </Section>

        <Section title={t('historySection')}>
          {items.length === 0 ? <Text style={[s.hint, s.pad, { color: p.muted }]}>{t('noHistory')}</Text> : null}
          {items.map((e, i) => {
            const meta = [formatDay(e.date, locale), e.mileage !== null ? formatDistance(e.mileage) : null].filter(Boolean).join(' · ');
            return (
              <Pressable
                key={e.id}
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/service', params: { vehicleId: vid, id: String(e.id) } })}
                style={({ pressed }) => [
                  s.item,
                  { borderTopColor: p.border, borderTopWidth: i === 0 ? 0 : StyleSheet.hairlineWidth, opacity: pressed ? 0.6 : 1 },
                ]}
              >
                <MaterialIcons name={SERVICE_ICONS[e.type]} size={22} color={p.accent} />
                <View style={s.flex}>
                  <Text style={[s.itemTitle, { color: p.text }]}>{nameOf(e)}</Text>
                  <Text style={[s.small, { color: p.muted }]}>{meta}</Text>
                  {e.notes ? (
                    <Text style={[s.small, { color: p.muted }]} numberOfLines={2}>
                      {e.notes}
                    </Text>
                  ) : null}
                </View>
                {e.cost !== null ? <Text style={[s.amount, { color: p.text }]}>{formatMoney(e.cost, locale, currency)}</Text> : null}
              </Pressable>
            );
          })}
        </Section>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  content: { padding: 16, paddingBottom: 48 },
  flex: { flex: 1, gap: 2 },
  mileageCard: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 12, marginBottom: 12 },
  bigValue: { fontSize: 28, fontWeight: '700' },
  actions: { gap: 10, marginBottom: 20 },
  small: { fontSize: 13, lineHeight: 18 },
  hint: { fontSize: 15, lineHeight: 21, marginVertical: 12 },
  pad: { paddingHorizontal: 14 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  itemTitle: { fontSize: 16, fontWeight: '600' },
  amount: { fontSize: 15, fontWeight: '600' },
  sectionFooter: { padding: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
