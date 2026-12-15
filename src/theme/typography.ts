export const FONTFAMILY = {
  poppins_black: 'Poppins-Black',
  poppins_bold: 'Poppins-Bold',
  poppins_extrabold: 'Poppins-ExtraBold',
  poppins_extralight: 'Poppins-ExtraLight',
  poppins_light: 'Poppins-Light',
  poppins_medium: 'Poppins-Medium',
  poppins_regular: 'Poppins-Regular',
  poppins_semibold: 'Poppins-SemiBold',
  poppins_thin: 'Poppins-Thin',
} as const;

export const FONTSIZE = {
  size_8: 8,
  size_10: 10,
  size_12: 12,
  size_14: 14,
  size_16: 16,
  size_18: 18,
  size_20: 20,
  size_24: 24,
  size_28: 28,
  size_30: 30,
} as const;

// The store's typeface, used at weight 400 everywhere (Helvetica Now Text).
// React Native takes a single family name — no CSS fallback stack — so the
// .otf must be bundled for this to render:
//   Android: android/app/src/main/assets/fonts/helvetica-now-text.otf
//   iOS:     add the file in Xcode + list it under UIAppFonts in Info.plist
// Until the file is present the system font is used, with no crash.
export const FONT = 'Helvetica Now Text';

// Size scale copied from the store (16px root): 10, 12, 13, 14, 16, 18, 24, 32.
// The store has no 15/22/28, so those keys were moved onto the real steps.
export const BRAND_TEXT = {
  xs: 12,
  sm: 13,
  body: 14,
  base: 16,
  md: 16,
  lg: 18,
  title: 24,
  hero: 32,
} as const;

export type TextSize = keyof typeof BRAND_TEXT;
