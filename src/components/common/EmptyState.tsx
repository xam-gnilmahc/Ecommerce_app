import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { BRAND, BRAND_TEXT, FONT } from '../../theme';
import { AppButton } from './AppButton';

type Props = {
  icon?: string;
  title: string;
  hint?: string;
  actionLabel?: string;
  onAction?: () => void;
  showIconCircle?: boolean;
  style?: ViewStyle;
};

// shared empty view for Cart, Orders, Search, Notifications and ProductDetail
export const EmptyState = ({
  icon,
  title,
  hint,
  actionLabel,
  onAction,
  showIconCircle = true,
  style,
}: Props) => (
  <View style={[styles.wrap, style]}>
    {icon ? (
      showIconCircle ? (
        <View style={styles.circle}>
          <Ionicons name={icon} size={24} color={BRAND.ink} />
        </View>
      ) : (
        <Ionicons name={icon} size={34} color={BRAND.muted} />
      )
    ) : null}

    <Text style={[styles.title, icon ? styles.titleSpaced : null]}>
      {title}
    </Text>
    {hint ? <Text style={styles.hint}>{hint}</Text> : null}

    {actionLabel && onAction ? (
      <AppButton
        label={actionLabel}
        onPress={onAction}
        fullWidth={false}
        height={46}
        style={styles.action}
      />
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 90,
  },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: BRAND.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontFamily: FONT, fontSize: BRAND_TEXT.lg,
    color: BRAND.ink,
    textAlign: 'center',
  },
  titleSpaced: { marginBottom: 4 },
  hint: {
    fontFamily: FONT, fontSize: BRAND_TEXT.body,
    color: BRAND.muted,
    textAlign: 'center',
    marginBottom: 22,
  },
  action: { paddingHorizontal: 28 },
});
