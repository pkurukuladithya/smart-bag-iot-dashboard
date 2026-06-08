// LittleGurd Mobile — Reusable Badge / Status chip
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Brand, Radius } from '@/lib/brand';

type BadgeVariant = 'online' | 'offline' | 'safe' | 'warn' | 'danger' | 'info' | 'orange';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  dot?: boolean;
  small?: boolean;
}

export function Badge({ label, variant = 'info', dot = false, small = false }: BadgeProps) {
  const colorMap: Record<BadgeVariant, { bg: string; text: string; border: string; dot: string }> = {
    online:  { bg: Brand.greenBg,  text: '#16a34a', border: Brand.greenBorder, dot: Brand.green },
    offline: { bg: Brand.redBg,    text: '#b91c1c', border: Brand.redBorder,   dot: Brand.red   },
    safe:    { bg: Brand.greenBg,  text: '#16a34a', border: Brand.greenBorder, dot: Brand.green },
    warn:    { bg: Brand.amberBg,  text: '#92400e', border: '#fde68a',         dot: Brand.amber },
    danger:  { bg: Brand.redBg,    text: '#b91c1c', border: Brand.redBorder,   dot: Brand.red   },
    info:    { bg: '#f0f9ff',      text: '#0284c7', border: '#bae6fd',         dot: '#38bdf8'   },
    orange:  { bg: Brand.primaryLight, text: Brand.primary, border: '#fed7aa', dot: Brand.primary },
  };

  const colors = colorMap[variant];

  return (
    <View style={[
      styles.base,
      { backgroundColor: colors.bg, borderColor: colors.border },
      small && styles.small,
    ]}>
      {dot && (
        <View style={[styles.dot, { backgroundColor: colors.dot }]} />
      )}
      <Text style={[
        styles.label,
        { color: colors.text },
        small && styles.smallText,
      ]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  small: {
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  smallText: {
    fontSize: 10,
  },
});
