import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';

type Variant = 'primary' | 'danger' | 'outline' | 'ghost' | 'soft';
type Size = 'sm' | 'md' | 'lg';

const VARIANTS: Record<Variant, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.primary, fg: '#fff', border: 'transparent' },
  danger: { bg: colors.danger, fg: '#fff', border: 'transparent' },
  outline: { bg: 'transparent', fg: colors.text, border: colors.borderStrong },
  ghost: { bg: 'transparent', fg: colors.textDim, border: 'transparent' },
  soft: { bg: colors.primarySoft, fg: '#A5B4FC', border: 'transparent' },
};

const SIZES: Record<Size, { h: number; px: number; fs: number }> = {
  sm: { h: 34, px: 12, fs: 13 },
  md: { h: 46, px: 18, fs: 15 },
  lg: { h: 54, px: 20, fs: 16 },
};

export function Button({
  label,
  icon,
  variant = 'primary',
  size = 'md',
  onPress,
  disabled,
  loading,
  style,
  full,
}: {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: Variant;
  size?: Size;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  full?: boolean;
}) {
  const v = VARIANTS[variant];
  const s = SIZES[size];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          height: s.h,
          borderRadius: radius.md,
          backgroundColor: v.bg,
          borderWidth: 1.5,
          borderColor: v.border,
          paddingHorizontal: s.px,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          opacity: disabled || loading ? 0.45 : pressed ? 0.82 : 1,
        },
        full ? { alignSelf: 'stretch' } : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} size="small" />
      ) : (
        <>
          {icon ? (
            <Ionicons name={icon} size={s.fs + 2} color={v.fg} style={{ marginRight: 8 }} />
          ) : null}
          <Text style={{ color: v.fg, fontSize: s.fs, fontWeight: '700', letterSpacing: 0.2 }}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export const buttonStyles = StyleSheet.create({ spacer: { marginBottom: 10 } });
