// Raw palette. Screens should use the semantic BRAND tokens below.
export const COLORS = {
  primaryRedHex: '#DC3535',
  primaryOrangeHex: '#D17842',
  primaryBlackHex: '#0C0F14',
  primaryDarkGreyHex: '#141921',
  secondaryDarkGreyHex: '#21262E',
  primaryGreyHex: '#252A32',
  secondaryGreyHex: '#252A32',
  primaryLightGreyHex: '#52555A',
  secondaryLightGreyHex: '#AEAEAE',
  primaryWhiteHex: '#FFFFFF',
  primaryBlackRGBA: 'rgba(12,15,20,0.5)',
  secondaryBlackRGBA: 'rgba(0,0,0,0.7)',
} as const;

// UOM brand palette, from the web store: white ground, black ink, grey lines.
export const BRAND = {
  ink: '#000000',
  inkSoft: '#262626',
  muted: '#595959',
  background: '#FFFFFF',
  surface: '#FAFAFA',
  border: '#DFDFDF',
  borderStrong: '#000000',
  accent: '#000000',
  accentHover: '#262626',
  danger: '#8B0000',
  success: '#006400',
  warning: '#EE9441',
  onDark: '#FFFFFF',
  skeleton: '#E7E7E7',
} as const;

export type BrandColor = keyof typeof BRAND;
