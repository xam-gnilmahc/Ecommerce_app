import React from 'react';
import {
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BRAND } from '../../theme';

type Props = {
  children: React.ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentContainerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  edges?: ('top' | 'right' | 'bottom' | 'left')[];
};

// Safe area + status bar + optional scroll with pull-to-refresh.
export const ScreenWrapper = ({
  children,
  scroll = false,
  refreshing,
  onRefresh,
  contentContainerStyle,
  style,
  edges = ['top'],
}: Props) => {
  const refreshControl =
    onRefresh !== undefined ? (
      <RefreshControl
        refreshing={Boolean(refreshing)}
        onRefresh={onRefresh}
        colors={[BRAND.ink]}
      />
    ) : undefined;

  return (
    <SafeAreaView edges={edges} style={[styles.safe, style]}>
      <StatusBar barStyle="dark-content" backgroundColor={BRAND.background} />
      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={contentContainerStyle}
          refreshControl={refreshControl}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={styles.fill}>{children}</View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BRAND.background },
  fill: { flex: 1 },
});
