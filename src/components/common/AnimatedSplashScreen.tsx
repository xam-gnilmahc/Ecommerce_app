import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
  onFinish: () => void;
};

/**
 * Opening animation of the app, about one second in total:
 * the brand mark turns in from a small tilt while it grows, gives one soft
 * breath, then the whole screen fades out into the app.
 * It is quick on purpose: the customer should not wait on a splash.
 */
const AnimatedSplashScreen = ({ onFinish }: Props) => {
  const insets = useSafeAreaInsets();
  const markOpacity = useRef(new Animated.Value(0)).current;
  const markScale = useRef(new Animated.Value(0.7)).current;
  const markTilt = useRef(new Animated.Value(1)).current;
  const breath = useRef(new Animated.Value(0)).current;
  const creditOpacity = useRef(new Animated.Value(0)).current;
  const creditY = useRef(new Animated.Value(10)).current;
  const overlayOpacity = useRef(new Animated.Value(1)).current;
  const exitScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let cancelled = false;
    let holdTimer: ReturnType<typeof setTimeout> | undefined;
    const loops: Animated.CompositeAnimation[] = [];

    // Step 1: the mark turns in and grows to its true size.
    const entrance = Animated.parallel([
      Animated.timing(markOpacity, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(markScale, {
        toValue: 1,
        friction: 6,
        tension: 95,
        useNativeDriver: true,
      }),
      Animated.timing(markTilt, {
        toValue: 0,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(creditOpacity, {
        toValue: 1,
        duration: 220,
        delay: 240,
        useNativeDriver: true,
      }),
      Animated.timing(creditY, {
        toValue: 0,
        duration: 240,
        delay: 240,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]);

    entrance.start(({ finished }) => {
      if (!finished || cancelled) return;

      // Step 2: one calm breath so the mark does not sit dead still.
      const breathe = Animated.loop(
        Animated.sequence([
          Animated.timing(breath, {
            toValue: 1,
            duration: 240,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(breath, {
            toValue: 0,
            duration: 240,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      );
      loops.push(breathe);
      breathe.start();

      // Step 3: leave for the app.
      holdTimer = setTimeout(() => {
        if (cancelled) return;
        loops.forEach(loop => loop.stop());
        Animated.parallel([
          Animated.timing(overlayOpacity, {
            toValue: 0,
            duration: 260,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(exitScale, {
            toValue: 1.04,
            duration: 260,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
        ]).start(({ finished: exitFinished }) => {
          if (exitFinished && !cancelled) onFinish();
        });
      }, 300);
    });

    return () => {
      cancelled = true;
      if (holdTimer) clearTimeout(holdTimer);
      loops.forEach(loop => loop.stop());
    };
  }, [
    onFinish,
    markOpacity,
    markScale,
    markTilt,
    breath,
    creditOpacity,
    creditY,
    overlayOpacity,
    exitScale,
  ]);

  // A small tilt at the start, straightened by the end of the turn-in.
  const rotate = markTilt.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-10deg'],
  });

  // The breath lifts the mark by a hair, never enough to look jumpy.
  const liftedScale = Animated.multiply(
    markScale,
    breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }),
  );

  return (
    <Animated.View
      style={[
        styles.overlay,
        { opacity: overlayOpacity, transform: [{ scale: exitScale }] },
      ]}
      pointerEvents="none"
    >
      <Animated.Image
        source={require('../../assets/brand-logo.png')}
        style={[
          styles.mark,
          {
            opacity: markOpacity,
            transform: [{ rotate }, { scale: liftedScale }],
          },
        ]}
        resizeMode="contain"
      />
      <Animated.Text
        style={[
          styles.credit,
          {
            opacity: creditOpacity,
            transform: [{ translateY: creditY }],
            bottom: insets.bottom + 24,
          },
        ]}
      >
        Developed by Max
      </Animated.Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFFFFF',
    zIndex: 99999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // The black cut of the brand mark. The picture is 1600x1248, so the sides
  // keep that shape and the edges stay sharp.
  mark: {
    width: 220,
    height: 171,
  },
  credit: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 12,
    letterSpacing: 2,
    color: 'rgba(0,0,0,0.45)',
  },
});

export default AnimatedSplashScreen;
