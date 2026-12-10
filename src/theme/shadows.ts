import { ViewStyle } from 'react-native';

// The store is flat: cards use borders, not shadows. Only sheets lift.
export const SHADOWS = {
  none: {},
  sheet: {
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -6 },
    elevation: 24,
  },
} satisfies Record<string, ViewStyle>;
