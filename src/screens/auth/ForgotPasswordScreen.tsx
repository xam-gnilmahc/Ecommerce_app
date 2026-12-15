import React, { useContext, useState } from 'react';
import { Text } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { ResponseNotificationContext } from '../../context/ResponseNotificationContext';
import { useAuth } from '../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import {
  AuthField,
  AuthScreen,
  AuthSubmitArrow,
  authStyles,
} from '../../components/common/AuthScreen';

type FormData = { email: string };

const ForgotPasswordScreen = () => {
  const navigation = useNavigation();
  const { requestPasswordReset } = useAuth();
  const { showResponse } = useContext(ResponseNotificationContext);
  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormData>();
  const [loading, setLoading] = useState(false);

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    const { error } = await requestPasswordReset(data.email);
    setLoading(false);

    if (error) {
      showResponse(error, 'error');
    } else {
      showResponse('Check your inbox for the password reset link.', 'success');
      reset();
    }
  };

  return (
    <AuthScreen
      title="Reset password"
      subtitle="Enter your email to reset your password"
      onBack={() => navigation.goBack()}
    >
      <Controller
        control={control}
        name="email"
        rules={{
          required: 'Email is required',
          pattern: { value: /\S+@\S+\.\S+/, message: 'Enter a valid email' },
        }}
        render={({ field: { onChange, value } }) => (
          <AuthField
            testID="forgot-email"
            placeholder="Email"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={value}
            onChangeText={onChange}
            onSubmitEditing={handleSubmit(onSubmit)}
            returnKeyType="done"
            accessibilityLabel="Email address"
            right={
              <AuthSubmitArrow
                onPress={handleSubmit(onSubmit)}
                loading={loading}
                testID="forgot-submit"
                accessibilityLabel="Send reset link"
              />
            }
          />
        )}
      />
      {errors.email ? (
        <Text style={authStyles.fieldError}>{errors.email.message}</Text>
      ) : null}
    </AuthScreen>
  );
};

export default ForgotPasswordScreen;
