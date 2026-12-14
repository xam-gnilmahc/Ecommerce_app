import React, { useState, useContext } from 'react';
import { ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { ResponseNotificationContext } from '../../context/ResponseNotificationContext';
import { useAuth } from '../../context/AuthContext';
import { useForm, Controller } from 'react-hook-form';
import {
  AuthField,
  AuthScreen,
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

  const { control, handleSubmit } = useForm({
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit = async (data: {
    name: string;
    email: string;
    password: string;
  }) => {
    const { name, email, password } = data;
    if (loading) return;
    if (!name || !email || !password) {
      showResponse('Please fill all fields', 'error');
      return;
    }
    if (password.length < 6) {
      showResponse('Password must be at least 6 characters', 'error');
      return;
    }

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
        rules={{ required: true }}
        render={({ field: { onChange, value } }) => (
          <AuthField
            icon="person-outline"
            placeholder="Full name"
            autoCapitalize="words"
            value={value}
            onChangeText={onChange}
            returnKeyType="next"
            accessibilityLabel="Full name"
          />
        )}
      />

      <Controller
        control={control}
        name="email"
        rules={{ required: true }}
        render={({ field: { onChange, value } }) => (
          <AuthField
            icon="mail-outline"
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

      <Controller
        control={control}
        name="password"
        rules={{ required: true }}
        render={({ field: { onChange, value } }) => (
          <AuthField
            icon="lock-closed-outline"
            placeholder="Password (min. 6 characters)"
            secureTextEntry={!showPassword}
            value={value}
            onChangeText={onChange}
            returnKeyType="done"
            onSubmitEditing={handleSubmit(onSubmit)}
            accessibilityLabel="Password"
            right={
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={authStyles.eyeBtn}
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
            }
          />
        )}
      />

      <TouchableOpacity
        style={[authStyles.primaryBtn, loading && authStyles.btnDisabled]}
        onPress={handleSubmit(onSubmit)}
        disabled={loading}
        activeOpacity={0.9}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={authStyles.primaryBtnText}>Create account</Text>
        )}
      </TouchableOpacity>

      <Text style={authStyles.switchText}>
        Already have an account?{' '}
        <Text
          style={authStyles.switchLink}
          onPress={() => navigation.navigate('Login')}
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
