import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, ViewStyle } from 'react-native';

type Props = {
  index: number;
  seen: React.MutableRefObject<Set<number>>;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

// fades a list row in once, one row after the other, same as the notifications
const FadeInRow = ({ index, seen, children, style }: Props) => {
  const opacity = useRef(
    new Animated.Value(seen.current.has(index) ? 1 : 0),
  ).current;

  useEffect(() => {
    if (seen.current.has(index)) {
      opacity.setValue(1);
      return;
    }
    Animated.timing(opacity, {
      toValue: 1,
      duration: 400,
      delay: Math.min(index, 8) * 60,
      useNativeDriver: true,
    }).start();
    seen.current.add(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <Animated.View style={[style, { opacity }]}>{children}</Animated.View>;
};

export default FadeInRow;
