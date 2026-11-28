import { FlexWidget, TextWidget } from 'react-native-android-widget';

import { palettes } from '@/components/theme';
import { t } from '@/i18n';
import { nameOf, remainingText } from '@/i18n/labels';
import { vehicleLink, type WidgetRow } from '@/lib/widget';

export const WIDGET_NAME = 'NextService';

type Hex = `#${string}`;

/** Home-screen widget: the next maintenance item of each vehicle; a tap opens the vehicle. */
export function NextServiceWidget({ rows, theme }: { rows: WidgetRow[]; theme: 'light' | 'dark' }) {
  const p = palettes[theme];
  const c = (v: string) => v as Hex;
  const statusColor = { ok: p.accent, soon: p.soon, overdue: p.danger } as const;
  const statusBg = { ok: p.okBg, soon: p.soonBg, overdue: p.overdueBg } as const;
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        flexDirection: 'column',
        backgroundColor: c(p.surface),
        borderRadius: 20,
        paddingHorizontal: 14,
        paddingVertical: 10,
      }}
    >
      <TextWidget text={t('widgetTitle')} style={{ fontSize: 14, fontWeight: '700', color: c(p.accent) }} />
      {rows.length === 0 ? (
        <TextWidget text={t('widgetNoVehicles')} style={{ fontSize: 14, color: c(p.muted), marginTop: 8 }} />
      ) : (
        rows.map((row) => (
          <FlexWidget
            key={row.vehicleId}
            clickAction="OPEN_URI"
            clickActionData={{ uri: vehicleLink(row.vehicleId) }}
            style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', marginTop: 8 }}
          >
            <FlexWidget style={{ flex: 1, flexDirection: 'column' }}>
              <TextWidget text={row.name} maxLines={1} truncate="END" style={{ fontSize: 15, fontWeight: '600', color: c(p.text) }} />
              <TextWidget
                text={row.next ? `${nameOf(row.next.reminder)} · ${remainingText(row.next.due, row.units)}` : t('widgetNoReminder')}
                maxLines={1}
                truncate="END"
                style={{ fontSize: 13, color: c(p.muted) }}
              />
            </FlexWidget>
            {row.next ? (
              <FlexWidget
                style={{
                  borderRadius: 12,
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  marginLeft: 8,
                  backgroundColor: c(statusBg[row.next.due.status]),
                }}
              >
                <TextWidget
                  text={t(`status_${row.next.due.status}`)}
                  style={{ fontSize: 12, fontWeight: '700', color: c(statusColor[row.next.due.status]) }}
                />
              </FlexWidget>
            ) : null}
          </FlexWidget>
        ))
      )}
    </FlexWidget>
  );
}
