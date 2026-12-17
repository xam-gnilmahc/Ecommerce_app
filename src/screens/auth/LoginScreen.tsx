import React, { useState, useContext } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { ResponseNotificationContext } from '../../context/ResponseNotificationContext';
import { useAuth } from '../../context/AuthContext';
import { useForm, Controller } from 'react-hook-form';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import {
  AuthField,
  AuthScreen,
  AuthSubmitArrow,
  authStyles,
} from '../../components/common/AuthScreen';
import { BRAND } from '../../theme';

export default function Login() {
  const navigation = useNavigation<any>();
  const { login, loginWithGoogleIdToken } = useAuth();
  const { showResponse } = useContext(ResponseNotificationContext);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: { email: string; password: string }) => {
    const { email, password } = data;
    if (loading) return;
    setLoading(true);
    try {
      const { error } = await login(email, password);
      if (error) showResponse(error, 'error');
      else showResponse(`Welcome, ${email}!`, 'success');
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    if (googleLoading) return;
    setGoogleLoading(true);
    try {
      await GoogleSignin.signOut();
      const response: any = await GoogleSignin.signIn();
      const idToken = response.data.idToken;
      if (!idToken) {
        showResponse('Google login failed', 'error');
        return;
      }
      const { error } = await loginWithGoogleIdToken(idToken);
      if (error) {
        showResponse('Login failed: ' + error, 'error');
        return;
      }
      showResponse('Logged in successfully', 'success');
    } catch (err: any) {
      if (err?.isOffline) return;
      showResponse('Something went wrong', 'error');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <AuthScreen title="Sign in" subtitle="Sign in or create an account">
      <TouchableOpacity
        style={[authStyles.socialBtn, authStyles.socialPrimary]}
        onPress={loginWithGoogle}
        disabled={googleLoading}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Continue with Google"
        accessibilityState={{ disabled: googleLoading, busy: googleLoading }}
      >
        {googleLoading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Ionicons name="logo-google" size={18} color="#fff" />
        )}
        <Text style={authStyles.socialTextPrimary}>Continue with Google</Text>
      </TouchableOpacity>

      <View style={authStyles.divider}>
        <View style={authStyles.dividerLine} />
        <Text style={authStyles.dividerText}>or</Text>
        <View style={authStyles.dividerLine} />
      </View>

      <Controller
        control={control}
        name="email"
        rules={{
          required: 'Enter your email',
          pattern: {
            value: /\S+@\S+\.\S+/,
            message: 'Enter a valid email',
          },
        }}
        render={({ field: { onChange, value } }) => (
          <AuthField
            testID="login-email"
            placeholder="Email"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={value}
            onChangeText={onChange}
            returnKeyType="next"
            accessibilityLabel="Email address"
          />
        )}
      />
      {errors.email ? (
        <Text style={authStyles.fieldError}>{errors.email.message}</Text>
      ) : null}

      <Controller
        control={control}
        name="password"
        rules={{ required: 'Enter your password' }}
        render={({ field: { onChange, value } }) => (
          <AuthField
            testID="login-password"
            placeholder="Password"
            secureTextEntry={!showPassword}
            value={value}
            onChangeText={onChange}
            returnKeyType="done"
            onSubmitEditing={handleSubmit(onSubmit)}
            accessibilityLabel="Password"
            right={
              <View style={authStyles.fieldActions}>
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={authStyles.eyeBtn}
                  testID="login-password-toggle"
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword ? 'Hide password' : 'Show password'
                  }
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={BRAND.muted}
                  />
                </TouchableOpacity>
                <AuthSubmitArrow
                  onPress={handleSubmit(onSubmit)}
                  loading={loading}
                  testID="login-submit"
                  accessibilityLabel="Sign in"
                />
              </View>
            }
          />
        )}
      />
      {errors.password ? (
        <Text style={authStyles.fieldError}>{errors.password.message}</Text>
      ) : null}

      <TouchableOpacity
        onPress={() => navigation.navigate('ForgotPassword')}
        hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
        accessibilityRole="link"
        accessibilityLabel="Reset your password"
        testID="login-forgot-password"
      >
        <Text style={authStyles.link}>Lost your password?</Text>
      </TouchableOpacity>

      <Text style={authStyles.switchText}>
        New here?{' '}
        <Text
          style={authStyles.switchLink}
          onPress={() => navigation.navigate('SignUp')}
          accessibilityRole="link"
          accessibilityLabel="Create an account"
        >
          Create an account
        </Text>
      </Text>

      <Text style={authStyles.terms}>
        By continuing, you agree to our Terms of service.
      </Text>
    </AuthScreen>
  );
}
