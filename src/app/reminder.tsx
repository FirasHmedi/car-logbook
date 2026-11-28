import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Chips } from '@/components/Chips';
import { confirmDelete } from '@/components/confirm';
import { DateField } from '@/components/DateField';
import { FormScreen } from '@/components/FormScreen';
import { SERVICE_ICONS, usePalette } from '@/components/theme';
import { Toggle } from '@/components/Toggle';
import { Button, Field, Input } from '@/components/ui';
import { notificationsAvailable, requestNotificationPermission } from '@/data/notifications';
import { useStore } from '@/data/store';
import { useVehicle } from '@/data/useVehicle';
import { locale, t } from '@/i18n';
import { nameOf, typeName } from '@/i18n/labels';
import { dayFromDate } from '@/lib/dates';
import { numberToInput, parseDecimal } from '@/lib/format';
import { SERVICE_TYPES, type ServiceType } from '@/lib/logbook';
import { distanceUnit } from '@/lib/units';

export default function ReminderScreen() {
  const p = usePalette();
  const params = useLocalSearchParams<{ vehicleId: string; id?: string }>();
  const vehicleId = Number(params.vehicleId);
  const store = useStore();
  const data = useVehicle(vehicleId);
  const existing = params.id ? store.reminders.find((r) => r.id === Number(params.id)) : undefined;
  const today = dayFromDate(new Date());

  const lastOf = (type: ServiceType) =>
    [...(data?.services ?? [])]
      .filter((s) => s.type === type && type !== 'other')
      .sort((a, b) => a.date.localeCompare(b.date))
      .pop();
  const initialLast = existing ? undefined : lastOf('oil');

  const [type, setType] = useState<ServiceType>(existing?.type ?? 'oil');
  const [label, setLabel] = useState(existing?.label ?? '');
  const [months, setMonths] = useState(numberToInput(existing?.everyMonths ?? null, locale, 0));
  const [distance, setDistance] = useState(numberToInput(existing?.everyDistance ?? null, locale, 0));
  const [lastDate, setLastDate] = useState(existing?.lastDate ?? initialLast?.date ?? today);
  const [lastMileage, setLastMileage] = useState(
    numberToInput(existing ? existing.lastMileage : (initialLast?.mileage ?? data?.mileage ?? null), locale, 0),
  );
  const [notify, setNotify] = useState(existing?.notify ?? false);
  const [errors, setErrors] = useState<{ label?: string; interval?: string; months?: string; distance?: string; lastMileage?: string }>({});
  const [notifyMessage, setNotifyMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!data) return null;
  const unit = distanceUnit(data.vehicle.units);

  function changeType(next: ServiceType) {
    setType(next);
    if (existing) return;
    const last = lastOf(next);
    setLastDate(last?.date ?? today);
    setLastMileage(numberToInput(last?.mileage ?? data?.mileage ?? null, locale, 0));
  }

  async function toggleNotify(on: boolean) {
    setNotifyMessage(null);
    if (!on) {
      setNotify(false);
      return;
    }
    if (months.trim() === '') {
      setNotifyMessage(t('notifyNeedsMonths'));
      return;
    }
    if (await requestNotificationPermission()) setNotify(true);
    else setNotifyMessage(t('notifyDenied'));
  }

  async function save() {
    const next: typeof errors = {};
    if (type === 'other' && !label.trim()) next.label = t('errorLabel');
    const m = months.trim() === '' ? null : parseDecimal(months);
    if (m !== null && (!Number.isInteger(m) || m <= 0)) next.months = t('errorNumber');
    const d = distance.trim() === '' ? null : parseDecimal(distance);
    if (d !== null && (Number.isNaN(d) || d <= 0)) next.distance = t('errorNumber');
    if (m === null && d === null) next.interval = t('errorInterval');
    const lm = lastMileage.trim() === '' ? null : parseDecimal(lastMileage);
    if (lm !== null && (Number.isNaN(lm) || lm < 0)) next.lastMileage = t('errorNumber');
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setSaving(true);
    const input = {
      vehicleId,
      type,
      label: type === 'other' ? label.trim() : '',
      everyMonths: m,
      everyDistance: d === null ? null : Math.round(d),
      lastDate,
      lastMileage: lm === null ? null : Math.round(lm),
      notify: notify && m !== null,
    };
    try {
      if (existing) await store.updateReminder(existing.id, input);
      else await store.addReminder(input);
      router.back();
    } finally {
      setSaving(false);
    }
  }

  function remove() {
    if (!existing) return;
    confirmDelete(t('deleteReminder'), nameOf(existing), async () => {
      await store.deleteReminder(existing.id);
      router.back();
    });
  }

  return (
    <FormScreen>
      <Stack.Screen options={{ title: existing ? t('editReminder') : t('newReminder') }} />
      <Text style={[s.vehicle, { color: p.muted }]}>{data.vehicle.name}</Text>
      <Field label={t('reminderFor')}>
        <Chips
          testPrefix="type"
          options={SERVICE_TYPES}
          value={type}
          onChange={changeType}
          label={typeName}
          icon={(v) => SERVICE_ICONS[v]}
        />
      </Field>
      {type === 'other' ? (
        <Field label={t('labelOther')} error={errors.label}>
          <Input testID="reminder-label" value={label} onChangeText={setLabel} placeholder={t('labelPlaceholder')} maxLength={40} />
        </Field>
      ) : null}
      <Field label={t('everyMonths')} error={errors.months}>
        <Input
          testID="reminder-months"
          value={months}
          onChangeText={setMonths}
          placeholder={t('everyMonthsPlaceholder')}
          keyboardType="number-pad"
          maxLength={3}
        />
      </Field>
      <Field label={t('everyDistance', { unit })} error={errors.distance}>
        <Input
          testID="reminder-distance"
          value={distance}
          onChangeText={setDistance}
          placeholder={t('everyDistancePlaceholder')}
          keyboardType="number-pad"
          maxLength={7}
        />
      </Field>
      <Text style={[s.hint, { color: errors.interval ? p.danger : p.muted }]}>{errors.interval ?? t('whicheverFirst')}</Text>
      <Field label={t('lastDone')}>
        <DateField value={lastDate} max={today} onChange={setLastDate} />
      </Field>
      <Field label={t('lastMileage', { unit })} error={errors.lastMileage} hint={t('lastDoneHint')}>
        <Input testID="reminder-last-mileage" value={lastMileage} onChangeText={setLastMileage} keyboardType="number-pad" maxLength={9} />
      </Field>
      {notificationsAvailable ? (
        <>
          <Toggle testID="reminder-notify" label={t('notifyLabel')} hint={t('notifyHint')} value={notify} onChange={toggleNotify} />
          {notifyMessage ? <Text style={[s.hint, s.message, { color: p.danger }]}>{notifyMessage}</Text> : null}
        </>
      ) : null}
      <View style={s.actions}>
        <Button testID="save" label={t('save')} icon="check" onPress={save} disabled={saving} />
        {existing ? <Button label={t('delete')} icon="delete-outline" variant="danger" onPress={remove} /> : null}
      </View>
    </FormScreen>
  );
}

const s = StyleSheet.create({
  vehicle: { fontSize: 15, marginBottom: 12 },
  hint: { fontSize: 13, lineHeight: 18, marginTop: -10, marginBottom: 18 },
  message: { marginTop: -8 },
  actions: { gap: 12 },
});
