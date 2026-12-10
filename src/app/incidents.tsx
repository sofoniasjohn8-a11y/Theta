import React, { useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { usePolling } from '../hooks/usePolling';
import { listAccidents } from '../services/api';
import { AccidentCard } from '../components/AccidentCard';
import { Screen } from '../ui/Screen';
import { PageTitle } from '../ui/Header';
import { EmptyState } from '../ui/Misc';
import { colors, radius, statusColors } from '../theme';
import type { Accident, AccidentStatus } from '../types';

const FILTERS: (AccidentStatus | 'ALL')[] = ['ALL', 'PENDING', 'ACKNOWLEDGED', 'ASSIGNED', 'RESOLVED'];

export default function IncidentsScreen() {
  const [filter, setFilter] = useState<AccidentStatus | 'ALL'>('ALL');
  const { data, refresh, refreshing, error } = usePolling<Accident[]>(
    () => listAccidents(filter === 'ALL' ? undefined : filter),
    15000,
  );

  const accidents = data ?? [];

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
        <PageTitle title="Incidents" subtitle={`${accidents.length} total · pull to refresh`} />
      </View>

      <View style={{ paddingLeft: 20 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 20, paddingBottom: 14 }}>
          {FILTERS.map((f) => {
            const active = filter === f;
            const c = statusColors[f] ?? colors.primary;
            return (
              <Pressable
                key={f}
                onPress={() => setFilter(f)}
                style={{
                  backgroundColor: active ? c : colors.surface,
                  borderWidth: 1,
                  borderColor: active ? c : colors.border,
                  borderRadius: radius.pill,
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  marginRight: 8,
                }}
              >
                <Text style={{ color: active ? '#fff' : colors.textDim, fontSize: 12, fontWeight: '700' }}>{f}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {error ? (
        <View style={{ paddingHorizontal: 20, marginBottom: 8 }}>
          <Text style={{ color: colors.danger, fontSize: 13 }}>{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={accidents}
        keyExtractor={(a) => a.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
        ListEmptyComponent={
          <EmptyState
            icon="search-outline"
            title="No incidents found"
            hint={`Nothing matching ${filter !== 'ALL' ? filter.toLowerCase() : 'any filter'} yet.`}
          />
        }
        renderItem={({ item }) => (
          <AccidentCard
            accident={item}
            onPress={() => router.push({ pathname: '/accident/[id]', params: { id: item.id } })}
          />
        )}
      />
    </Screen>
  );
}
