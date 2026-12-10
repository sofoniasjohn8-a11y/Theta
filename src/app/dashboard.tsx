import React, { useEffect, useRef } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { RoleGuard } from '../components/RoleGuard';
import { usePolling } from '../hooks/usePolling';
import { listAccidents } from '../services/api';
import { alertNewIncident } from '../services/notifications';
import { AccidentCard } from '../components/AccidentCard';
import { Screen } from '../ui/Screen';
import { PageTitle } from '../ui/Header';
import { EmptyState } from '../ui/Misc';
import { colors } from '../theme';
import type { Accident } from '../types';

const POLL_MS = 5000;

export default function DashboardScreen() {
  const { data, refresh, refreshing } = usePolling<Accident[]>(
    () => listAccidents('PENDING'),
    POLL_MS,
  );
  const knownIds = useRef<Set<string>>(new Set());
  const primed = useRef(false);

  // Alert only on incidents that appear after the first load.
  useEffect(() => {
    if (!data) return;
    const incoming = new Set(data.map((a) => a.id));
    if (primed.current) {
      const fresh = data.filter((a) => !knownIds.current.has(a.id));
      if (fresh.length > 0) {
        alertNewIncident(fresh.length, fresh[0].deviceId);
      }
    } else {
      primed.current = true;
    }
    knownIds.current = incoming;
  }, [data]);

  const pending = data ?? [];

  return (
    <RoleGuard role="INSTRUCTOR">
      <Screen padded={false}>
        <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          <PageTitle
            title="Command Center"
            subtitle={`${pending.length} pending · auto-refresh every 5s`}
          />
        </View>

        <FlatList
          data={pending}
          keyExtractor={(a) => a.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
          ListEmptyComponent={
            <EmptyState
              icon="shield-checkmark-outline"
              title="All clear"
              hint="No pending emergencies. New incidents appear here within seconds."
            />
          }
          renderItem={({ item }) => (
            <AccidentCard
              accident={item}
              onPress={() =>
                router.push({
                  pathname: '/accident/[id]',
                  params: { id: item.id },
                })
              }
            />
          )}
        />
      </Screen>
    </RoleGuard>
  );
}
