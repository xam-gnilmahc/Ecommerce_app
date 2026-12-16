import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BRAND, BRAND_TEXT, FONT } from '../../theme';

type Props = {
  title: string;
  count?: number | string;
  right?: React.ReactNode;
};

// header for tab screens: title on the left, optional count badge and right action
export const ScreenHeader = ({ title, count, right }: Props) => (
  <View style={styles.header}>
    <View style={styles.headerLeft}>
      <Text style={styles.headerTitle}>{title}</Text>
      {count !== undefined && (
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{count}</Text>
        </View>
      )}
    </View>
    {right}
  </View>
);

const styles = StyleSheet.create({
  header: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BRAND.border,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  headerTitle: {
    fontFamily: FONT, fontSize: BRAND_TEXT.md,
    fontWeight: '400',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: BRAND.ink,
  },
  countBadge: {
    marginLeft: 8,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: BRAND.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  countText: { fontFamily: FONT, fontSize: 12, color: BRAND.ink },
});
