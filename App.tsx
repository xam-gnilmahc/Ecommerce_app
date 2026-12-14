import React, { useEffect, useState } from 'react';
import { enableScreens } from 'react-native-screens';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import RootNavigator from './src/navigation/RootNavigator';
import { ResponseNotificationProvider } from './src/context/ResponseNotificationContext';
import { AuthProvider, AuthContext } from './src/context/AuthContext';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { StripeProvider } from '@stripe/stripe-react-native';
import OfflineBanner from './src/components/common/OfflineBanner';
import AnimatedSplashScreen from './src/components/common/AnimatedSplashScreen';
import { queryClient } from './src/queries/queryClient';
import setting from './src/config/setting';

// Enable react-native-screens before using NavigationContainer
enableScreens();

const AppContent = () => {
  const { loading } = React.useContext(AuthContext);
  const [splashDone, setSplashDone] = useState(false);

  const showSplash = loading || !splashDone;

  return (
    <>
      <RootNavigator />
      <OfflineBanner />
      {showSplash && (
        <AnimatedSplashScreen onFinish={() => setSplashDone(true)} />
      )}
    </>
  );
};

const App = () => {
  useEffect(() => {
    try {
      GoogleSignin.configure({
        webClientId: setting.WEB_CLIENT_ID,
        // v16 needs an iOS client id when GoogleService-Info.plist is absent.
        iosClientId: setting.WEB_CLIENT_ID,
        offlineAccess: false,
      });
    } catch (error) {
      console.warn('GoogleSignin.configure failed:', error);
    }
  }, []);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StripeProvider
          publishableKey={String(setting.STRIPE_PUBLISHABLE_KEY || '')}
        >
          <AuthProvider>
            <ResponseNotificationProvider>
              <AppContent />
            </ResponseNotificationProvider>
          </AuthProvider>
        </StripeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
};

export default App;
