import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import AuthNavigator from './AuthNavigator';
import MainTabNavigator from './MainTabNavigator';
import SearchScreen from '../screens/products/SearchScreen';
import ProductDetailScreen from '../screens/products/ProductDetailScreen';
import CheckoutScreen from '../screens/checkout/CheckoutScreen';
import OrderDetailScreen from '../screens/orders/OrderDetailScreen';
import { RootStackParamList } from '../types/navigation';
import { navigationRef, flushPendingOrder } from './navigationRef';

const Stack = createNativeStackNavigator<RootStackParamList>();

const RootNavigator = () => {
  const { user, loading } = useAuth();

  // stay on the native splash until the session check finishes
  if (loading) return null;

  return (
    <NavigationContainer ref={navigationRef} onReady={flushPendingOrder}>
      {user ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen
            name="Tab"
            component={MainTabNavigator}
            options={{ animation: 'fade_from_bottom' }}
          />
          <Stack.Screen
            name="Search"
            component={SearchScreen}
            options={{ animation: 'default' }}
          />
          <Stack.Screen
            name="ProductDetail"
            component={ProductDetailScreen}
            options={{
              presentation: 'card',
              animation: 'fade_from_bottom',
              gestureEnabled: true,
            }}
          />
          <Stack.Screen
            name="Checkout"
            component={CheckoutScreen}
            options={{ animation: 'fade_from_bottom' }}
          />
          <Stack.Screen
            name="OrderDetail"
            component={OrderDetailScreen}
            options={{ animation: 'fade_from_bottom' }}
          />
        </Stack.Navigator>
      ) : (
        <AuthNavigator />
      )}
    </NavigationContainer>
  );
};

export default RootNavigator;
