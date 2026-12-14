import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from '@react-native-community/blur';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { BRAND } from '../theme';

import NotificationScreen from '../screens/notifications/NotificationScreen';
import CartScreen from '../screens/cart/CartScreen';
import HomeScreen from '../screens/home/HomeScreen';
import OrdersScreen from '../screens/orders/OrdersScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';

const Tab = createBottomTabNavigator();

// Icons are 21px, but the touch area is the full bar width.
const TabIcon = ({ name, focused }: { name: string; focused: boolean }) => (
  <View style={styles.tabIcon}>
    <Ionicons name={name} size={21} color={focused ? BRAND.ink : BRAND.muted} />
  </View>
);

// These live outside the navigator, so the bar does not rebuild them.
const homeIcon = ({ focused }: { focused: boolean }) => (
  <TabIcon name={focused ? 'home' : 'home-outline'} focused={focused} />
);
const cartIcon = ({ focused }: { focused: boolean }) => (
  <TabIcon name={focused ? 'cart' : 'cart-outline'} focused={focused} />
);
const ordersIcon = ({ focused }: { focused: boolean }) => (
  <TabIcon name={focused ? 'receipt' : 'receipt-outline'} focused={focused} />
);
const historyIcon = ({ focused }: { focused: boolean }) => (
  <TabIcon
    name={focused ? 'notifications' : 'notifications-outline'}
    focused={focused}
  />
);
const profileIcon = ({ focused }: { focused: boolean }) => (
  <TabIcon name={focused ? 'person' : 'person-outline'} focused={focused} />
);

const HOME_OPTIONS = { tabBarIcon: homeIcon };
const CART_OPTIONS = { tabBarIcon: cartIcon };
const ORDERS_OPTIONS = { tabBarIcon: ordersIcon };
const HISTORY_OPTIONS = { tabBarIcon: historyIcon };
const PROFILE_OPTIONS = { tabBarIcon: profileIcon };

// Frosted glass layer behind the tab bar. memo keeps the blur from
// rebuilding on every navigator render (that caused visible lag).
const GlassBackground = React.memo(() => (
  <View style={styles.glass}>
    <BlurView
      style={StyleSheet.absoluteFill}
      blurType="light"
      blurAmount={18}
      reducedTransparencyFallbackColor="#FFFFFF"
    />
    <View style={styles.glassTint} />
  </View>
));

const TabNavigator = () => {
  const insets = useSafeAreaInsets();

  // Short bar: 44px of icons plus a thin strip over the home indicator.
  const barHeight = 44 + Math.max(insets.bottom - 12, 0);

  const screenOptions = useMemo(
    () => ({
      tabBarHideOnKeyboard: true,
      headerShown: false,
      tabBarShowLabel: false,
      // eslint-disable-next-line react/no-unstable-nested-components
      tabBarBackground: () => <GlassBackground />,
      tabBarStyle: [
        styles.tabBarStyle,
        {
          height: barHeight,
          paddingBottom: Math.max(insets.bottom - 12, 0),
        },
      ],
    }),
    [barHeight, insets.bottom],
  );

  return (
    <Tab.Navigator screenOptions={screenOptions}>
      <Tab.Screen name="Home" component={HomeScreen} options={HOME_OPTIONS} />
      <Tab.Screen name="Cart" component={CartScreen} options={CART_OPTIONS} />
      <Tab.Screen
        name="Orders"
        component={OrdersScreen}
        options={ORDERS_OPTIONS}
      />
      <Tab.Screen
        name="History"
        component={NotificationScreen}
        options={HISTORY_OPTIONS}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={PROFILE_OPTIONS}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBarStyle: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BRAND.border,
    elevation: 0,
    paddingTop: 2,
  },
  tabIcon: {
    width: 56,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glass: { flex: 1, overflow: 'hidden' },
  glassTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
});
export default TabNavigator;
