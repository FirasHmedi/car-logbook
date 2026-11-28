import Constants from 'expo-constants';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/components/theme';
import { Button, Section } from '@/components/ui';
import { t } from '@/i18n';
import { pinWidget, widgetsAvailable } from '@/widget/update';

export default function SettingsScreen() {
  const p = usePalette();
  const [widgetMessage, setWidgetMessage] = useState<string | null>(null);

  async function addWidget() {
    setWidgetMessage(null);
    if (!(await pinWidget())) setWidgetMessage(t('widgetAddManual'));
  }

  return (
    <ScrollView style={{ backgroundColor: p.bg }} contentContainerStyle={s.content}>
      {widgetsAvailable ? (
        <Section title={t('widget')}>
          <View style={s.about}>
            <Text style={[s.small, { color: p.muted }]}>{t('widgetAddHint')}</Text>
            <Button testID="add-widget" icon="widgets" variant="secondary" label={t('widgetAdd')} onPress={addWidget} />
            {widgetMessage ? <Text style={[s.small, { color: p.text }]}>{widgetMessage}</Text> : null}
          </View>
        </Section>
      ) : null}

      <Section title={t('about')}>
        <View style={s.about}>
          <Text style={[s.body, { color: p.text }]}>{t('aboutBody')}</Text>
          <Text style={[s.small, { color: p.muted }]}>{t('sourceCode')}</Text>
          <Text style={[s.small, { color: p.muted }]}>{t('version', { version: Constants.expoConfig?.version ?? '1.0.0' })}</Text>
        </View>
      </Section>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  content: { padding: 16 },
  small: { fontSize: 13, lineHeight: 18 },
  body: { fontSize: 15, lineHeight: 22 },
  about: { padding: 14, gap: 8 },
});
