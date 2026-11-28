import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FormScreen } from '@/components/FormScreen';
import { usePalette } from '@/components/theme';
import { Button, Field, Input } from '@/components/ui';
import { useStore } from '@/data/store';
import { useVehicle } from '@/data/useVehicle';
import { locale, t } from '@/i18n';
import { formatDistance } from '@/i18n/labels';
import { dayFromDate } from '@/lib/dates';
import { formatDay, parseDecimal } from '@/lib/format';
import { distanceUnit } from '@/lib/units';

export default function MileageScreen() {
  const p = usePalette();
  const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
  const store = useStore();
  const data = useVehicle(Number(vehicleId));
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!data) return null;
  const units = data.vehicle.units;
  // The highest mileage of a logged entry: the dashboard cannot show less.
  const entriesMax = Math.max(0, ...data.services.map((s) => s.mileage ?? 0), ...data.fuel.map((f) => f.mileage));

  async function save() {
    const km = parseDecimal(value);
    if (value.trim() === '') return setError(t('errorMileage'));
    if (Number.isNaN(km) || km < 0) return setError(t('errorNumber'));
    if (km < entriesMax) return setError(t('errorMileageLower', { value: formatDistance(entriesMax, units) }));
    setSaving(true);
    try {
      await store.setMileage(data!.vehicle.id, Math.round(km), dayFromDate(new Date()));
      router.back();
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormScreen>
      <Text style={[s.vehicle, { color: p.muted }]}>{data.vehicle.name}</Text>
      <Field
        label={t('mileageToday', { unit: distanceUnit(units) })}
        error={error}
        hint={t('lastKnown', { value: formatDistance(data.mileage, units), date: formatDay(data.mileageDate, locale) })}
      >
        <Input
          testID="mileage-value"
          value={value}
          onChangeText={(v) => {
            setValue(v);
            setError(null);
          }}
          keyboardType="number-pad"
          maxLength={9}
          autoFocus
          onSubmitEditing={save}
        />
      </Field>
      <View style={s.actions}>
        <Button testID="save" label={t('save')} icon="check" onPress={save} disabled={saving} />
      </View>
    </FormScreen>
  );
}

const s = StyleSheet.create({
  vehicle: { fontSize: 15, marginBottom: 12 },
  actions: { gap: 12 },
});
