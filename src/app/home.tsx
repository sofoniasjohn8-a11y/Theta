import React, { useMemo, useState } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { RoleGuard } from '../components/RoleGuard';
import { ProfileSheet } from '../components/ProfileSheet';
import { usePolling } from '../hooks/usePolling';
import { listAccidents, listTeams } from '../services/api';
import { Screen } from '../ui/Screen';
import { HomeHeader } from '../ui/Header';
import { Card, SectionTitle } from '../ui/Card';
import { Stat } from '../ui/Stat';
import { Badge } from '../ui/Badge';
import { colors, radius } from '../theme';
import type { Accident, Team } from '../types';

const GAP = 12;
const TILE_W = (Dimensions.get('window').width - 40 - GAP) / 2; // 40 = 2×20 padding

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

type IconName = keyof typeof Ionicons.glyphMap;

function QuickAction({
  icon,
  title,
  subtitle,
  onPress,
  accent,
  soft,
}: {
  icon: IconName;
  title: string;
  subtitle: string;
  onPress: () => void;
  accent: string;
  soft: string;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[styles.tile, { width: TILE_W }]}
    >
      <View style={[styles.tileIcon, { backgroundColor: soft }]}>
        <Ionicons name={icon} size={19} color={accent} />
      </View>
      <Text style={styles.tileTitle}>{title}</Text>
      <Text style={styles.tileSub}>{subtitle}</Text>
    </TouchableOpacity>
  );
}

const ACTIONS: {
  icon: IconName;
  title: string;
  subtitle: string;
  accent: string;
  soft: string;
  href: string;
}[] = [
  { icon: 'warning', title: 'Command', subtitle: 'Live pending incidents', accent: colors.danger, soft: colors.dangerSoft, href: '/dashboard' },
  { icon: 'list', title: 'Incidents', subtitle: 'Filter & history', accent: colors.primary, soft: colors.primarySoft, href: '/incidents' },
  { icon: 'people', title: 'Teams', subtitle: 'Manage response units', accent: colors.info, soft: colors.infoSoft, href: '/teams' },
  { icon: 'person-add', title: 'Workers', subtitle: 'Register & assign', accent: colors.warn, soft: colors.warnSoft, href: '/workers' },
  { icon: 'clipboard', title: 'Reports', subtitle: 'Review team reports', accent: colors.ok, soft: colors.okSoft, href: '/reports' },
  { icon: 'settings', title: 'Settings', subtitle: 'App & session', accent: colors.textDim, soft: 'rgba(140,160,181,0.12)', href: '/settings' },
];

export default function HomeScreen() {
  const { worker } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const { data: accidents } = usePolling<Accident[]>(() => listAccidents(), 10000);
  const { data: teams } = usePolling<Team[]>(() => listTeams(), 30000);

  const stats = useMemo(() => {
    const all = accidents ?? [];
    return {
      pending: all.filter((a) => a.status === 'PENDING').length,
      active: all.filter((a) => a.status === 'ACKNOWLEDGED' || a.status === 'ASSIGNED').length,
      resolved: all.filter((a) => a.status === 'RESOLVED').length,
      teams: teams?.length ?? 0,
    };
  }, [accidents, teams]);

  const emailName = (worker?.email ?? '').split('@')[0];

  return (
    <RoleGuard role="INSTRUCTOR">
      <Screen scroll>
        {/* Header */}
        <HomeHeader
          name={`${greeting()}, ${emailName || 'Instructor'}`}
          role="INSTRUCTOR"
          live={stats.pending > 0 ? `${stats.pending} LIVE` : undefined}
          onProfilePress={() => setProfileOpen(true)}
        />

        <ProfileSheet visible={profileOpen} onClose={() => setProfileOpen(false)} />

        {/* Alert / clear banner */}
        {stats.pending > 0 ? (
          <Pressable onPress={() => router.push('/dashboard')}>
            <Card style={styles.alertCard}>
              <View style={styles.alertIcon}>
                <Ionicons name="warning" size={22} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.alertTitle}>
                  {stats.pending} pending emergenc{stats.pending === 1 ? 'y' : 'ies'}
                </Text>
                <Text style={styles.alertSub}>Tap to open the command center</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.danger} />
            </Card>
          </Pressable>
        ) : (
          <Card style={styles.clearCard}>
            <View style={styles.clearIcon}>
              <Ionicons name="shield-checkmark" size={22} color={colors.ok} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.clearTitle}>All clear</Text>
              <Text style={styles.clearSub}>No pending emergencies right now</Text>
            </View>
          </Card>
        )}

        {/* Stats grid */}
        <SectionTitle title="Overview" style={{ marginTop: 16 }} />
        <View style={styles.statsRow}>
          <Stat icon="alert-circle" label="Pending" value={stats.pending} accent={colors.danger} accentSoft={colors.dangerSoft} />
          <Stat icon="navigate" label="In field" value={stats.active} accent={colors.warn} accentSoft={colors.warnSoft} />
        </View>
        <View style={styles.statsRow}>
          <Stat icon="checkmark-done" label="Resolved" value={stats.resolved} accent={colors.ok} accentSoft={colors.okSoft} />
          <Stat icon="people" label="Teams" value={stats.teams} accent={colors.info} accentSoft={colors.infoSoft} />
        </View>

        {/* Quick actions — explicit pixel widths so they render inside ScrollView */}
        <SectionTitle title="Quick actions" />
        <View style={styles.grid}>
          {ACTIONS.map((a) => (
            <QuickAction
              key={a.href}
              icon={a.icon}
              title={a.title}
              subtitle={a.subtitle}
              accent={a.accent}
              soft={a.soft}
              onPress={() => router.push(a.href as any)}
            />
          ))}
        </View>

        {/* System status */}
        <Card style={styles.statusCard}>
          <Text style={styles.statusLabel}>System status</Text>
          <Badge label="ONLINE" color={colors.ok} bg={colors.okSoft} />
        </Card>
      </Screen>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: 'row',
    marginBottom: 0,
  },

  /* Quick-action grid */
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
    marginBottom: 16,
  },
  tile: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  tileIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  tileTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  tileSub: {
    color: colors.textFaint,
    fontSize: 12,
    marginTop: 3,
    lineHeight: 16,
  },

  /* Alert banner */
  alertCard: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.danger + '66',
    flexDirection: 'row',
    alignItems: 'center',
  },
  alertIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  alertTitle: { color: colors.danger, fontSize: 15, fontWeight: '800' },
  alertSub: { color: colors.textDim, fontSize: 12, marginTop: 2 },

  /* Clear banner */
  clearCard: { flexDirection: 'row', alignItems: 'center' },
  clearIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.okSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  clearTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  clearSub: { color: colors.textFaint, fontSize: 12, marginTop: 2 },

  /* Status bar */
  statusCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statusLabel: { color: colors.textDim, fontSize: 13 },
});
