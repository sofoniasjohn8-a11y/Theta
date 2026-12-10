import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import {
  apiErrorMessage,
  assignTeams,
  getAccident,
  getAccidentReports,
  listTeams,
  submitReport,
  updateAccidentStatus,
} from '../../services/api';
import { Screen } from '../../ui/Screen';
import { PageTitle } from '../../ui/Header';
import { Card, SectionTitle } from '../../ui/Card';
import { StatusBadge, Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/Misc';
import { colors, radius, statusColors } from '../../theme';
import { timeAgo } from '../../utils/timeUtils';
import type { Accident, AccidentReport, AccidentStatus, Team } from '../../types';

const STATUS_FLOW: AccidentStatus[] = ['PENDING', 'ACKNOWLEDGED', 'ASSIGNED', 'RESOLVED'];

/** Horizontal status stepper. */
function StatusStepper({ current }: { current: AccidentStatus }) {
  const idx = STATUS_FLOW.indexOf(current);
  return (
    <View style={{ flexDirection: 'row', marginTop: 4 }}>
      {STATUS_FLOW.map((s, i) => {
        const done = i <= idx;
        const c = done ? statusColors[s] : colors.border;
        return (
          <View key={s} style={{ flex: 1, alignItems: 'center', flexDirection: 'row' }}>
            <View style={{ alignItems: 'center' }}>
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 15,
                  backgroundColor: done ? c : colors.surfaceRaised,
                  borderWidth: 2,
                  borderColor: done ? c : colors.borderStrong,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {done ? <Ionicons name="checkmark" size={13} color="#fff" /> : null}
              </View>
              <Text style={{ color: done ? colors.textDim : colors.textFaint, fontSize: 9, fontWeight: '700', marginTop: 5 }}>
                {s.slice(0, 4)}
              </Text>
            </View>
            {i < STATUS_FLOW.length - 1 ? (
              <View style={{ flex: 1, height: 2, backgroundColor: i < idx ? statusColors[STATUS_FLOW[i + 1]] : colors.border, marginHorizontal: 4, marginBottom: 16, borderRadius: 1 }} />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export default function AccidentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { worker } = useAuth();
  const isInstructor = worker?.role === 'INSTRUCTOR';

  const [accident, setAccident] = useState<Accident | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [reports, setReports] = useState<AccidentReport[]>([]);
  const [notes, setNotes] = useState('');
  const [reportText, setReportText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    if (!id) return;
    try {
      const [acc, reps] = await Promise.all([getAccident(id), getAccidentReports(id)]);
      setAccident(acc);
      setReports(reps);
      setError('');
    } catch (e) {
      setError(apiErrorMessage(e));
    }
  }, [id]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    if (!isInstructor) return;
    listTeams()
      .then(setTeams)
      .catch(() => setTeams([]));
  }, [isInstructor]);

  const doStatus = async (status: AccidentStatus) => {
    if (!id) return;
    setBusy(true);
    try {
      await updateAccidentStatus(id, status, notes.trim() || undefined);
      if (status === 'RESOLVED' && !isInstructor && reportText.trim()) {
        await submitReport(id, reportText.trim(), true);
      }
      setNotes('');
      setReportText('');
      await reload();
    } catch (e) {
      Alert.alert('Update failed', apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const doAssign = async () => {
    if (!id || selectedTeams.length === 0) return;
    setBusy(true);
    try {
      await assignTeams(id, selectedTeams);
      setSelectedTeams([]);
      await reload();
    } catch (e) {
      Alert.alert('Assignment failed', apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const doSubmitReport = async () => {
    if (!id || !reportText.trim()) return;
    setBusy(true);
    try {
      await submitReport(id, reportText.trim(), accident?.status !== 'RESOLVED');
      setReportText('');
      await reload();
    } catch (e) {
      Alert.alert('Submit failed', apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (error && !accident) {
    return (
      <Screen scroll>
        <EmptyState icon="cloud-offline-outline" title="Could not load incident" hint={error} />
      </Screen>
    );
  }

  if (!accident) {
    return (
      <Screen scroll>
        <EmptyState icon="sync-outline" title="Loading incident…" />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <PageTitle title="Incident Detail" subtitle={`Reported ${timeAgo(accident.createdAt)}`} />

      {/* Identity card */}
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
          <View
            style={{
              width: 46,
              height: 46,
              borderRadius: radius.md,
              backgroundColor: colors.dangerSoft,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 14,
            }}
          >
            <Ionicons name="hardware-chip" size={22} color={colors.danger} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800' }}>
              Device {accident.deviceId || accident.id.slice(0, 8)}
            </Text>
            <Text style={{ color: colors.textFaint, fontSize: 12, marginTop: 2 }}>
              {accident.latitude.toFixed(6)}, {accident.longitude.toFixed(6)}
            </Text>
          </View>
          <StatusBadge status={accident.status} />
        </View>

        <StatusStepper current={accident.status} />

        <Link
          href={{
            pathname: '/accident/[id]/location',
            params: { id: accident.id, lat: String(accident.latitude), lng: String(accident.longitude) },
          }}
        >
          <View
            style={{
              marginTop: 16,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.primarySoft,
              borderRadius: radius.md,
              paddingVertical: 13,
            }}
          >
            <Ionicons name="navigate" size={17} color="#A5B4FC" style={{ marginRight: 8 }} />
            <Text style={{ color: '#A5B4FC', fontSize: 14, fontWeight: '700' }}>Open map & get directions</Text>
          </View>
        </Link>
      </Card>

      {/* Status actions */}
      <SectionTitle title="Update status" style={{ marginTop: 16 }} />
      <Card>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {STATUS_FLOW.filter((s) => s !== accident.status).map((s) => (
            <View key={s} style={{ marginRight: 8, marginBottom: 8 }}>
              <Button label={s} size="sm" variant="outline" disabled={busy} onPress={() => doStatus(s)} />
            </View>
          ))}
        </View>
        <TextInput
          style={{
            backgroundColor: colors.bg,
            color: colors.text,
            borderWidth: 1.5,
            borderColor: colors.border,
            borderRadius: radius.md,
            paddingHorizontal: 14,
            paddingVertical: 12,
            fontSize: 14,
            marginTop: 6,
          }}
          placeholder="Optional notes for this change…"
          placeholderTextColor={colors.textFaint}
          value={notes}
          onChangeText={setNotes}
          multiline
        />
      </Card>

      {/* Team assignment (instructor) */}
      {isInstructor ? (
        <>
          <SectionTitle title="Assign teams" style={{ marginTop: 16 }} />
          <Card>
            {accident.assignedTeams && accident.assignedTeams.length > 0 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }}>
                {accident.assignedTeams.map((t) => (
                  <Badge key={t} label={t} color={colors.ok} bg={colors.okSoft} style={{ marginRight: 6, marginBottom: 6 }} />
                ))}
              </View>
            ) : null}
            {teams.length === 0 ? (
              <Text style={{ color: colors.textFaint, fontSize: 13 }}>No teams available. Create teams first.</Text>
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {teams.map((t) => {
                  const on = selectedTeams.includes(t.id);
                  return (
                    <View
                      key={t.id}
                      style={{
                        borderWidth: 1.5,
                        borderColor: on ? colors.primary : colors.border,
                        backgroundColor: on ? colors.primarySoft : 'transparent',
                        borderRadius: radius.pill,
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        marginRight: 8,
                        marginBottom: 8,
                      }}
                    >
                      <Text
                        style={{ color: on ? '#A5B4FC' : colors.textDim, fontSize: 13, fontWeight: '600' }}
                        onPress={() =>
                          setSelectedTeams((prev) =>
                            on ? prev.filter((x) => x !== t.id) : [...prev, t.id],
                          )
                        }
                      >
                        {on ? '✓ ' : ''}{t.name}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
            <Button
              label={`Dispatch ${selectedTeams.length || ''} team${selectedTeams.length === 1 ? '' : 's'}`.trim()}
              icon="send"
              full
              disabled={selectedTeams.length === 0 || busy}
              onPress={doAssign}
              style={{ marginTop: 10 }}
            />
          </Card>
        </>
      ) : null}

      {/* Report */}
      <SectionTitle title={isInstructor ? 'Closing notes' : 'Field report'} style={{ marginTop: 16 }} />
      <Card>
        <TextInput
          style={{
            backgroundColor: colors.bg,
            color: colors.text,
            borderWidth: 1.5,
            borderColor: colors.border,
            borderRadius: radius.md,
            paddingHorizontal: 14,
            paddingVertical: 12,
            fontSize: 14,
            height: 100,
            textAlignVertical: 'top',
          }}
          placeholder={isInstructor ? 'Closing notes for the record…' : 'Describe on-scene findings and actions…'}
          placeholderTextColor={colors.textFaint}
          value={reportText}
          onChangeText={setReportText}
          multiline
        />
        <Button
          label="Submit report"
          icon="document-text-outline"
          full
          disabled={!reportText.trim() || busy}
          onPress={doSubmitReport}
          style={{ marginTop: 12 }}
        />
      </Card>

      {/* Reports */}
      <SectionTitle title={`Reports (${reports.length})`} style={{ marginTop: 16 }} />
      {reports.length === 0 ? (
        <EmptyState icon="chatbox-ellipses-outline" title="No reports yet" hint="Field reports submitted by response teams will appear here." />
      ) : (
        reports.map((r) => (
          <Card key={r.id} style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={{ color: colors.textDim, fontSize: 12, fontWeight: '600' }}>Worker {r.workerId.slice(0, 8)}</Text>
              <Badge
                label={r.resolved ? 'RESOLVED' : 'IN PROGRESS'}
                color={r.resolved ? colors.ok : colors.warn}
                bg={r.resolved ? colors.okSoft : colors.warnSoft}
              />
            </View>
            <Text style={{ color: colors.text, fontSize: 14, lineHeight: 20 }}>{r.reportText}</Text>
            <Text style={{ color: colors.textFaint, fontSize: 11, marginTop: 8 }}>{timeAgo(r.createdAt)}</Text>
          </Card>
        ))
      )}
    </Screen>
  );
}
