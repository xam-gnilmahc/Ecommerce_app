import React from 'react';
import { StyleProp, StyleSheet, Text, TextStyle } from 'react-native';
import { BRAND, BRAND_TEXT } from '../../theme';
import { formatCurrency } from '../../utils/format';

type Props = {
  value: unknown;
  variant?: 'default' | 'small' | 'large' | 'total';
  style?: StyleProp<TextStyle>;
};

export const PriceTag = ({ value, variant = 'default', style }: Props) => (
  <Text style={[styles.base, styles[variant], style]}>
    {formatCurrency(value)}
  </Text>
);

const styles = StyleSheet.create({
  base: { color: BRAND.ink },
  default: { fontSize: BRAND_TEXT.base, fontWeight: '500' },
  small: { fontSize: BRAND_TEXT.sm, color: BRAND.muted, fontWeight: '400' },
  large: { fontSize: 22, fontWeight: '600' },
  total: { fontSize: 18, fontWeight: '600' },
});
