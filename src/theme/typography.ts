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

// Typography scale from the web store (16px base, system font stack).
export const BRAND_TEXT = {
  xs: 12,
  sm: 13,
  body: 14,
  base: 15,
  md: 16,
  lg: 18,
  title: 22,
  hero: 28,
} as const;

export type TextSize = keyof typeof BRAND_TEXT;
