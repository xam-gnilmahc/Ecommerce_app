import React from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BRAND, BRAND_TEXT } from '../../theme';

type AuthScreenProps = {
  title: string;
  subtitle: string;
  children: React.ReactNode;
};

/** Shared parent layout for every auth page: logo, heading, centered column. */
export const AuthScreen = ({ title, subtitle, children }: AuthScreenProps) => {
  return (
    <SafeAreaView style={authStyles.safe}>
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
              source={require('../../assets/uom-logo.png')}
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
  icon?: string;
  right?: React.ReactNode;
};

/** Shared input row: light background, 1px border, no shadow. */
export const AuthField = ({ icon, right, style, ...props }: AuthFieldProps) => {
  return (
    <View style={authStyles.field}>
      <View style={authStyles.inputWrap}>
        {icon ? (
          <Ionicons
            name={icon}
            size={18}
            color={BRAND.muted}
            style={authStyles.fieldIcon}
          />
        ) : null}
        <TextInput
          style={[authStyles.input, style]}
          placeholderTextColor={BRAND.muted}
          {...props}
        />
        {right}
      </View>
    </View>
  );
};

export const authStyles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BRAND.background },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 28,
    justifyContent: 'center',
  },
  logoWrap: { alignItems: 'center', paddingTop: 8, marginBottom: 44 },
  logo: { width: 112, height: 28 },
  heading: { marginBottom: 32 },
  title: {
    fontSize: BRAND_TEXT.title,
    fontWeight: '500',
    letterSpacing: -0.4,
    lineHeight: 33,
    textAlign: 'center',
    color: BRAND.ink,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: BRAND_TEXT.base,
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
  fieldIcon: { marginRight: 10 },
  input: {
    flex: 1,
    fontSize: BRAND_TEXT.base,
    color: BRAND.ink,
    paddingVertical: 14,
  },
  eyeBtn: { paddingHorizontal: 10, paddingVertical: 8 },
  btnDisabled: { opacity: 0.7 },
  primaryBtn: {
    height: 56,
    borderRadius: 12,
    backgroundColor: BRAND.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: BRAND_TEXT.xs,
    fontWeight: '500',
    letterSpacing: 1,
    textTransform: 'uppercase',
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
    fontSize: BRAND_TEXT.base,
    fontWeight: '500',
  },
  socialTextSecondary: {
    marginLeft: 10,
    color: BRAND.ink,
    fontSize: BRAND_TEXT.base,
    fontWeight: '500',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 22,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: BRAND.border },
  dividerText: {
    marginHorizontal: 12,
    fontSize: BRAND_TEXT.sm,
    color: BRAND.muted,
  },
  link: {
    textAlign: 'center',
    fontSize: BRAND_TEXT.sm,
    color: BRAND.ink,
    textDecorationLine: 'underline',
    marginTop: 6,
  },
  switchText: {
    textAlign: 'center',
    fontSize: BRAND_TEXT.body,
    color: BRAND.muted,
    marginTop: 26,
  },
  switchLink: {
    color: BRAND.ink,
    fontWeight: '500',
    textDecorationLine: 'underline',
  },
  terms: {
    textAlign: 'center',
    fontSize: BRAND_TEXT.sm,
    lineHeight: 20,
    color: BRAND.muted,
    marginTop: 14,
  },
});
