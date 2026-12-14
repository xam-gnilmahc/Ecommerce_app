import React, { useEffect, useRef } from 'react';
import {
  Animated,
  StyleSheet,
  View,
  Image,
  StatusBar,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
  onFinish: () => void;
};

const AnimatedSplashScreen = ({ onFinish }: Props) => {
  const insets = useSafeAreaInsets();

  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleScale = useRef(new Animated.Value(0.85)).current;
  const lineScaleX = useRef(new Animated.Value(0)).current;
  const creditOpacity = useRef(new Animated.Value(0)).current;
  const creditTranslateY = useRef(new Animated.Value(12)).current;
  const overlayOpacity = useRef(new Animated.Value(1)).current;
  const overlayScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const entrance = Animated.parallel([
      // Stage 1: title fade + scale (0-600ms)
      Animated.timing(titleOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(titleScale, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
      // Stage 2: accent line expand (300-850ms)
      Animated.timing(lineScaleX, {
        toValue: 1,
        duration: 550,
        delay: 300,
        useNativeDriver: true,
      }),
      // Stage 3: credit fade + slide (500-1000ms)
      Animated.timing(creditOpacity, {
        toValue: 1,
        duration: 500,
        delay: 500,
        useNativeDriver: true,
      }),
      Animated.timing(creditTranslateY, {
        toValue: 0,
        duration: 500,
        delay: 500,
        useNativeDriver: true,
      }),
    ]);

    entrance.start();

    // Stage 4: exit (1800-2200ms)
    const exitTimer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(overlayScale, {
          toValue: 1.04,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start(() => {
        onFinish();
      });
    }, 1800);

    return () => clearTimeout(exitTimer);
  }, [
    onFinish,
    titleOpacity,
    titleScale,
    lineScaleX,
    creditOpacity,
    creditTranslateY,
    overlayOpacity,
    overlayScale,
  ]);

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          opacity: overlayOpacity,
          transform: [{ scale: overlayScale }],
        },
      ]}
      pointerEvents="none"
    >
      <StatusBar
        barStyle="light-content"
        backgroundColor="#0B0F19"
        translucent={Platform.OS === 'android'}
      />

      <View style={styles.center}>
        <Image
          source={require('../../assets/uom-logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <Animated.Text
          style={[
            styles.title,
            {
              opacity: titleOpacity,
              transform: [{ scale: titleScale }],
            },
          ]}
        >
          UOM
        </Animated.Text>
        <Animated.View
          style={[styles.line, { transform: [{ scaleX: lineScaleX }] }]}
        />
      </View>

      <Animated.Text
        style={[
          styles.credit,
          {
            opacity: creditOpacity,
            transform: [{ translateY: creditTranslateY }],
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
    backgroundColor: '#0B0F19',
    zIndex: 99999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 72,
    height: 18,
    marginBottom: 18,
    tintColor: '#FFFFFF',
  },
  title: {
    fontSize: 44,
    fontWeight: '300',
    letterSpacing: 6,
    color: '#FFFFFF',
  },
  line: {
    marginTop: 14,
    width: 64,
    height: 2,
    backgroundColor: '#FFFFFF',
    opacity: 0.6,
  },
  credit: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 12,
    letterSpacing: 2,
    color: 'rgba(255,255,255,0.55)',
  },
});

export default AnimatedSplashScreen;
