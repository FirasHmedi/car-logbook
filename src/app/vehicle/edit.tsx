import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Chips } from '@/components/Chips';
import { confirmDelete } from '@/components/confirm';
import { FormScreen } from '@/components/FormScreen';
import { Button, Field, Input } from '@/components/ui';
import { useStore } from '@/data/store';
import { locale, t } from '@/i18n';
import { dayFromDate } from '@/lib/dates';
import { numberToInput, parseDecimal } from '@/lib/format';
import { distanceUnit, UNIT_SYSTEMS, type UnitSystem } from '@/lib/units';

export default function VehicleEditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const store = useStore();
  const existing = id ? store.vehicles.find((v) => v.id === Number(id)) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [plate, setPlate] = useState(existing?.plate ?? '');
  const [units, setUnits] = useState<UnitSystem>(
    existing?.units ?? (locale.endsWith('-US') ? 'mi_us' : locale.endsWith('-GB') ? 'mi_uk' : 'km'),
  );
  const [mileage, setMileage] = useState(numberToInput(existing?.mileage ?? null, locale, 0));
  const [errors, setErrors] = useState<{ name?: string; mileage?: string }>({});
  const [saving, setSaving] = useState(false);

  async function save() {
    const next: typeof errors = {};
    if (!name.trim()) next.name = t('errorName');
    const km = parseDecimal(mileage);
    if (mileage.trim() === '') next.mileage = t('errorMileage');
    else if (Number.isNaN(km) || km < 0) next.mileage = t('errorNumber');
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setSaving(true);
    const today = dayFromDate(new Date());
    const changedMileage = !existing || existing.mileage !== km;
    const input = {
      name: name.trim(),
      plate: plate.trim() || null,
      units,
      mileage: Math.round(km),
      mileageDate: changedMileage ? today : existing.mileageDate,
    };
    try {
      if (existing) {
        await store.updateVehicle(existing.id, input);
        router.back();
      } else {
        const newId = await store.addVehicle(input);
        router.replace({ pathname: '/vehicle/[id]', params: { id: String(newId) } });
      }
    } finally {
      setSaving(false);
    }
  }

  function remove() {
    if (!existing) return;
    confirmDelete(t('deleteVehicle'), t('deleteVehicleBody'), async () => {
      await store.deleteVehicle(existing.id);
      router.dismissTo('/');
    });
  }

  return (
    <FormScreen>
      <Stack.Screen options={{ title: existing ? t('editVehicle') : t('newVehicle') }} />
      <Field label={t('name')} error={errors.name}>
        <Input
          testID="vehicle-name"
          value={name}
          onChangeText={setName}
          placeholder={t('namePlaceholder')}
          maxLength={40}
          autoFocus={!existing}
        />
      </Field>
      <Field label={t('plate')}>
        <Input
          testID="vehicle-plate"
          value={plate}
          onChangeText={setPlate}
          placeholder={t('platePlaceholder')}
          maxLength={16}
          autoCapitalize="characters"
        />
      </Field>
      <Field label={t('units')}>
        <Chips testPrefix="units" options={UNIT_SYSTEMS} value={units} onChange={setUnits} label={(u) => t(`units_${u}`)} />
      </Field>
      <Field label={t('currentMileage', { unit: distanceUnit(units) })} error={errors.mileage}>
        <Input testID="vehicle-mileage" value={mileage} onChangeText={setMileage} placeholder="0" keyboardType="number-pad" maxLength={9} />
      </Field>
      <View style={s.actions}>
        <Button testID="save" label={t('save')} icon="check" onPress={save} disabled={saving} />
        {existing ? <Button label={t('delete')} icon="delete-outline" variant="danger" onPress={remove} /> : null}
      </View>
    </FormScreen>
  );
}

const s = StyleSheet.create({
  actions: { gap: 12, marginTop: 8 },
});
