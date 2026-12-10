import React from 'react';
import { ScrollView, StyleProp, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme';

/**
 * Standard page scaffold: safe areas + optional scroll.
 */
export function Screen({
  children,
  scroll = false,
  style,
  padded = true,
  refreshControl,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  refreshControl?: React.ReactNode;
}) {
  const inner = scroll ? (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[padded ? { padding: 20, paddingBottom: 48 } : null, style as any]}
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl as any}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1 }, padded ? { padding: 20 } : null, style]}>{children}</View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      {inner}
    </SafeAreaView>
  );
}
