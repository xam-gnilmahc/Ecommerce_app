import React, { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'react-native';
import { enableScreens } from 'react-native-screens';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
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
import { BRAND } from './src/theme';

// Enable react-native-screens before using NavigationContainer
enableScreens();

const AppContent = () => {
  const { loading } = React.useContext(AuthContext);
  const [splashDone, setSplashDone] = useState(false);

  const showSplash = loading || !splashDone;
  // Stable identity: a new closure here would restart the splash animation
  // on every AppContent re-render (e.g. when `loading` flips).
  const handleSplashFinish = useCallback(() => setSplashDone(true), []);

  return (
    <>
      <RootNavigator />
      <OfflineBanner />
      {/* Single source of truth for the status bar. Mounted once, so it always
          wins the RN StatusBar stack — screens no longer fight it and flash
          white on top of the splash. `translucent` stays false (the
          default) on purpose: flipping it when the splash ends resized the
          Android window and jumped every screen, including the tab bar. The
          splash itself is white, so the status bar keeps dark icons from the
          very first frame. */}
      <StatusBar
        barStyle="dark-content"
        backgroundColor={BRAND.background}
      />
      {showSplash && (
        <AnimatedSplashScreen onFinish={handleSplashFinish} />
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
       // iosClientId: setting.WEB_CLIENT_ID,
        offlineAccess: false,
      });
    } catch (error) {
      console.warn('GoogleSignin.configure failed:', error);
    }
  }, []);

  return (
    // initialMetrics gives correct insets on the very first frame — without
    // it the tab bar rendered at 44px (insets 0) then jumped to its real
    // height after the native layout pass.
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <QueryClientProvider client={queryClient}>
        <StripeProvider
          publishableKey={String(setting.STRIPE_PUBLISHABLE_KEY || '')}
          // Stripe README: "required for 3D Secure and bank redirects" —
          // this is how the authentication flow returns to the app.
          urlScheme="myecommerceapp"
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
