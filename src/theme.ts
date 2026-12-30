import { I18nManager } from 'react-native';

export interface AppTheme {
  isDark: boolean;
  bg: string;
  card: string;
  cardMuted: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primarySoft: string;
  primaryText: string;
  needs: string;
  needsSoft: string;
  wants: string;
  wantsSoft: string;
  savings: string;
  savingsSoft: string;
  success: string;
  warning: string;
  danger: string;
  dangerSoft: string;
  tabBar: string;
  shadowColor: string;
}

export const LIGHT_THEME: AppTheme = {
  isDark: false,
  bg: '#F4F7F6',
  card: '#FFFFFF',
  cardMuted: '#EDF3F1',
  border: '#DCE5E2',
  text: '#0F2421',
  textMuted: '#5C736F',
  primary: '#0D3B38',
  primarySoft: '#E3EFEC',
  primaryText: '#FFFFFF',
  needs: '#3B9AE1',
  needsSoft: '#E8F4FD',
  wants: '#F0A830',
  wantsSoft: '#FEF5E4',
  savings: '#22B567',
  savingsSoft: '#E7F8EE',
  success: '#16A34A',
  warning: '#D97706',
  danger: '#DC2626',
  dangerSoft: '#FEECEC',
  tabBar: '#FFFFFF',
  shadowColor: '#0D3B38',
};

export const DARK_THEME: AppTheme = {
  isDark: true,
  bg: '#091716',
  card: '#102422',
  cardMuted: '#152F2C',
  border: '#20423E',
  text: '#EDF7F5',
  textMuted: '#92B0AB',
  primary: '#2DD4BF',
  primarySoft: '#133A36',
  primaryText: '#08201E',
  needs: '#52AEF0',
  needsSoft: '#112B3D',
  wants: '#F5B84B',
  wantsSoft: '#342913',
  savings: '#34D37C',
  savingsSoft: '#113322',
  success: '#34D37C',
  warning: '#FBBF24',
  danger: '#F87171',
  dangerSoft: '#3A1818',
  tabBar: '#0D1E1C',
  shadowColor: '#000000',
};

// Always renders RTL visually even before a native forceRTL restart,
// and avoids double-mirroring once native I18nManager.isRTL is enabled.
export const ROW_RTL = I18nManager.isRTL ? 'row' : 'row-reverse';
export const ALIGN_RTL = I18nManager.isRTL ? 'left' : 'right';
