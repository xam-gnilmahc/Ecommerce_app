import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BRAND, BRAND_TEXT, FONT } from '../../theme';

type AuthScreenProps = {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  /** Renders a back chevron top-left (used by ForgotPassword). */
  onBack?: () => void;
};

/** Shared parent layout for every auth page: logo, heading, centered column. */
export const AuthScreen = ({
  title,
  subtitle,
  children,
  onBack,
}: AuthScreenProps) => {
  return (
    <SafeAreaView style={authStyles.safe}>
      {onBack ? (
        <TouchableOpacity
          onPress={onBack}
          style={authStyles.backBtn}
          testID="auth-back"
          accessibilityLabel="Go back"
          accessibilityRole="button"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="chevron-back" size={26} color={BRAND.ink} />
        </TouchableOpacity>
      ) : null}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={authStyles.flex}
      >
        <ScrollView
          contentContainerStyle={authStyles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={authStyles.logoWrap}>
            <Image
              source={require('../../assets/brand-logo.png')}
              style={authStyles.logo}
              resizeMode="contain"
            />
          </View>

          <View style={authStyles.heading}>
            <Text style={authStyles.title}>{title}</Text>
            <Text style={authStyles.subtitle}>{subtitle}</Text>
          </View>

          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

type AuthFieldProps = TextInputProps & {
  right?: React.ReactNode;
};

/** Shared input row: light background, border turns black on focus. */
export const AuthField = ({ right, style, onFocus, onBlur, ...props }: AuthFieldProps) => {
  const [focused, setFocused] = useState(false);
  return (
    <View style={authStyles.field}>
      <View
        style={[authStyles.inputWrap, focused && authStyles.inputWrapFocused]}
      >
        <TextInput
          style={[authStyles.input, style]}
          placeholderTextColor={BRAND.muted}
          onFocus={e => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...props}
        />
        {right}
      </View>
    </View>
  );
};

type AuthSubmitArrowProps = {
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
};

/** Arrow submit inside the last field — same signature as the web store. */
export const AuthSubmitArrow = ({
  onPress,
  loading,
  disabled,
  accessibilityLabel = 'Submit',
  testID,
}: AuthSubmitArrowProps) => (
  <TouchableOpacity
    onPress={onPress}
    disabled={disabled || loading}
    style={authStyles.submitArrow}
    activeOpacity={0.7}
    testID={testID}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
    accessibilityState={{ disabled: Boolean(disabled || loading), busy: loading }}
  >
    {loading ? (
      <ActivityIndicator size="small" color={BRAND.ink} />
    ) : (
      <Ionicons name="arrow-forward" size={20} color={BRAND.ink} />
    )}
  </TouchableOpacity>
);

export const authStyles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BRAND.background },
  backBtn: {
    position: 'absolute',
    top: 4,
    left: 8,
    zIndex: 10,
    padding: 8,
  },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 28,
    justifyContent: 'center',
  },
  logoWrap: { alignItems: 'center', paddingTop: 8, marginBottom: 44 },
  // The brand mark is almost square, so both sides are set to keep the
  // shape right on every screen size.
  logo: { width: 132, height: 102 },
  heading: { marginBottom: 32 },
  title: {
    fontFamily: FONT,
    fontSize: BRAND_TEXT.hero,
    fontWeight: '700',
    letterSpacing: -0.8,
    lineHeight: 38,
    textAlign: 'center',
    color: BRAND.ink,
    marginBottom: 10,
  },
  subtitle: {
    fontFamily: FONT,
    fontSize: BRAND_TEXT.body,
    lineHeight: 22,
    textAlign: 'center',
    color: BRAND.muted,
  },
  field: { marginBottom: 12 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    backgroundColor: BRAND.surface,
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 12,
    paddingLeft: 16,
    paddingRight: 6,
  },
  inputWrapFocused: {
    borderColor: BRAND.borderStrong,
    boxShadow: '0 0 4px rgba(0, 0, 0, 0.15)',
  },
  input: {
    flex: 1,
    fontFamily: FONT,
    fontSize: BRAND_TEXT.base,
    color: BRAND.ink,
    paddingVertical: 14,
  },
  fieldActions: { flexDirection: 'row', alignItems: 'center' },
  fieldError: {
    color: BRAND.danger,
    fontFamily: FONT,
    fontSize: BRAND_TEXT.sm,
    marginTop: -4,
    marginBottom: 10,
    marginLeft: 4,
  },
  eyeBtn: { paddingHorizontal: 10, paddingVertical: 8 },
  submitArrow: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  socialBtn: {
    height: 56,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  socialPrimary: {
    backgroundColor: BRAND.accent,
    borderColor: BRAND.accent,
  },
  socialSecondary: {
    backgroundColor: BRAND.surface,
    borderColor: BRAND.border,
  },
  socialTextPrimary: {
    marginLeft: 10,
    color: '#FFFFFF',
    fontFamily: FONT,
    fontSize: BRAND_TEXT.base,
    fontWeight: '600',
  },
  socialTextSecondary: {
    marginLeft: 10,
    color: BRAND.ink,
    fontFamily: FONT,
    fontSize: BRAND_TEXT.base,
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 22,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: BRAND.border },
  dividerText: {
    marginHorizontal: 12,
    fontFamily: FONT,
    fontSize: BRAND_TEXT.sm,
    color: BRAND.muted,
  },
  link: {
    textAlign: 'center',
    fontFamily: FONT,
    fontSize: BRAND_TEXT.sm,
    color: BRAND.ink,
    textDecorationLine: 'underline',
    marginTop: 6,
  },
  switchText: {
    textAlign: 'center',
    fontFamily: FONT,
    fontSize: BRAND_TEXT.body,
    color: BRAND.muted,
    marginTop: 26,
  },
  switchLink: {
    color: BRAND.ink,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  terms: {
    textAlign: 'center',
    fontFamily: FONT,
    fontSize: BRAND_TEXT.sm,
    lineHeight: 20,
    color: BRAND.muted,
    marginTop: 14,
  },
});
