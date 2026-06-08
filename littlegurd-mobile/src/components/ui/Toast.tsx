// LittleGurd Mobile — Toast notification
import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { Brand, Radius, Shadow } from '@/lib/brand';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

interface ToastProps {
  message: string;
  visible: boolean;
}

export function Toast({ message, visible }: ToastProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(opacity, { toValue: 1, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.spring(translateY, { toValue: 0, useNativeDriver: USE_NATIVE_DRIVER }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(translateY, { toValue: 20, duration: 200, useNativeDriver: USE_NATIVE_DRIVER }),
      ]).start();
    }
  }, [visible]);


  if (!visible && opacity._value === 0) return null;

  return (
    <Animated.View style={[styles.toast, { opacity, transform: [{ translateY }] }]}>
      <Text style={styles.icon}>✅</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>Copied!</Text>
        <Text style={styles.sub} numberOfLines={1}>{message}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    bottom: 100,
    left: 16,
    right: 16,
    backgroundColor: '#fff',
    borderRadius: Radius.lg,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderLeftWidth: 4,
    borderLeftColor: Brand.primary,
    ...Shadow.cardHeavy,
  },
  icon: { fontSize: 20 },
  title: { fontSize: 14, fontWeight: '700', color: Brand.navy },
  sub: { fontSize: 11, color: Brand.gray, fontFamily: 'monospace' as any, marginTop: 2 },
});
