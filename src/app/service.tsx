import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Chips } from '@/components/Chips';
import { confirmDelete } from '@/components/confirm';
import { DateField } from '@/components/DateField';
import { FormScreen } from '@/components/FormScreen';
import { SERVICE_ICONS, usePalette } from '@/components/theme';
import { Button, Field, Input } from '@/components/ui';
import { useStore } from '@/data/store';
import { useVehicle } from '@/data/useVehicle';
import { currency, locale, t } from '@/i18n';
import { formatDistance, nameOf, typeName } from '@/i18n/labels';
import { dayFromDate } from '@/lib/dates';
import { formatDay, numberToInput, parseDecimal } from '@/lib/format';
import { SERVICE_TYPES, type ServiceType } from '@/lib/logbook';
import { distanceUnit } from '@/lib/units';

export default function ServiceScreen() {
  const p = usePalette();
  const params = useLocalSearchParams<{ vehicleId: string; id?: string }>();
  const vehicleId = Number(params.vehicleId);
  const store = useStore();
  const data = useVehicle(vehicleId);
  const existing = params.id ? store.services.find((e) => e.id === Number(params.id)) : undefined;
  const today = dayFromDate(new Date());

  const [type, setType] = useState<ServiceType>(existing?.type ?? 'oil');
  const [label, setLabel] = useState(existing?.label ?? '');
  const [date, setDate] = useState(existing?.date ?? today);
  const [mileage, setMileage] = useState(numberToInput(existing ? existing.mileage : (data?.mileage ?? null), locale, 0));
  const [cost, setCost] = useState(numberToInput(existing?.cost ?? null, locale));
  const [garage, setGarage] = useState(existing?.garage ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [errors, setErrors] = useState<{ label?: string; mileage?: string; cost?: string }>({});
  const [saving, setSaving] = useState(false);

  if (!data) return null;
  const units = data.vehicle.units;

  async function save() {
    const next: typeof errors = {};
    if (type === 'other' && !label.trim()) next.label = t('errorLabel');
    const km = mileage.trim() === '' ? null : parseDecimal(mileage);
    if (km !== null && (Number.isNaN(km) || km < 0)) next.mileage = t('errorNumber');
    const price = cost.trim() === '' ? null : parseDecimal(cost);
    if (price !== null && (Number.isNaN(price) || price < 0)) next.cost = t('errorNumber');
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setSaving(true);
    const input = {
      vehicleId,
      type,
      label: type === 'other' ? label.trim() : '',
      date,
      mileage: km === null ? null : Math.round(km),
      cost: price,
      garage: garage.trim(),
      notes: notes.trim(),
    };
    try {
      if (existing) await store.updateService(existing.id, input);
      else await store.addService(input);
      router.back();
    } finally {
      setSaving(false);
    }
  }

  function remove() {
    if (!existing) return;
    confirmDelete(t('deleteEntry'), t('deleteEntryBody', { what: nameOf(existing), date: formatDay(existing.date, locale) }), async () => {
      await store.deleteService(existing.id);
      router.back();
    });
  }

  return (
    <FormScreen>
      <Stack.Screen options={{ title: existing ? t('editService') : t('newService') }} />
      <Text style={[s.vehicle, { color: p.muted }]}>{data.vehicle.name}</Text>
      <Field label={t('serviceType')}>
        <Chips testPrefix="type" options={SERVICE_TYPES} value={type} onChange={setType} label={typeName} icon={(v) => SERVICE_ICONS[v]} />
      </Field>
      {type === 'other' ? (
        <Field label={t('labelOther')} error={errors.label}>
          <Input testID="service-label" value={label} onChangeText={setLabel} placeholder={t('labelPlaceholder')} maxLength={40} />
        </Field>
      ) : null}
      <Field label={t('date')}>
        <DateField value={date} max={today} onChange={setDate} />
      </Field>
      <Field
        label={t('entryMileage', { unit: distanceUnit(units) })}
        error={errors.mileage}
        hint={t('currentMileageHint', { value: formatDistance(data.mileage, units) })}
      >
        <Input testID="service-mileage" value={mileage} onChangeText={setMileage} keyboardType="number-pad" maxLength={9} />
      </Field>
      <Field label={t('cost', { currency })} error={errors.cost}>
        <Input testID="service-cost" value={cost} onChangeText={setCost} placeholder={t('costPlaceholder')} keyboardType="decimal-pad" />
      </Field>
      <Field label={t('garage')}>
        <Input testID="service-garage" value={garage} onChangeText={setGarage} placeholder={t('garagePlaceholder')} maxLength={60} />
      </Field>
      <Field label={t('notes')}>
        <Input
          testID="service-notes"
          value={notes}
          onChangeText={setNotes}
          placeholder={t('notesPlaceholder')}
          multiline
          maxLength={500}
          style={s.notes}
        />
      </Field>
      <View style={s.actions}>
        <Button testID="save" label={t('save')} icon="check" onPress={save} disabled={saving} />
        {existing ? <Button label={t('delete')} icon="delete-outline" variant="danger" onPress={remove} /> : null}
      </View>
    </FormScreen>
  );
}

const s = StyleSheet.create({
  vehicle: { fontSize: 15, marginBottom: 12 },
  notes: { minHeight: 88, paddingTop: 12, textAlignVertical: 'top' },
  actions: { gap: 12, marginTop: 8 },
});
