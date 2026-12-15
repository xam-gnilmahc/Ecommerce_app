import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BRAND, BRAND_TEXT, FONT } from '../../theme';

type Props = {
  title: string;
  count?: number;
  right?: React.ReactNode;
};

export const SectionHeader = ({ title, count, right }: Props) => (
  <View style={styles.row}>
    <Text style={styles.title}>{title}</Text>
    {right ??
      (count !== undefined ? <Text style={styles.count}>{count}</Text> : null)}
  </View>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    paddingBottom: 4,
  },
  title: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: BRAND.ink,
  },
  count: { fontFamily: FONT, fontSize: BRAND_TEXT.xs, color: BRAND.muted },
});
