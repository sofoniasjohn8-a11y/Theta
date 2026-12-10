import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius } from '../theme';
import { Badge } from './Badge';

/**
 * Home hero header.
 * Pass `onProfilePress` to make the avatar tile tappable (opens the profile sheet).
 */
export function HomeHeader({
  name,
  role,
  live,
  onProfilePress,
}: {
  name: string;
  role: string;
  live?: string;
  onProfilePress?: () => void;
}) {
  const initials = name
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const AvatarWrap = onProfilePress ? TouchableOpacity : View;

  return (
    <View style={styles.wrap}>
      <AvatarWrap
        onPress={onProfilePress}
        activeOpacity={0.75}
        style={styles.avatarTile}
      >
        <Text style={styles.initials}>{initials || '?'}</Text>
        {/* Small indicator dot so users know it's tappable */}
        {onProfilePress ? <View style={styles.tapDot} /> : null}
      </AvatarWrap>

      <View style={{ flex: 1 }}>
        <Text style={styles.roleLabel}>
          {role === 'INSTRUCTOR' ? 'INSTRUCTOR' : 'RESPONSE TEAM'}
        </Text>
        <Text style={styles.name} numberOfLines={1}>{name}</Text>
      </View>

      {live ? (
        <View style={styles.livePill}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>{live}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** Simple page title block for subpages. */
export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={styles.pageTitle}>{title}</Text>
      {subtitle ? <Text style={styles.pageSub}>{subtitle}</Text> : null}
    </View>
  );
}

export function RoleChip({ role }: { role: string }) {
  return <Badge label={role} color="#A5B4FC" bg={colors.primarySoft} />;
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  avatarTile: {
    width: 54,
    height: 54,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
    borderWidth: 1.5,
    borderColor: colors.primary + '66',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  initials: { color: '#A5B4FC', fontSize: 18, fontWeight: '800' },
  tapDot: {
    position: 'absolute',
    bottom: 3,
    right: 3,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.ok,
    borderWidth: 1.5,
    borderColor: colors.bg,
  },
  roleLabel: { color: colors.textFaint, fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  name: { color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 1 },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.danger + '55',
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.danger, marginRight: 6 },
  liveText: { color: colors.danger, fontSize: 11, fontWeight: '800', letterSpacing: 0.3 },
  pageTitle: { color: colors.text, fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  pageSub: { color: colors.textFaint, fontSize: 13, marginTop: 3 },
});
