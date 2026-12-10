import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';

/** Empty state with icon and message. */
export function EmptyState({ icon = 'document-outline', title, hint }: { icon?: keyof typeof Ionicons.glyphMap; title: string; hint?: string }) {
  return (
    <View style={{ alignItems: 'center', marginTop: 56, paddingHorizontal: 32 }}>
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: radius.pill,
          backgroundColor: colors.surfaceRaised,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 18,
        }}
      >
        <Ionicons name={icon as any} size={26} color={colors.textFaint} />
      </View>
      <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700', textAlign: 'center' }}>{title}</Text>
      {hint ? (
        <Text style={{ color: colors.textFaint, fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19 }}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/** Segmented control used on the team portal / lists. */
export function Segmented({
  options,
  value,
  onChange,
}: {
  options: { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 4,
      }}
    >
      {options.map((o) => {
        const active = o.key === value;
        return (
          <View key={o.key} style={{ flex: 1 }}>
            {active ? (
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: 0,
                  right: 0,
                  backgroundColor: colors.primary,
                  borderRadius: radius.sm,
                }}
              />
            ) : null}
            <Text
              onPress={() => onChange(o.key)}
              style={{
                textAlign: 'center',
                paddingVertical: 9,
                color: active ? '#fff' : colors.textDim,
                fontSize: 13,
                fontWeight: '700',
              }}
            >
              {o.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
