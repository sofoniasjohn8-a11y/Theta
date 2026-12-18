import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { RoleGuard } from '../components/RoleGuard';
import { usePolling } from '../hooks/usePolling';
import { getAccidentReports, listAccidents } from '../services/api';
import { AccidentCard } from '../components/AccidentCard';
import { Screen } from '../ui/Screen';
import { HomeHeader } from '../ui/Header';
import { EmptyState } from '../ui/Misc';
import { Stat } from '../ui/Stat';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { colors, radius } from '../theme';
import { timeAgo } from '../utils/timeUtils';
import type { Accident, AccidentReport } from '../types';

type Tab = 'active' | 'reports';

type ReportRow = AccidentReport & {
  accidentDeviceId: string;
  accidentId: string;
};

export default function TeamPortalScreen() {
  const { worker, signOut } = useAuth();
  const [tab, setTab] = useState<Tab>('active');

  // ── Incidents ──────────────────────────────────────────────────
  const { data, refresh: refreshIncidents, refreshing } = usePolling<Accident[]>(
    () => listAccidents(),
    15000,
  );

  const myActive = useMemo(
    () => (data ?? []).filter((a) => a.status !== 'RESOLVED'),
    [data],
  );

  // ── Reports ────────────────────────────────────────────────────
  const [reports, setReports]           = useState<ReportRow[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);

  const loadReports = async () => {
    if (!data || data.length === 0) return;
    setReportsLoading(true);
    try {
      const nested = await Promise.all(
        data.map(async (a) => {
          try {
            const reps = await getAccidentReports(a.id);
            return reps.map((r) => ({
              ...r,
              accidentDeviceId: a.deviceId || a.id.slice(0, 8),
              accidentId: a.id,
            }));
          } catch {
            return [] as ReportRow[];
          }
        }),
      );
      setReports(
        nested
          .flat()
          .sort((x, y) => new Date(y.createdAt).getTime() - new Date(x.createdAt).getTime()),
      );
    } finally {
      setReportsLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'reports') loadReports();
  }, [tab, data]);

  const emailName = (worker?.email ?? '').split('@')[0];

  return (
    <RoleGuard role="TEAM">
      <Screen padded={false}>

        {/* ── Header ── */}
        <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          <HomeHeader
            name={emailName || 'Team Member'}
            role="TEAM"
            live={myActive.length > 0 ? `${myActive.length} ACTIVE` : undefined}
          />

          {!worker?.team_id ? (
            <View style={styles.noTeamBanner}>
              <Ionicons name="information-circle-outline" size={18} color={colors.warn} style={{ marginRight: 10 }} />
              <Text style={styles.noTeamText}>
                You are not assigned to a team yet. Contact your instructor.
              </Text>
            </View>
          ) : null}

          {/* Stats */}
          <View style={{ flexDirection: 'row', marginTop: 12 }}>
            <Stat icon="warning"       label="Active"  value={myActive.length}  accent={colors.danger} accentSoft={colors.dangerSoft} />
            <Stat icon="document-text" label="Reports" value={reports.length}   accent={colors.primary} accentSoft={colors.primarySoft} />
          </View>

          {/* Tab bar */}
          <View style={styles.tabBar}>
            {(['active', 'reports'] as Tab[]).map((t) => {
              const active = tab === t;
              const label  = t === 'active' ? 'Active Dispatches' : 'Submitted Reports';
              const icon: keyof typeof Ionicons.glyphMap = t === 'active' ? 'warning' : 'document-text';
              return (
                <TouchableOpacity
                  key={t}
                  onPress={() => setTab(t)}
                  activeOpacity={0.8}
                  style={[styles.tab, active && styles.tabActive]}
                >
                  <Ionicons name={icon} size={15} color={active ? colors.primary : colors.textFaint} style={{ marginRight: 6 }} />
                  <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ── Active Dispatches ── */}
        {tab === 'active' ? (
          <FlatList
            data={myActive}
            keyExtractor={(a) => a.id}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48 }}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={refreshIncidents} tintColor={colors.primary} />
            }
            ListEmptyComponent={
              <EmptyState
                icon="sunny-outline"
                title="No active dispatches"
                hint="Your instructor will assign incidents to your team. They will appear here immediately."
              />
            }
            renderItem={({ item }) => (
              <AccidentCard
                accident={item}
                onPress={() => router.push({ pathname: '/accident/[id]', params: { id: item.id } })}
              />
            )}
          />
        ) : (

        /* ── Submitted Reports ── */
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48 }}
            refreshControl={
              <RefreshControl refreshing={reportsLoading} onRefresh={loadReports} tintColor={colors.primary} />
            }
          >
            {reports.length === 0 && !reportsLoading ? (
              <EmptyState
                icon="document-text-outline"
                title="No reports yet"
                hint="Reports your team submits will appear here. Tap a report to view the full incident."
              />
            ) : (
              reports.map((r) => (
                <TouchableOpacity
                  key={r.id}
                  activeOpacity={0.85}
                  onPress={() =>
                    router.push({ pathname: '/accident/[id]', params: { id: r.accidentId } })
                  }
                  style={styles.reportCard}
                >
                  {/* Header */}
                  <View style={styles.reportHeader}>
                    <View style={styles.reportIconWrap}>
                      <Ionicons name="document-text" size={18} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.reportDevice}>Device {r.accidentDeviceId}</Text>
                      <Text style={styles.reportTime}>{timeAgo(r.createdAt)}</Text>
                    </View>
                    <Badge
                      label={r.resolved ? 'RESOLVED' : 'IN PROGRESS'}
                      color={r.resolved ? colors.ok : colors.warn}
                      bg={r.resolved ? colors.okSoft : colors.warnSoft}
                    />
                  </View>

                  {/* Body */}
                  <Text style={styles.reportBody} numberOfLines={3}>{r.reportText}</Text>

                  {/* Footer */}
                  <View style={styles.reportFooter}>
                    <Text style={styles.reportWorker}>
                      Worker {r.workerId.slice(0, 8)}
                    </Text>
                    <View style={styles.reportNavRow}>
                      <Text style={styles.reportNav}>View incident</Text>
                      <Ionicons name="chevron-forward" size={14} color={colors.primary} />
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        )}

        {/* Sign out */}
        <View style={styles.footer}>
          <Button label="Sign Out" icon="log-out-outline" variant="outline" full onPress={() => signOut()} />
        </View>
      </Screen>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  noTeamBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warnSoft,
    borderWidth: 1,
    borderColor: colors.warn + '55',
    borderRadius: radius.md,
    padding: 12,
    marginTop: 4,
  },
  noTeamText: { color: colors.warn, fontSize: 13, flex: 1, lineHeight: 18 },

  /* Tab bar */
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    marginTop: 14,
    marginBottom: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: radius.md,
  },
  tabActive:      { backgroundColor: colors.primarySoft },
  tabLabel:       { fontSize: 12, fontWeight: '700', color: colors.textFaint },
  tabLabelActive: { color: colors.primary },

  /* Report cards */
  reportCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
    marginTop: 8,
  },
  reportHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  reportIconWrap: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  reportDevice:  { color: colors.text,     fontSize: 14, fontWeight: '700' },
  reportTime:    { color: colors.textFaint, fontSize: 12, marginTop: 2 },
  reportBody:    { color: colors.textDim,   fontSize: 14, lineHeight: 20, marginBottom: 12 },
  reportFooter:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reportWorker:  { color: colors.textFaint, fontSize: 11 },
  reportNavRow:  { flexDirection: 'row', alignItems: 'center' },
  reportNav:     { color: colors.primary,   fontSize: 12, fontWeight: '700', marginRight: 2 },

  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
});
