import React from 'react';
import { Text, View, ViewStyle } from 'react-native';
import { colors, radius, statusColors, statusSoft } from '../theme';

export function Badge({
  label,
  color = colors.primary,
  bg = colors.primarySoft,
  style,
}: {
  label: string;
  color?: string;
  bg?: string;
  style?: ViewStyle;
}) {
  return (
    <View
      style={{
        backgroundColor: bg,
        borderRadius: radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderWidth: 1,
        borderColor: color + '55',
        alignSelf: 'flex-start',
        ...style,
      }}
    >
      <Text style={{ color, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 }}>{label}</Text>
    </View>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge label={status} color={statusColors[status] ?? colors.textDim} bg={statusSoft[status] ?? 'rgba(140,160,181,0.12)'} />;
}
