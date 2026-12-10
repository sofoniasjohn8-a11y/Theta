import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { RoleGuard } from '../components/RoleGuard';
import { usePolling } from '../hooks/usePolling';
import { listAccidents } from '../services/api';
import { AccidentCard } from '../components/AccidentCard';
import { Screen } from '../ui/Screen';
import { HomeHeader } from '../ui/Header';
import { Segmented, EmptyState } from '../ui/Misc';
import { Stat } from '../ui/Stat';
import { Button } from '../ui/Button';
import { colors } from '../theme';
import type { Accident } from '../types';

export default function TeamPortalScreen() {
  const { worker, signOut } = useAuth();
  const [tab, setTab] = useState('active');
  const { data, refresh, refreshing } = usePolling<Accident[]>(() => listAccidents(), 10000);

  const { active, resolved } = useMemo(() => {
    const all = data ?? [];
    return {
      active: all.filter((a) => a.status !== 'RESOLVED'),
      resolved: all.filter((a) => a.status === 'RESOLVED'),
    };
  }, [data]);

  const emailName = (worker?.email ?? '').split('@')[0];
  const incidents = tab === 'active' ? active : resolved;

  return (
    <RoleGuard role="TEAM">
      <Screen padded={false}>
        <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          <HomeHeader name={emailName || 'Team'} role="TEAM" live={active.length > 0 ? 'ON DUTY' : undefined} />

          <View style={{ flexDirection: 'row' }}>
            <Stat icon="warning" label="Dispatches" value={active.length} accent={colors.danger} accentSoft={colors.dangerSoft} />
            <Stat icon="checkmark-done" label="Completed" value={resolved.length} accent={colors.ok} accentSoft={colors.okSoft} />
          </View>

          <View style={{ marginVertical: 16 }}>
            <Segmented
              options={[
                { key: 'active', label: 'Active Dispatches' },
                { key: 'history', label: 'History' },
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
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
          ListEmptyComponent={
            <EmptyState
              icon={tab === 'active' ? 'sunny-outline' : 'archive-outline'}
              title={tab === 'active' ? 'No active dispatches' : 'No completed dispatches'}
              hint={tab === 'active' ? 'New assignments from your instructor will appear here.' : 'Dispatches you resolve will be archived here.'}
            />
          }
          renderItem={({ item }) => (
            <AccidentCard
              accident={item}
              onPress={() => router.push({ pathname: '/accident/[id]', params: { id: item.id } })}
            />
          )}
        />

        <View style={{ padding: 20, borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
          <Button label="Sign Out" icon="log-out-outline" variant="outline" full onPress={() => signOut()} />
        </View>
      </Screen>
    </RoleGuard>
  );
}
