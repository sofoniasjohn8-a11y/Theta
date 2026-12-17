import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { usePolling } from '../hooks/usePolling';
import { listAccidents } from '../services/api';
import { AccidentCard } from '../components/AccidentCard';
import { Screen } from '../ui/Screen';
import { PageTitle } from '../ui/Header';
import { EmptyState } from '../ui/Misc';
import { colors, radius, statusColors, statusSoft } from '../theme';
import type { Accident, AccidentStatus } from '../types';

type IconName = keyof typeof Ionicons.glyphMap;

const TABS: { status: AccidentStatus; label: string; icon: IconName }[] = [
  { status: 'PENDING',      label: 'Pending',      icon: 'alert-circle'   },
  { status: 'ACKNOWLEDGED', label: 'Acknowledged',  icon: 'eye-outline'    },
  { status: 'ASSIGNED',     label: 'Assigned',      icon: 'people-outline' },
  { status: 'RESOLVED',     label: 'Resolved',      icon: 'checkmark-done' },
];

export default function IncidentsScreen() {
  const [activeTab, setActiveTab] = useState<AccidentStatus>('PENDING');

  const { data, refresh, refreshing, error } = usePolling<Accident[]>(
    () => listAccidents(),
    15000,
  );

  // Count per status for the badge on each tab
  const counts = useMemo(() => {
    const all = data ?? [];
    return {
      PENDING:      all.filter((a) => a.status === 'PENDING').length,
      ACKNOWLEDGED: all.filter((a) => a.status === 'ACKNOWLEDGED').length,
      ASSIGNED:     all.filter((a) => a.status === 'ASSIGNED').length,
      RESOLVED:     all.filter((a) => a.status === 'RESOLVED').length,
    };
  }, [data]);

  const filtered = useMemo(
    () => (data ?? []).filter((a) => a.status === activeTab),
    [data, activeTab],
  );

  const activeColor = statusColors[activeTab];
  const activeSoft  = statusSoft[activeTab];

  return (
    <Screen padded={false}>
      {/* Header */}
      <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
        <PageTitle title="Incidents" subtitle="Tap a tab to filter by status" />
        {error ? (
          <Text style={{ color: colors.danger, fontSize: 13, marginBottom: 8 }}>{error}</Text>
        ) : null}
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const active = tab.status === activeTab;
          const color  = statusColors[tab.status];
          const soft   = statusSoft[tab.status];
          const count  = counts[tab.status];
          return (
            <TouchableOpacity
              key={tab.status}
              onPress={() => setActiveTab(tab.status)}
              activeOpacity={0.8}
              style={[
                styles.tab,
                active
                  ? { backgroundColor: soft, borderBottomWidth: 2, borderBottomColor: color }
                  : { borderBottomWidth: 2, borderBottomColor: 'transparent' },
              ]}
            >
              <Ionicons
                name={tab.icon}
                size={16}
                color={active ? color : colors.textFaint}
                style={{ marginBottom: 4 }}
              />
              <Text
                style={[
                  styles.tabLabel,
                  { color: active ? color : colors.textFaint },
                ]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
              {count > 0 ? (
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: active ? color : colors.borderStrong },
                  ]}
                >
                  <Text style={styles.badgeText}>{count}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={(a) => a.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon={
              activeTab === 'PENDING'      ? 'alert-circle-outline'  :
              activeTab === 'ACKNOWLEDGED' ? 'eye-off-outline'        :
              activeTab === 'ASSIGNED'     ? 'people-outline'         :
                                             'checkmark-done-outline'
            }
            title={`No ${TABS.find((t) => t.status === activeTab)?.label.toLowerCase()} incidents`}
            hint={
              activeTab === 'PENDING'
                ? 'New accidents reported by ESP32 devices will appear here.'
                : 'Nothing here yet.'
            }
          />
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    marginBottom: 4,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    position: 'relative',
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
  },
});
