import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BRAND, FONT } from '../../theme';
import { statusBg, statusColor, statusSlug } from '../../utils/orderStatus';

type Props = {
  status?: string;
  style?: StyleProp<ViewStyle>;
};

export const OrderStatusBadge = ({ status, style }: Props) => {
  const slug = statusSlug(status);

  return (
    <View style={[styles.badge, { backgroundColor: statusBg(slug) }, style]}>
      <Text style={[styles.text, { color: statusColor(slug) }]}>{status}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: BRAND.border,
  },
  text: {
    fontFamily: FONT, fontSize: 10,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
});
