import React, { useEffect, useState } from 'react';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { router } from 'expo-router';
import { RoleGuard } from '../components/RoleGuard';
import { apiErrorMessage, getAccidentReports, listAccidents } from '../services/api';
import { Screen } from '../ui/Screen';
import { PageTitle } from '../ui/Header';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { EmptyState } from '../ui/Misc';
import { colors } from '../theme';
import { timeAgo } from '../utils/timeUtils';
import type { Accident, AccidentReport } from '../types';

interface ReportRow extends AccidentReport {
  accidentDeviceId: string;
}

export default function ReportsScreen() {
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      // Fetch reports from all non-pending incidents (ACKNOWLEDGED, ASSIGNED, RESOLVED)
      const all = (await listAccidents()) as Accident[];
      const withReports = all.filter((a) =>
        a.status === 'ASSIGNED' || a.status === 'RESOLVED' || a.status === 'ACKNOWLEDGED',
      );
      const nested = await Promise.all(
        withReports.map(async (a) => {
          try {
            const reps = await getAccidentReports(a.id);
            return reps.map((r) => ({ ...r, accidentDeviceId: a.deviceId || a.id.slice(0, 8) }));
          } catch {
            return [] as ReportRow[];
          }
        }),
      );
      setRows(
        nested.flat().sort((x, y) => new Date(y.createdAt).getTime() - new Date(x.createdAt).getTime()),
      );
      setError('');
    } catch (e) {
      setError(apiErrorMessage(e));
    }
  };

  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <RoleGuard role="INSTRUCTOR">
      <Screen
        scroll
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
            titleColor={colors.primary}
          />
        }
      >
        <PageTitle title="Team Reports" subtitle={`${rows.length} resolution report${rows.length === 1 ? '' : 's'} · newest first`} />
        {error ? <Text style={{ color: colors.danger, fontSize: 13, marginBottom: 12 }}>{error}</Text> : null}

        {rows.length === 0 && !error ? (
          <EmptyState icon="clipboard-outline" title="No reports yet" hint="Resolution reports submitted by response teams will appear here." />
        ) : (
          rows.map((r) => (
            <Card key={r.id} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <Text style={{ color: colors.text, fontSize: 14, fontWeight: '700' }}>
                  Device {r.accidentDeviceId}
                </Text>
                <Badge
                  label={r.resolved ? 'RESOLVED' : 'IN PROGRESS'}
                  color={r.resolved ? colors.ok : colors.warn}
                  bg={r.resolved ? colors.okSoft : colors.warnSoft}
                />
              </View>
              <Text style={{ color: colors.text, fontSize: 14, lineHeight: 20 }}>{r.reportText}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
                <Text style={{ color: colors.textFaint, fontSize: 11 }}>
                  Worker {r.workerId.slice(0, 8)} · {timeAgo(r.createdAt)}
                </Text>
                <Pressable onPress={() => router.push({ pathname: '/accident/[id]', params: { id: r.accidentId } })}>
                  <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>View incident →</Text>
                </Pressable>
              </View>
            </Card>
          ))
        )}
      </Screen>
    </RoleGuard>
  );
}
