import React from 'react';
import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { BRAND, BRAND_TEXT, FONT } from '../../theme';

type Variant = 'primary' | 'secondary' | 'ghost';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  icon?: string;
  radius?: number;
  height?: number;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const isDisabled = (disabled?: boolean, loading?: boolean) =>
  Boolean(disabled || loading);

export const AppButton = ({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  radius = 999,
  height = 52,
  fullWidth = true,
  style,
  accessibilityLabel,
}: Props) => {
  const inactive = isDisabled(disabled, loading);
  const onDark = variant === 'primary';

  return (
    <TouchableOpacity
      style={[
        styles.base,
        { height, borderRadius: radius },
        fullWidth && styles.fullWidth,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'ghost' && styles.ghost,
        inactive && !loading && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={inactive}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator color={onDark ? '#FFFFFF' : BRAND.ink} />
      ) : (
        <>
          {icon ? (
            <Ionicons
              name={icon}
              size={17}
              color={onDark ? '#FFFFFF' : BRAND.ink}
            />
          ) : null}
          <Text
            style={[
              styles.label,
              onDark ? styles.labelOnDark : styles.labelOnLight,
              icon ? styles.labelWithIcon : null,
            ]}
          >
            {label}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: { width: '100%' },
  primary: { backgroundColor: BRAND.ink },
  secondary: {
    backgroundColor: BRAND.background,
    borderWidth: 1,
    borderColor: BRAND.border,
  },
  ghost: { backgroundColor: 'transparent' },
  disabled: { opacity: 0.45 },
  label: {
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    fontWeight: '500',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  labelOnDark: { color: '#FFFFFF' },
  labelOnLight: { color: BRAND.ink },
  labelWithIcon: { marginLeft: 8 },
});
