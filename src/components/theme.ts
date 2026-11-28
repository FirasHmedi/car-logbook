import { useColorScheme } from 'react-native';

export interface Palette {
  bg: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  accentText: string;
  accentSoft: string;
  danger: string;
  warnBg: string;
  soon: string;
  soonBg: string;
  overdueBg: string;
  okBg: string;
}

const light: Palette = {
  bg: '#F6F7F5',
  surface: '#FFFFFF',
  text: '#16201B',
  muted: '#5B6660',
  border: '#DCE1DD',
  accent: '#1F6F50',
  accentText: '#FFFFFF',
  accentSoft: '#A9CDBD',
  danger: '#B3261E',
  warnBg: '#FCEFD9',
  soon: '#8A5300',
  soonBg: '#FCEFD9',
  overdueBg: '#FBE4E2',
  okBg: '#E3F1EA',
};

const dark: Palette = {
  bg: '#101412',
  surface: '#1A201D',
  text: '#E8EDEA',
  muted: '#A2ADA7',
  border: '#2E3632',
  accent: '#6CC29A',
  accentText: '#0B1510',
  accentSoft: '#335B49',
  danger: '#F2B8B5',
  warnBg: '#3A2E17',
  soon: '#F2C46D',
  soonBg: '#3A2E17',
  overdueBg: '#43201E',
  okBg: '#1E3329',
};

export const palettes = { light, dark };

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}

export const SERVICE_ICONS = {
  oil: 'oil-barrel',
  tyres: 'tire-repair',
  brakes: 'album',
  inspection: 'fact-check',
  battery: 'battery-charging-full',
  other: 'build',
} as const;

export const FUEL_ICON = 'local-gas-station' as const;
