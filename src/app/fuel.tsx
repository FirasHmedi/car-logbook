import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { confirmDelete } from '@/components/confirm';
import { DateField } from '@/components/DateField';
import { FormScreen } from '@/components/FormScreen';
import { usePalette } from '@/components/theme';
import { Toggle } from '@/components/Toggle';
import { Button, Field, Input } from '@/components/ui';
import { useStore } from '@/data/store';
import { useVehicle } from '@/data/useVehicle';
import { currency, locale, t } from '@/i18n';
import { formatDistance } from '@/i18n/labels';
import { dayFromDate } from '@/lib/dates';
import { formatDay, numberToInput, parseDecimal } from '@/lib/format';
import { distanceUnit } from '@/lib/units';

export default function FuelScreen() {
  const p = usePalette();
  const params = useLocalSearchParams<{ vehicleId: string; id?: string }>();
  const vehicleId = Number(params.vehicleId);
  const store = useStore();
  const data = useVehicle(vehicleId);
  const existing = params.id ? store.fuel.find((e) => e.id === Number(params.id)) : undefined;
  const today = dayFromDate(new Date());

  const [date, setDate] = useState(existing?.date ?? today);
  const [mileage, setMileage] = useState(numberToInput(existing?.mileage ?? null, locale, 0));
  const [litres, setLitres] = useState(numberToInput(existing?.litres ?? null, locale));
  const [cost, setCost] = useState(numberToInput(existing?.cost ?? null, locale));
  const [full, setFull] = useState(existing?.full ?? true);
  const [errors, setErrors] = useState<{ mileage?: string; litres?: string; cost?: string }>({});
  const [saving, setSaving] = useState(false);

  if (!data) return null;
  const units = data.vehicle.units;

  async function save() {
    const next: typeof errors = {};
    const km = parseDecimal(mileage);
    if (mileage.trim() === '') next.mileage = t('errorMileage');
    else if (Number.isNaN(km) || km < 0) next.mileage = t('errorNumber');
    const l = parseDecimal(litres);
    if (litres.trim() === '') next.litres = t('errorLitres');
    else if (Number.isNaN(l) || l <= 0) next.litres = t('errorNumber');
    const price = cost.trim() === '' ? null : parseDecimal(cost);
    if (price !== null && (Number.isNaN(price) || price < 0)) next.cost = t('errorNumber');
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setSaving(true);
    const input = { vehicleId, date, mileage: Math.round(km), litres: l, cost: price, full };
    try {
      if (existing) await store.updateFuel(existing.id, input);
      else await store.addFuel(input);
      router.back();
    } finally {
      setSaving(false);
    }
  }

  function remove() {
    if (!existing) return;
    confirmDelete(t('deleteEntry'), t('deleteEntryBody', { what: t('fillUp'), date: formatDay(existing.date, locale) }), async () => {
      await store.deleteFuel(existing.id);
      router.back();
    });
  }

  return (
    <FormScreen>
      <Stack.Screen options={{ title: existing ? t('editFuel') : t('newFuel') }} />
      <Text style={[s.vehicle, { color: p.muted }]}>{data.vehicle.name}</Text>
      <Field label={t('date')}>
        <DateField value={date} max={today} onChange={setDate} />
      </Field>
      <Field
        label={t('entryMileage', { unit: distanceUnit(units) })}
        error={errors.mileage}
        hint={t('currentMileageHint', { value: formatDistance(data.mileage, units) })}
      >
        <Input
          testID="fuel-mileage"
          value={mileage}
          onChangeText={setMileage}
          placeholder={numberToInput(data.mileage, locale, 0)}
          keyboardType="number-pad"
          maxLength={9}
        />
      </Field>
      <Field label={t('litres')} error={errors.litres}>
        <Input
          testID="fuel-litres"
          value={litres}
          onChangeText={setLitres}
          placeholder={t('litresPlaceholder')}
          keyboardType="decimal-pad"
        />
      </Field>
      <Field label={t('fuelCost', { currency })} error={errors.cost}>
        <Input testID="fuel-cost" value={cost} onChangeText={setCost} placeholder={t('fuelCostPlaceholder')} keyboardType="decimal-pad" />
      </Field>
      <Toggle testID="fuel-full" label={t('fullTank')} hint={t('fullTankHint')} value={full} onChange={setFull} />
      <View style={s.actions}>
        <Button testID="save" label={t('save')} icon="check" onPress={save} disabled={saving} />
        {existing ? <Button label={t('delete')} icon="delete-outline" variant="danger" onPress={remove} /> : null}
      </View>
    </FormScreen>
  );
}

const s = StyleSheet.create({
  vehicle: { fontSize: 15, marginBottom: 12 },
  actions: { gap: 12 },
});
