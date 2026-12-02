export type Palette = {
  bg: string; surface: string; surfaceLow: string; surfaceHigh: string;
  primary: string; onPrimary: string; primaryContainer: string; onPrimaryContainer: string;
  secondary: string; onSecondary: string; secondaryContainer: string; onSecondaryContainer: string;
  error: string; errorContainer: string; onErrorContainer: string;
  warning: string; text: string; textVariant: string; outline: string; outlineVariant: string;
  shadow: string;
};

export const light: Palette = {
  bg: '#FCF8FF', surface: '#FFFFFF', surfaceLow: '#F6F2FE', surfaceHigh: '#EAE6F3',
  primary: '#2A14B4', onPrimary: '#FFFFFF', primaryContainer: '#4338CA', onPrimaryContainer: '#C1BEFF',
  secondary: '#006A61', onSecondary: '#FFFFFF', secondaryContainer: '#86F2E4', onSecondaryContainer: '#006F66',
  error: '#BA1A1A', errorContainer: '#FFDAD6', onErrorContainer: '#93000A',
  warning: '#9A3412', text: '#1B1B23', textVariant: '#464554',
  outline: '#777586', outlineVariant: '#C7C4D7', shadow: '#1B1B23',
};

export const dark: Palette = {
  bg: '#13121B', surface: '#1B1B23', surfaceLow: '#1F1F27', surfaceHigh: '#2A2932',
  primary: '#C3C0FF', onPrimary: '#1F00A4', primaryContainer: '#4338CA', onPrimaryContainer: '#C1BEFF',
  secondary: '#6BD8CB', onSecondary: '#003732', secondaryContainer: '#29A195', onSecondaryContainer: '#001D1A',
  error: '#FFB4AB', errorContainer: '#93000A', onErrorContainer: '#FFDAD6',
  warning: '#FFB597', text: '#E4E1ED', textVariant: '#C7C4D7',
  outline: '#918FA0', outlineVariant: '#464554', shadow: '#000000',
};

export const radius = { sm: 6, md: 12, lg: 16, xl: 24, full: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const font = { display: 28, h1: 22, h2: 19, h3: 16, body: 14, small: 12, tiny: 11 };
