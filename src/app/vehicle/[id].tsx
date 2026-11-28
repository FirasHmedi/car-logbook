import { MaterialIcons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { StatusBadge } from '@/components/StatusBadge';
import { FUEL_ICON, SERVICE_ICONS, usePalette } from '@/components/theme';
import { Button, IconButton, Section } from '@/components/ui';
import { useVehicle } from '@/data/useVehicle';
import { currency, locale, t } from '@/i18n';
import { formatDistance, nameOf, remainingFull, targetText } from '@/i18n/labels';
import { daysBetween } from '@/lib/dates';
import { formatDay, formatFixed, formatMoney, formatNumber } from '@/lib/format';
import { fuelSegments, fuelSummary, pricePerLitre } from '@/lib/fuel';
import { history, mileageIsStale, yearlyCosts } from '@/lib/logbook';
import { consumptionUnit } from '@/lib/units';

export default function VehicleScreen() {
  const p = usePalette();
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useVehicle(Number(id));

  const stats = useMemo(() => {
    if (!data) return null;
    const segments = fuelSegments(data.fuel, data.vehicle.units);
    return {
      fuel: fuelSummary(data.fuel, data.vehicle.units),
      bySegment: new Map(segments.map((sg) => [sg.toId, sg.consumption])),
      years: yearlyCosts(data.services, data.fuel),
      items: history(data.vehicle.id, data.services, data.fuel),
    };
  }, [data]);

  if (!data || !stats) return <View style={{ flex: 1, backgroundColor: p.bg }} />;
  const { vehicle, mileage, mileageDate, due, today } = data;
  const units = vehicle.units;
  const vid = String(vehicle.id);
  const money = (v: number) => formatMoney(v, locale, currency);
  const cons = (v: number) => `${formatFixed(v, locale, 1)}\u00a0${consumptionUnit(units)}`;
  const stale = mileageIsStale(mileageDate, today);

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
          <View style={s.mileageTop}>
            <View style={s.flex}>
              <Text style={[s.bigValue, { color: p.text }]}>{formatDistance(mileage, units)}</Text>
              <Text style={[s.small, { color: stale ? p.soon : p.muted }]}>
                {stale
                  ? t('mileageStale', { days: daysBetween(mileageDate, today) })
                  : t('mileageUpdated', { date: formatDay(mileageDate, locale) })}
                {vehicle.plate ? ` · ${vehicle.plate}` : ''}
              </Text>
            </View>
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
          <Button
            testID="add-fuel"
            icon={FUEL_ICON}
            variant="secondary"
            label={t('addFuel')}
            onPress={() => router.push({ pathname: '/fuel', params: { vehicleId: vid } })}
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
                <Text style={[s.small, { color: p.muted }]}>{targetText(d, units)}</Text>
                {remainingFull(d, units) ? <Text style={[s.small, { color: p.text }]}>{remainingFull(d, units)}</Text> : null}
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

        {stats.fuel.last ? (
          <Section title={t('fuelSection')}>
            <View style={s.statRow}>
              <Text style={[s.statLabel, { color: p.muted }]}>{t('lastConsumption')}</Text>
              <Text style={[s.statValue, { color: p.text }]}>{cons(stats.fuel.last.consumption)}</Text>
            </View>
            {stats.fuel.average !== null ? (
              <View style={[s.statRow, s.rule, { borderTopColor: p.border }]}>
                <Text style={[s.statLabel, { color: p.muted }]}>
                  {t('averageConsumption')} · {t('overDistance', { distance: formatDistance(stats.fuel.distance, units) })}
                </Text>
                <Text style={[s.statValue, { color: p.text }]}>{cons(stats.fuel.average)}</Text>
              </View>
            ) : null}
          </Section>
        ) : data.fuel.length > 0 ? (
          <Text style={[s.hint, { color: p.muted }]}>{t('fuelHint')}</Text>
        ) : null}

        {stats.years.length > 0 ? (
          <Section title={t('costs')}>
            {stats.years.map((y, i) => (
              <View key={y.year} style={[s.statRow, i > 0 ? [s.rule, { borderTopColor: p.border }] : null]}>
                <View style={s.flex}>
                  <Text style={[s.itemTitle, { color: p.text }]}>{y.year}</Text>
                  <Text style={[s.small, { color: p.muted }]}>
                    {[
                      y.services > 0 ? t('costServices', { amount: money(y.services) }) : null,
                      y.fuel > 0 ? t('costFuel', { amount: money(y.fuel) }) : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
                <Text style={[s.statValue, { color: p.text }]}>{money(y.total)}</Text>
              </View>
            ))}
          </Section>
        ) : null}

        <Section title={t('historySection')}>
          {stats.items.length === 0 ? <Text style={[s.hint, s.pad, { color: p.muted }]}>{t('noHistory')}</Text> : null}
          {stats.items.map((item, i) => {
            const border = { borderTopColor: p.border, borderTopWidth: i === 0 ? 0 : StyleSheet.hairlineWidth };
            if (item.kind === 'service') {
              const e = item.entry;
              const meta = [formatDay(e.date, locale), e.mileage !== null ? formatDistance(e.mileage, units) : null, e.garage || null]
                .filter(Boolean)
                .join(' · ');
              return (
                <Pressable
                  key={`s${e.id}`}
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/service', params: { vehicleId: vid, id: String(e.id) } })}
                  style={({ pressed }) => [s.item, border, { opacity: pressed ? 0.6 : 1 }]}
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
                  {e.cost !== null ? <Text style={[s.amount, { color: p.text }]}>{money(e.cost)}</Text> : null}
                </Pressable>
              );
            }
            const f = item.entry;
            const c = stats.bySegment.get(f.id);
            const ppl = pricePerLitre(f);
            const line = [
              `${formatNumber(f.litres, locale, 2)}\u00a0L`,
              ppl !== null ? t('perLitre', { price: formatMoney(ppl, locale, currency, 3) }) : null,
              c !== undefined ? cons(c) : null,
              f.full ? null : t('partialFill'),
            ]
              .filter(Boolean)
              .join(' · ');
            return (
              <Pressable
                key={`f${f.id}`}
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/fuel', params: { vehicleId: vid, id: String(f.id) } })}
                style={({ pressed }) => [s.item, border, { opacity: pressed ? 0.6 : 1 }]}
              >
                <MaterialIcons name={FUEL_ICON} size={22} color={p.muted} />
                <View style={s.flex}>
                  <Text style={[s.itemTitle, { color: p.text }]}>
                    {t('fillUp')} · {formatDistance(f.mileage, units)}
                  </Text>
                  <Text style={[s.small, { color: p.muted }]}>{formatDay(f.date, locale)}</Text>
                  <Text style={[s.small, { color: p.muted }]}>{line}</Text>
                </View>
                {f.cost !== null ? <Text style={[s.amount, { color: p.text }]}>{money(f.cost)}</Text> : null}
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
  mileageTop: { flexDirection: 'row', alignItems: 'center' },
  bigValue: { fontSize: 28, fontWeight: '700' },
  actions: { gap: 10, marginBottom: 20 },
  small: { fontSize: 13, lineHeight: 18 },
  hint: { fontSize: 15, lineHeight: 21, marginVertical: 12 },
  pad: { paddingHorizontal: 14 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  itemTitle: { fontSize: 16, fontWeight: '600' },
  amount: { fontSize: 15, fontWeight: '600' },
  sectionFooter: { padding: 12, borderTopWidth: StyleSheet.hairlineWidth },
  statRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rule: { borderTopWidth: StyleSheet.hairlineWidth },
  statLabel: { fontSize: 14, flexShrink: 1 },
  statValue: { fontSize: 16, fontWeight: '700' },
});
