import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { RoleGuard } from '../components/RoleGuard';
import { usePolling } from '../hooks/usePolling';
import { getAccident, listAccidents } from '../services/api';
import { AccidentCard } from '../components/AccidentCard';
import { Screen } from '../ui/Screen';
import { HomeHeader } from '../ui/Header';
import { Segmented, EmptyState } from '../ui/Misc';
import { Stat } from '../ui/Stat';
import { Button } from '../ui/Button';
import { colors, radius } from '../theme';
import type { Accident } from '../types';

export default function TeamPortalScreen() {
  const { worker, signOut } = useAuth();
  const [tab, setTab] = useState('active');

  // Fetch full details for each incident so we have the assignments[] array
  const fetchMyIncidents = async (): Promise<Accident[]> => {
    const all = await listAccidents();
    const active = all.filter((a) => a.status !== 'RESOLVED');
    const detailed = await Promise.all(
      active.map((a) => getAccident(a.id).catch(() => a)),
    );
    const resolved = all.filter((a) => a.status === 'RESOLVED');
    return [...detailed, ...resolved];
  };

  const { data, refresh, refreshing } = usePolling<Accident[]>(
    fetchMyIncidents,
    15000,
  );

  const { myActive, myResolved } = useMemo(() => {
    const all    = data ?? [];
    const teamId = worker?.team_id;
    if (!teamId) return { myActive: [], myResolved: [] };

    const mine = all.filter((a) => {
      // Check assignments array (from full detail fetch)
      if (a.assignments && a.assignments.length > 0) {
        return a.assignments.some((asgn) => asgn.team_id === teamId);
      }
      // Fallback to assignedTeamId
      return a.assignedTeamId === teamId;
    });

    return {
      myActive:   mine.filter((a) => a.status !== 'RESOLVED'),
      myResolved: mine.filter((a) => a.status === 'RESOLVED'),
    };
  }, [data, worker?.team_id]);

  const emailName = (worker?.email ?? '').split('@')[0];
  const incidents = tab === 'active' ? myActive : myResolved;

  return (
    <RoleGuard role="TEAM">
      <Screen padded={false}>
        <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          <HomeHeader
            name={emailName || 'Team Member'}
            role="TEAM"
            live={myActive.length > 0 ? `${myActive.length} ACTIVE` : undefined}
          />

          {/* Team assignment notice if no team */}
          {!worker?.team_id ? (
            <View style={styles.noTeamBanner}>
              <Ionicons name="information-circle-outline" size={18} color={colors.warn} style={{ marginRight: 10 }} />
              <Text style={styles.noTeamText}>
                You are not assigned to a team yet. Contact your instructor to be assigned.
              </Text>
            </View>
          ) : (
            <View style={styles.teamBadge}>
              <Ionicons name="people" size={15} color={colors.info} style={{ marginRight: 8 }} />
              <Text style={styles.teamBadgeText}>
                Team ID: {worker.team_id.slice(0, 12)}
              </Text>
            </View>
          )}

          {/* Stats */}
          <View style={{ flexDirection: 'row', marginTop: 12 }}>
            <Stat
              icon="warning"
              label="Active"
              value={myActive.length}
              accent={colors.danger}
              accentSoft={colors.dangerSoft}
            />
            <Stat
              icon="checkmark-done"
              label="Completed"
              value={myResolved.length}
              accent={colors.ok}
              accentSoft={colors.okSoft}
            />
          </View>

          <View style={{ marginVertical: 14 }}>
            <Segmented
              options={[
                { key: 'active',  label: 'Active Dispatches' },
                { key: 'history', label: 'History'           },
              ]}
              value={tab}
              onChange={setTab}
            />
          </View>
        </View>

        <FlatList
          data={incidents}
          keyExtractor={(a) => a.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            !worker?.team_id ? (
              <EmptyState
                icon="people-outline"
                title="No team assigned"
                hint="Ask your instructor to assign you to a team. Incidents will appear here once you are dispatched."
              />
            ) : tab === 'active' ? (
              <EmptyState
                icon="sunny-outline"
                title="No active dispatches"
                hint="Your instructor will assign incidents to your team. They will appear here immediately."
              />
            ) : (
              <EmptyState
                icon="archive-outline"
                title="No completed dispatches"
                hint="Incidents your team resolves will be archived here."
              />
            )
          }
          renderItem={({ item }) => (
            <AccidentCard
              accident={item}
              onPress={() =>
                router.push({ pathname: '/accident/[id]', params: { id: item.id } })
              }
            />
          )}
        />

        <View style={styles.footer}>
          <Button
            label="Sign Out"
            icon="log-out-outline"
            variant="outline"
            full
            onPress={() => signOut()}
          />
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
  noTeamText: {
    color: colors.warn,
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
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
  teamBadgeText: {
    color: colors.info,
    fontSize: 12,
    fontWeight: '700',
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
});
