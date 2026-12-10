import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';
import type { IconName } from './ListRow';

/**
 * Compact metric tile for the home screen.
 */
export function Stat({
  icon,
  label,
  value,
  accent = colors.primary,
  accentSoft = colors.primarySoft,
  wide,
}: {
  icon: IconName;
  label: string;
  value: string | number;
  accent?: string;
  accentSoft?: string;
  wide?: boolean;
}) {
  return (
    <View
      style={{
        flex: wide ? 1 : 0.5,
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 16,
        marginRight: wide ? 0 : 12,
        marginBottom: 12,
      }}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: radius.md,
          backgroundColor: accentSoft,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 12,
        }}
      >
        <Ionicons name={icon} size={17} color={accent} />
      </View>
      <Text style={{ color: colors.text, fontSize: 24, fontWeight: '800', letterSpacing: -0.5 }}>{value}</Text>
      <Text style={{ color: colors.textFaint, fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginTop: 3 }}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}
