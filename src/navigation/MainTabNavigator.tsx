import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { BRAND } from '../theme';

import NotificationScreen from '../screens/notifications/NotificationScreen';
import CartScreen from '../screens/cart/CartScreen';
import HomeScreen from '../screens/home/HomeScreen';
import OrdersScreen from '../screens/orders/OrdersScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import SearchScreen from '../screens/products/SearchScreen';

const Tab = createBottomTabNavigator();

// 21px icons, tap target is the full bar width; a small dot marks the active tab
const TabIcon = ({ name, focused }: { name: string; focused: boolean }) => (
  <View style={styles.tabIcon}>
    <Ionicons name={name} size={21} color={focused ? BRAND.ink : BRAND.muted} />
    {focused && <View style={styles.activeDot} />}
  </View>
);

// built once outside so the tab bar doesn't recreate them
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
// search is the middle tab: a round ink button so it stands out
const searchIcon = () => (
  <View style={styles.tabIcon}>
    <View style={styles.searchRound}>
      <Ionicons name="search" size={20} color={BRAND.onDark} />
    </View>
  </View>
);

const HOME_OPTIONS = { tabBarIcon: homeIcon };
const CART_OPTIONS = { tabBarIcon: cartIcon };
const SEARCH_OPTIONS = {
  tabBarIcon: searchIcon,
  tabBarAccessibilityLabel: 'Search',
};
const ORDERS_OPTIONS = { tabBarIcon: ordersIcon };
// the bell in the Home header opens notifications, so this tab takes no space
const HISTORY_OPTIONS = {
  tabBarIcon: historyIcon,
  tabBarItemStyle: { display: 'none' as const },
};
const PROFILE_OPTIONS = { tabBarIcon: profileIcon };

const TabNavigator = () => {
  const insets = useSafeAreaInsets();

  // short bar: 48px of icons plus a thin strip over the home indicator
  const barHeight = 48 + Math.max(insets.bottom - 12, 0);

  const screenOptions = useMemo(
    () => ({
      tabBarHideOnKeyboard: true,
      headerShown: false,
      tabBarShowLabel: false,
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
    // history: Android back returns to the tab you came from instead of
    // closing the app; it only exits once the whole tab history is unwound
    <Tab.Navigator screenOptions={screenOptions} backBehavior="history">
      <Tab.Screen name="Home" component={HomeScreen} options={HOME_OPTIONS} />
      <Tab.Screen name="Cart" component={CartScreen} options={CART_OPTIONS} />
      <Tab.Screen
        name="Search"
        component={SearchScreen}
        options={SEARCH_OPTIONS}
      />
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
    // frosted glass fill; no blur behind, so lists never flash the bar
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BRAND.border,
    elevation: 0,
    paddingTop: 3,
  },
  tabIcon: {
    width: 56,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: {
    position: 'absolute',
    bottom: 1,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: BRAND.ink,
  },
  searchRound: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: BRAND.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
export default TabNavigator;
