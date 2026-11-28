import Constants from 'expo-constants';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/components/theme';
import { Section } from '@/components/ui';
import { t } from '@/i18n';

export default function SettingsScreen() {
  const p = usePalette();
  return (
    <ScrollView style={{ backgroundColor: p.bg }} contentContainerStyle={s.content}>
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
