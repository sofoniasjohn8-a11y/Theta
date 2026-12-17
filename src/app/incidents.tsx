import React, { useMemo } from 'react';
import { RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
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

const STATUS_META: {
  status: AccidentStatus;
  label: string;
  icon: IconName;
}[] = [
  { status: 'PENDING',      label: 'Pending',      icon: 'alert-circle'      },
  { status: 'ACKNOWLEDGED', label: 'Acknowledged',  icon: 'eye-outline'       },
  { status: 'ASSIGNED',     label: 'Assigned',      icon: 'people-outline'    },
  { status: 'RESOLVED',     label: 'Resolved',      icon: 'checkmark-done'    },
];

export default function IncidentsScreen() {
  const { data, refresh, refreshing, error } = usePolling<Accident[]>(
    () => listAccidents(),
    15000,
  );

  const sections = useMemo(() => {
    const all = data ?? [];
    return STATUS_META
      .map(({ status, label, icon }) => ({
        status,
        label,
        icon,
        data: all.filter((a) => a.status === status),
      }))
      .filter((s) => s.data.length > 0); // hide empty sections
  }, [data]);

  const total = data?.length ?? 0;

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
        <PageTitle
          title="Incidents"
          subtitle={`${total} total · grouped by status`}
        />
        {error ? (
          <Text style={{ color: colors.danger, fontSize: 13, marginBottom: 8 }}>{error}</Text>
        ) : null}
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48 }}
        stickySectionHeadersEnabled={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="documents-outline"
            title="No incidents yet"
            hint="Accidents reported by ESP32 devices will appear here grouped by their status."
          />
        }
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <View
              style={[
                styles.sectionIconWrap,
                { backgroundColor: statusSoft[section.status] },
              ]}
            >
              <Ionicons
                name={section.icon}
                size={15}
                color={statusColors[section.status]}
              />
            </View>
            <Text
              style={[
                styles.sectionLabel,
                { color: statusColors[section.status] },
              ]}
            >
              {section.label.toUpperCase()}
            </Text>
            <View
              style={[
                styles.sectionCount,
                { backgroundColor: statusSoft[section.status] },
              ]}
            >
              <Text
                style={[
                  styles.sectionCountText,
                  { color: statusColors[section.status] },
                ]}
              >
                {section.data.length}
              </Text>
            </View>
          </View>
        )}
        renderItem={({ item }) => (
          <AccidentCard
            accident={item}
            onPress={() =>
              router.push({ pathname: '/accident/[id]', params: { id: item.id } })
            }
          />
        )}
        SectionSeparatorComponent={() => <View style={{ height: 8 }} />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 10,
  },
  sectionIconWrap: {
    width: 28,
    height: 28,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
    flex: 1,
  },
  sectionCount: {
    minWidth: 24,
    height: 24,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  sectionCountText: {
    fontSize: 12,
    fontWeight: '800',
  },
});
