// LittleGurd Mobile — Reusable card component
import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { Brand, Radius, Shadow } from '@/lib/brand';

interface CardProps extends ViewProps {
  variant?: 'default' | 'orange' | 'green' | 'red' | 'amber';
  noPad?: boolean;
}

export function Card({ style, variant = 'default', noPad, children, ...rest }: CardProps) {
  return (
    <View
      style={[
        styles.base,
        variant === 'orange' && styles.orange,
        variant === 'green'  && styles.green,
        variant === 'red'    && styles.red,
        variant === 'amber'  && styles.amber,
        noPad && styles.noPad,
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: Brand.card,
    borderRadius: Radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Brand.border,
    ...Shadow.card,
  },
  orange: {
    borderColor: Brand.primary,
    backgroundColor: '#fff8f4',
  },
  green: {
    borderColor: Brand.greenBorder,
    backgroundColor: Brand.greenBg,
  },
  red: {
    borderColor: Brand.redBorder,
    backgroundColor: Brand.redBg,
  },
  amber: {
    borderColor: '#fde68a',
    backgroundColor: Brand.amberBg,
  },
  noPad: {
    padding: 0,
  },
});
