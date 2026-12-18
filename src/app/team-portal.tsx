import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { RoleGuard } from '../components/RoleGuard';
import { usePolling } from '../hooks/usePolling';
import { apiErrorMessage, getAccidentReports, listAccidents } from '../services/api';
import { AccidentCard } from '../components/AccidentCard';
import { Screen } from '../ui/Screen';
import { HomeHeader } from '../ui/Header';
import { EmptyState } from '../ui/Misc';
import { Stat } from '../ui/Stat';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { colors, radius, statusColors, statusSoft } from '../theme';
import { timeAgo } from '../utils/timeUtils';
import type { Accident, AccidentReport } from '../types';

type Tab = 'active' | 'history' | 'reports';

type ReportRow = AccidentReport & { accidentDeviceId: string; accidentId: string };

// ─── Tab bar ─────────────────────────────────────────────────────────────────

function TabBar({
  tab,
  setTab,
  counts,
}: {
  tab: Tab;
  setTab: (t: Tab) => void;
  counts: { active: number; history: number; reports: number };
}) {
  const TABS: { key: Tab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { key: 'active',  label: 'Active',   icon: 'warning'           },
    { key: 'history', label: 'History',  icon: 'archive-outline'   },
    { key: 'reports', label: 'Reports',  icon: 'document-text'     },
  ];

  return (
    <View style={tabStyles.bar}>
      {TABS.map((t) => {
        const active = tab === t.key;
        const count  = counts[t.key];
        return (
          <TouchableOpacity
            key={t.key}
            onPress={() => setTab(t.key)}
            activeOpacity={0.8}
            style={[tabStyles.tab, active && tabStyles.tabActive]}
          >
            <Ionicons
              name={t.icon}
              size={16}
              color={active ? colors.primary : colors.textFaint}
              style={{ marginBottom: 3 }}
            />
            <Text style={[tabStyles.label, active && tabStyles.labelActive]}>
              {t.label}
            </Text>
            {count > 0 ? (
              <View style={[tabStyles.badge, active ? tabStyles.badgeActive : tabStyles.badgeIdle]}>
                <Text style={tabStyles.badgeText}>{count}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─── Main screen ─────────────────────────────────────────────────────────────

export default function TeamPortalScreen() {
  const { worker, signOut } = useAuth();
  const [tab, setTab] = useState<Tab>('active');

  // Incidents
  const { data, refresh: refreshIncidents, refreshing: refreshingIncidents } = usePolling<Accident[]>(
    () => listAccidents(),
    15000,
  );

  const { myActive, myResolved } = useMemo(() => {
    const all = data ?? [];
    return {
      myActive:   all.filter((a) => a.status !== 'RESOLVED'),
      myResolved: all.filter((a) => a.status === 'RESOLVED'),
    };
  }, [data]);

  // Reports — fetch all reports for every assigned incident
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
        nested.flat().sort((x, y) =>
          new Date(y.createdAt).getTime() - new Date(x.createdAt).getTime(),
        ),
      );
    } finally {
      setReportsLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'reports') loadReports();
  }, [tab, data]);

  const emailName  = (worker?.email ?? '').split('@')[0];
  const incidents  = tab === 'active' ? myActive : myResolved;

  return (
    <RoleGuard role="TEAM">
      <Screen padded={false}>
        {/* Header */}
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
          ) : (
            <View style={styles.teamBadge}>
              <Ionicons name="people" size={15} color={colors.info} style={{ marginRight: 8 }} />
              <Text style={styles.teamBadgeText}>{worker.team_id.slice(0, 12)}</Text>
            </View>
          )}

          {/* Stats */}
          <View style={{ flexDirection: 'row', marginTop: 12 }}>
            <Stat icon="warning"        label="Active"    value={myActive.length}   accent={colors.danger} accentSoft={colors.dangerSoft} />
            <Stat icon="checkmark-done" label="Completed" value={myResolved.length} accent={colors.ok}     accentSoft={colors.okSoft}     />
          </View>

          {/* Tab bar */}
          <TabBar
            tab={tab}
            setTab={setTab}
            counts={{ active: myActive.length, history: myResolved.length, reports: reports.length }}
          />
        </View>

        {/* ── Active / History tabs ── */}
        {tab !== 'reports' ? (
          <FlatList
            data={incidents}
            keyExtractor={(a) => a.id}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
            refreshControl={
              <RefreshControl refreshing={refreshingIncidents} onRefresh={refreshIncidents} tintColor={colors.primary} />
            }
            ListEmptyComponent={
              !worker?.team_id ? (
                <EmptyState icon="people-outline" title="No team assigned" hint="Ask your instructor to assign you to a team." />
              ) : tab === 'active' ? (
                <EmptyState icon="sunny-outline" title="No active dispatches" hint="Your instructor will assign incidents to your team." />
              ) : (
                <EmptyState icon="archive-outline" title="No completed dispatches" hint="Resolved incidents will appear here." />
              )
            }
            renderItem={({ item }) => (
              <AccidentCard
                accident={item}
                onPress={() => router.push({ pathname: '/accident/[id]', params: { id: item.id } })}
              />
            )}
          />
        ) : (

        /* ── Reports tab ── */
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48 }}
            refreshControl={
              <RefreshControl refreshing={reportsLoading} onRefresh={loadReports} tintColor={colors.primary} />
            }
          >
            {reports.length === 0 && !reportsLoading ? (
              <EmptyState
                icon="document-text-outline"
                title="No reports submitted yet"
                hint="Reports your team submits for incidents will appear here."
              />
            ) : (
              reports.map((r) => (
                <View key={r.id} style={styles.reportCard}>
                  {/* Header row */}
                  <View style={styles.reportHeader}>
                    <View style={styles.reportIconWrap}>
                      <Ionicons name="document-text" size={18} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.reportDevice}>
                        Device {r.accidentDeviceId}
                      </Text>
                      <Text style={styles.reportTime}>{timeAgo(r.createdAt)}</Text>
                    </View>
                    <Badge
                      label={r.resolved ? 'RESOLVED' : 'IN PROGRESS'}
                      color={r.resolved ? colors.ok : colors.warn}
                      bg={r.resolved ? colors.okSoft : colors.warnSoft}
                    />
                  </View>

                  {/* Report body */}
                  <Text style={styles.reportBody}>{r.reportText}</Text>

                  {/* Footer */}
                  <View style={styles.reportFooter}>
                    <Text style={styles.reportWorker}>
                      Submitted by worker {r.workerId.slice(0, 8)}
                    </Text>
                    <TouchableOpacity
                      onPress={() =>
                        router.push({ pathname: '/accident/[id]', params: { id: r.accidentId } })
                      }
                    >
                      <Text style={styles.reportLink}>View incident →</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        )}

        {/* Footer sign out */}
        <View style={styles.footer}>
          <Button label="Sign Out" icon="log-out-outline" variant="outline" full onPress={() => signOut()} />
        </View>
      </Screen>
    </RoleGuard>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const tabStyles = StyleSheet.create({
  bar: {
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
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: radius.md,
    position: 'relative',
  },
  tabActive: { backgroundColor: colors.primarySoft },
  label: { fontSize: 11, fontWeight: '700', color: colors.textFaint },
  labelActive: { color: colors.primary },
  badge: {
    position: 'absolute',
    top: 4,
    right: 8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeActive: { backgroundColor: colors.primary },
  badgeIdle:   { backgroundColor: colors.borderStrong },
  badgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
});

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
  teamBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.infoSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  teamBadgeText: { color: colors.info, fontSize: 12, fontWeight: '700' },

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
  reportHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  reportIconWrap: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  reportDevice: { color: colors.text, fontSize: 14, fontWeight: '700' },
  reportTime: { color: colors.textFaint, fontSize: 12, marginTop: 2 },
  reportBody: { color: colors.textDim, fontSize: 14, lineHeight: 20, marginBottom: 12 },
  reportFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reportWorker: { color: colors.textFaint, fontSize: 11 },
  reportLink: { color: colors.primary, fontSize: 12, fontWeight: '700' },

  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
});
