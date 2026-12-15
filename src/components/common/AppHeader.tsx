import React from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { BRAND, BRAND_TEXT, FONT } from '../../theme';

type Props = {
  title?: string;
  onBack?: () => void;
  showBack?: boolean;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

// Shared top bar for detail screens: back arrow, centered title, right action.
export const AppHeader = ({
  title,
  onBack,
  showBack = true,
  right,
  style,
}: Props) => {
  const navigation = useNavigation<any>();
  const handleBack = onBack ?? (() => navigation.goBack());

  return (
    <View style={[styles.header, style]}>
      {showBack ? (
        <TouchableOpacity
          onPress={handleBack}
          style={styles.btn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Ionicons name="arrow-back-outline" size={20} color={BRAND.ink} />
        </TouchableOpacity>
      ) : (
        <View style={styles.btn} />
      )}

      {title ? (
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      ) : (
        <View style={styles.grow} />
      )}

      {right ?? <View style={styles.btn} />}
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
  },
  btn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: { flex: 1 },
  title: {
    flex: 1,
    marginHorizontal: 10,
    fontFamily: FONT, fontSize: BRAND_TEXT.base,
    fontWeight: '500',
    color: BRAND.ink,
    textAlign: 'center',
  },
});
