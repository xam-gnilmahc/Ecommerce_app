import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONT } from '../../theme';

const OfflineBanner = () => {
  const insets = useSafeAreaInsets();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const isOffline =
        !state.isConnected || state.isInternetReachable === false;
      setOffline(isOffline);
    });
    NetInfo.fetch().then(state => {
      setOffline(!state.isConnected || state.isInternetReachable === false);
    });
    return () => unsubscribe();
  }, []);

  if (!offline) return null;

  return (
    <View
      style={[styles.banner, { paddingTop: insets.top + 6 }]}
      pointerEvents="none"
    >
      <Text style={styles.text}>
        No internet connection. Please check your mobile data or Wi-Fi.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    zIndex: 99999,
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: '#B00020',
    paddingBottom: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: '#FFFFFF',
    fontFamily: FONT, fontSize: 13,
    textAlign: 'center',
  },
});

export default OfflineBanner;
