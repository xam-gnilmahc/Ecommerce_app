import React, { useState, useContext } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { ResponseNotificationContext } from '../../context/ResponseNotificationContext';
import { useAuth } from '../../context/AuthContext';
import { useForm, Controller } from 'react-hook-form';
import {
  AuthField,
  AuthScreen,
  AuthSubmitArrow,
  authStyles,
} from '../../components/common/AuthScreen';
import { BRAND } from '../../theme';

type RootStackParamList = {
  Login: undefined;
  SignUp: undefined;
  Home: undefined;
};

export default function SignUp() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { signUp } = useAuth();
  const { showResponse } = useContext(ResponseNotificationContext);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit = async (data: {
    name: string;
    email: string;
    password: string;
  }) => {
    const { name, email, password } = data;
    if (loading) return;

    setLoading(true);
    try {
      const { error } = await signUp(name, email, password);
      if (error) showResponse(error, 'error');
      else {
        showResponse('Account created. Please sign in.', 'success');
        navigation.navigate('Login');
      }
    } catch {
      showResponse('Something went wrong. Try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen
      title="Create account"
      subtitle="Register to place orders and check out faster"
    >
      <Controller
        control={control}
        name="name"
        rules={{ required: 'Enter your name' }}
        render={({ field: { onChange, value } }) => (
          <AuthField
            testID="signup-name"
            placeholder="Full name"
            autoCapitalize="words"
            value={value}
            onChangeText={onChange}
            returnKeyType="next"
            accessibilityLabel="Full name"
          />
        )}
      />
      {errors.name ? (
        <Text style={authStyles.fieldError}>{errors.name.message}</Text>
      ) : null}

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
            testID="signup-email"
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
        rules={{
          required: 'Enter your password',
          minLength: {
            value: 6,
            message: 'Password must be at least 6 characters',
          },
        }}
        render={({ field: { onChange, value } }) => (
          <AuthField
            testID="signup-password"
            placeholder="Password (min. 6 characters)"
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
                  testID="signup-password-toggle"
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
                  testID="signup-submit"
                  accessibilityLabel="Create account"
                />
              </View>
            }
          />
        )}
      />
      {errors.password ? (
        <Text style={authStyles.fieldError}>{errors.password.message}</Text>
      ) : null}

      <Text style={authStyles.switchText}>
        Already have an account?{' '}
        <Text
          style={authStyles.switchLink}
          onPress={() => navigation.navigate('Login')}
          accessibilityRole="link"
          accessibilityLabel="Sign in"
        >
          Sign in
        </Text>
      </Text>

      <Text style={authStyles.terms}>
        By creating an account, you agree to our Terms of service.
      </Text>
    </AuthScreen>
  );
}
