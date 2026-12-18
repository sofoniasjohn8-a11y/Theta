import React, { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import {
  apiErrorMessage,
  assignTeams,
  deleteAccident,
  getAccident,
  getAccidentReports,
  listTeams,
  submitReport,
  updateAccidentStatus,
} from '../../services/api';
import { StatusBadge, Badge } from '../../ui/Badge';
import { EmptyState } from '../../ui/Misc';
import { colors, radius, statusColors, statusSoft } from '../../theme';
import { timeAgo } from '../../utils/timeUtils';
import type { Accident, AccidentReport, AccidentStatus, Team } from '../../types';

type IconName = keyof typeof Ionicons.glyphMap;

// ─── Status stepper ───────────────────────────────────────────────────────────

const STATUS_FLOW: { key: AccidentStatus; label: string; icon: IconName }[] = [
  { key: 'PENDING',      label: 'Pending',      icon: 'alert-circle'   },
  { key: 'ACKNOWLEDGED', label: 'Acknowledged', icon: 'eye-outline'    },
  { key: 'ASSIGNED',     label: 'Assigned',     icon: 'people-outline' },
  { key: 'RESOLVED',     label: 'Resolved',     icon: 'checkmark-done' },
];

function Stepper({ current }: { current: AccidentStatus }) {
  const idx = STATUS_FLOW.findIndex((s) => s.key === current);
  return (
    <View style={styles.stepper}>
      {STATUS_FLOW.map((s, i) => {
        const done    = i <= idx;
        const active  = i === idx;
        const color   = done ? statusColors[s.key] : colors.borderStrong;
        return (
          <React.Fragment key={s.key}>
            <View style={styles.stepItem}>
              <View style={[styles.stepDot, {
                backgroundColor: done ? color : colors.surfaceRaised,
                borderColor: done ? color : colors.borderStrong,
                transform: [{ scale: active ? 1.2 : 1 }],
              }]}>
                <Ionicons
                  name={done ? 'checkmark' : s.icon}
                  size={12}
                  color={done ? '#fff' : colors.textFaint}
                />
              </View>
              <Text style={[styles.stepLabel, { color: done ? color : colors.textFaint }]} numberOfLines={1}>
                {s.label}
              </Text>
            </View>
            {i < STATUS_FLOW.length - 1 ? (
              <View style={[styles.stepLine, { backgroundColor: i < idx ? statusColors[STATUS_FLOW[i + 1].key] : colors.border }]} />
            ) : null}
          </React.Fragment>
        );
      })}
    </View>
  );
}

// ─── Status action button ─────────────────────────────────────────────────────

function StatusButton({ label, color, soft, onPress, disabled }: {
  label: string; color: string; soft: string; onPress: () => void; disabled: boolean;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      style={[styles.statusBtn, { backgroundColor: soft, borderColor: color, opacity: disabled ? 0.5 : 1 }]}
    >
      <Text style={[styles.statusBtnText, { color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ─── Team row ─────────────────────────────────────────────────────────────────

function TeamRow({ team, selected, onToggle }: { team: Team; selected: boolean; onToggle: () => void }) {
  return (
    <TouchableOpacity onPress={onToggle} activeOpacity={0.8} style={[styles.teamRow, selected && styles.teamRowSelected]}>
      <View style={[styles.teamIcon, { backgroundColor: selected ? colors.primarySoft : colors.surfaceRaised }]}>
        <Ionicons name="people" size={18} color={selected ? colors.primary : colors.textFaint} />
      </View>
      <Text style={[styles.teamName, { color: selected ? colors.text : colors.textDim }]}>{team.name}</Text>
      <View style={[styles.teamCheck, { backgroundColor: selected ? colors.primary : 'transparent', borderColor: selected ? colors.primary : colors.border }]}>
        {selected ? <Ionicons name="checkmark" size={12} color="#fff" /> : null}
      </View>
    </TouchableOpacity>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function AccidentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { worker } = useAuth();
  const isInstructor = worker?.role === 'INSTRUCTOR';

  const [accident, setAccident]       = useState<Accident | null>(null);
  const [teams, setTeams]             = useState<Team[]>([]);
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [reports, setReports]         = useState<AccidentReport[]>([]);
  const [notes, setNotes]             = useState('');
  const [reportText, setReportText]   = useState('');
  const [error, setError]             = useState('');
  const [busy, setBusy]               = useState(false);

  const reload = useCallback(async () => {
    if (!id) return;
    try {
      const [acc, reps] = await Promise.all([getAccident(id), getAccidentReports(id)]);
      setAccident(acc);
      setReports(reps);
      setError('');
    } catch (e) { setError(apiErrorMessage(e)); }
  }, [id]);

  useEffect(() => { reload(); }, [reload]);

  useEffect(() => {
    if (!isInstructor) return;
    listTeams().then(setTeams).catch(() => setTeams([]));
  }, [isInstructor]);

  const doStatus = async (status: AccidentStatus) => {
    if (!id) return;
    setBusy(true);
    try {
      await updateAccidentStatus(id, status, notes.trim() || undefined);
      setNotes('');
      await reload();
    } catch (e) { Alert.alert('Failed', apiErrorMessage(e)); }
    finally { setBusy(false); }
  };

  const doAssign = async () => {
    if (!id || selectedTeams.length === 0) return;
    setBusy(true);
    try {
      await assignTeams(id, selectedTeams);
      setSelectedTeams([]);
      await reload();
    } catch (e) { Alert.alert('Failed', apiErrorMessage(e)); }
    finally { setBusy(false); }
  };

  const doReport = async () => {
    if (!id || !reportText.trim()) return;
    setBusy(true);
    try {
      await submitReport(id, reportText.trim(), accident?.status !== 'RESOLVED');
      setReportText('');
      await reload();
    } catch (e) { Alert.alert('Failed', apiErrorMessage(e)); }
    finally { setBusy(false); }
  };

  const doDelete = async () => {
    if (!id) return;
    Alert.alert(
      'Delete incident',
      'This will permanently remove the incident and all its reports. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await deleteAccident(id);
              router.back();
            } catch (e) {
              Alert.alert('Failed', apiErrorMessage(e));
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  };

  if (!accident && !error) {
    return (
      <View style={styles.screen}>
        <EmptyState icon="sync-outline" title="Loading…" />
      </View>
    );
  }
  if (error && !accident) {
    return (
      <View style={styles.screen}>
        <EmptyState icon="cloud-offline-outline" title="Could not load" hint={error} />
      </View>
    );
  }
  if (!accident) return null;

  const eventType = (accident as any).severity ?? 'Incident';
  const isFire    = eventType.toUpperCase().includes('FIRE');

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }} showsVerticalScrollIndicator={false}>

        {/* ── Top info card ── */}
        <View style={styles.infoCard}>
          {/* Event type banner */}
          <View style={[styles.eventBanner, { backgroundColor: isFire ? colors.dangerSoft : colors.warnSoft }]}>
            <Ionicons name={isFire ? 'flame' : 'car-sport'} size={18} color={isFire ? colors.danger : colors.warn} style={{ marginRight: 8 }} />
            <Text style={[styles.eventType, { color: isFire ? colors.danger : colors.warn }]}>
              {eventType.toUpperCase()} ALERT
            </Text>
            <StatusBadge status={accident.status} />
          </View>

          {/* Device + time */}
          <View style={styles.deviceRow}>
            <View style={[styles.deviceIcon, { backgroundColor: isFire ? colors.dangerSoft : colors.warnSoft }]}>
              <Ionicons name="hardware-chip-outline" size={22} color={isFire ? colors.danger : colors.warn} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.deviceId}>
                {accident.deviceId ? `Device: ${accident.deviceId}` : `ID: ${accident.id.slice(0, 12)}`}
              </Text>
              <Text style={styles.deviceTime}>Reported {timeAgo(accident.createdAt)}</Text>
            </View>
          </View>

          {/* Stepper */}
          <Stepper current={accident.status} />

          {/* Notes */}
          {accident.notes ? (
            <View style={styles.notesBox}>
              <Ionicons name="document-text-outline" size={14} color={colors.textFaint} style={{ marginRight: 6 }} />
              <Text style={styles.notesText}>{accident.notes}</Text>
            </View>
          ) : null}
        </View>

        {/* ── Location button — prominent, outside card ── */}
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.locationBtn}
          onPress={() => {
            router.push({
              pathname: '/accident/[id]/location',
              params: { id: accident.id, lat: String(accident.latitude), lng: String(accident.longitude) },
            });
          }}
        >
          <View style={styles.locationBtnIcon}>
            <Ionicons name="navigate" size={22} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.locationBtnTitle}>View Location & Get Directions</Text>
            <Text style={styles.locationBtnSub}>
              {accident.latitude.toFixed(6)}, {accident.longitude.toFixed(6)}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#A5B4FC" />
        </TouchableOpacity>

        {/* ── Update status ── */}
        {isInstructor ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Update Status</Text>
            <View style={styles.statusRow}>
              {STATUS_FLOW
                .filter((s) => {
                  const currentIdx = STATUS_FLOW.findIndex((x) => x.key === accident.status);
                  const thisIdx    = STATUS_FLOW.findIndex((x) => x.key === s.key);
                  return thisIdx === currentIdx + 1;
                })
                .map((s) => {
                  // Block moving to ASSIGNED unless at least one team is selected
                  const blockedAssign =
                    s.key === 'ASSIGNED' && selectedTeams.length === 0;
                  return (
                    <View key={s.key}>
                      <StatusButton
                        label={s.label}
                        color={blockedAssign ? colors.textFaint : statusColors[s.key]}
                        soft={blockedAssign ? colors.surfaceRaised : statusSoft[s.key]}
                        disabled={busy || blockedAssign}
                        onPress={() => doStatus(s.key)}
                      />
                      {blockedAssign ? (
                        <View style={styles.blockHint}>
                          <Ionicons name="information-circle-outline" size={14} color={colors.warn} style={{ marginRight: 6 }} />
                          <Text style={styles.blockHintText}>
                            Select and dispatch at least one team below before marking as Assigned.
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  );
                })}
            </View>
            {accident.status === 'RESOLVED' ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 4 }}>
                <Ionicons name="checkmark-done-circle" size={18} color={colors.ok} style={{ marginRight: 8 }} />
                <Text style={{ color: colors.ok, fontSize: 13, fontWeight: '600' }}>This incident is fully resolved.</Text>
              </View>
            ) : (
              <TextInput
                style={styles.input}
                placeholder="Add a note for this status change (optional)"
                placeholderTextColor={colors.textFaint}
                value={notes}
                onChangeText={setNotes}
                multiline
              />
            )}
          </View>
        ) : null}

        {/* ── Assign teams (instructor only) ── */}
        {isInstructor ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Assign Response Teams</Text>
            {teams.length === 0 ? (
              <Text style={styles.emptyText}>No teams found. Create teams first from the main menu.</Text>
            ) : (
              <>
                {teams.map((t) => (
                  <TeamRow
                    key={t.id}
                    team={t}
                    selected={selectedTeams.includes(t.id)}
                    onToggle={() =>
                      setSelectedTeams((prev) =>
                        prev.includes(t.id) ? prev.filter((x) => x !== t.id) : [...prev, t.id],
                      )
                    }
                  />
                ))}
                <TouchableOpacity
                  onPress={doAssign}
                  disabled={selectedTeams.length === 0 || busy}
                  activeOpacity={0.85}
                  style={[styles.dispatchBtn, { opacity: selectedTeams.length === 0 || busy ? 0.5 : 1 }]}
                >
                  <Ionicons name="send" size={18} color="#fff" style={{ marginRight: 10 }} />
                  <Text style={styles.dispatchBtnText}>
                    Dispatch {selectedTeams.length > 0 ? `${selectedTeams.length} ` : ''}
                    {selectedTeams.length === 1 ? 'Team' : 'Teams'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        ) : null}

        {/* ── Field report — TEAM ONLY ── */}
        {!isInstructor ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Submit Field Report</Text>
            <TextInput
              style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
              placeholder="Describe what you found on the scene and actions taken…"
              placeholderTextColor={colors.textFaint}
              value={reportText}
              onChangeText={setReportText}
              multiline
            />
            <TouchableOpacity
              onPress={doReport}
              disabled={!reportText.trim() || busy}
              activeOpacity={0.85}
              style={[styles.reportBtn, { opacity: !reportText.trim() || busy ? 0.5 : 1 }]}
            >
              <Ionicons name="document-text" size={17} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.reportBtnText}>Submit Report</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* ── Reports list ── */}
        {reports.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Reports ({reports.length})</Text>
            {reports.map((r) => (
              <View key={r.id} style={styles.reportCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text style={styles.reportWorker}>Worker {r.workerId.slice(0, 8)}</Text>
                  <Badge
                    label={r.resolved ? 'RESOLVED' : 'IN PROGRESS'}
                    color={r.resolved ? colors.ok : colors.warn}
                    bg={r.resolved ? colors.okSoft : colors.warnSoft}
                  />
                </View>
                <Text style={styles.reportBody}>{r.reportText}</Text>
                <Text style={styles.reportTime}>{timeAgo(r.createdAt)}</Text>
              </View>
            ))}
          </View>
        ) : null}
        {/* ── Delete incident (instructor only) ── */}
        {isInstructor ? (
          <View style={styles.section}>
            <TouchableOpacity
              onPress={doDelete}
              disabled={busy}
              activeOpacity={0.85}
              style={[styles.deleteBtn, { opacity: busy ? 0.5 : 1 }]}
            >
              <Ionicons name="trash-outline" size={18} color={colors.danger} style={{ marginRight: 10 }} />
              <Text style={styles.deleteBtnText}>Delete this incident</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },

  /* Info card */
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: 16,
  },
  eventBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  eventType: { fontSize: 13, fontWeight: '800', letterSpacing: 0.5, flex: 1 },
  deviceRow: { flexDirection: 'row', alignItems: 'center', padding: 16, paddingBottom: 0 },
  deviceIcon: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  deviceId: { color: colors.text, fontSize: 16, fontWeight: '700' },
  deviceTime: { color: colors.textFaint, fontSize: 12, marginTop: 3 },

  /* Stepper */
  stepper: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 18 },
  stepItem: { alignItems: 'center', width: 60 },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  stepLabel: { fontSize: 10, fontWeight: '700', textAlign: 'center' },
  stepLine: { flex: 1, height: 2, borderRadius: 1, marginBottom: 20 },

  /* Location button */
  locationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 16,
  },
  locationBtnIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  locationBtnTitle: { color: '#fff', fontSize: 15, fontWeight: '700' },
  locationBtnSub: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 2 },

  /* Notes + map (keep for map btn inside card) */
  notesBox: { flexDirection: 'row', alignItems: 'flex-start', marginHorizontal: 16, marginBottom: 12, backgroundColor: colors.surfaceRaised, borderRadius: radius.md, padding: 12 },
  notesText: { color: colors.textDim, fontSize: 13, flex: 1, lineHeight: 18 },
  mapBtn: { flexDirection: 'row', alignItems: 'center', margin: 16, marginTop: 4, backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: 13 },
  mapBtnText: { color: '#A5B4FC', fontSize: 13, fontWeight: '600' },

  /* Sections */
  section: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: '700', marginBottom: 14 },
  emptyText: { color: colors.textFaint, fontSize: 13 },

  /* Block hint */
  blockHint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.warnSoft,
    borderRadius: radius.md,
    padding: 10,
    marginTop: 8,
    marginBottom: 4,
  },
  blockHintText: {
    color: colors.warn,
    fontSize: 12,
    lineHeight: 17,
    flex: 1,
  },

  /* Status buttons */
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 },
  statusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginRight: 8,
    marginBottom: 8,
  },
  statusBtnText: { fontSize: 13, fontWeight: '700' },

  /* Team rows */
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  teamRowSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  teamIcon: { width: 36, height: 36, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  teamName: { flex: 1, fontSize: 15, fontWeight: '600' },
  teamCheck: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },

  /* Dispatch button */
  dispatchBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  dispatchBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  /* Input */
  input: {
    backgroundColor: colors.bg,
    color: colors.text,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    marginBottom: 12,
  },

  /* Report button */
  reportBtn: {
    backgroundColor: colors.ok,
    borderRadius: radius.md,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  /* Delete button */
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dangerSoft,
    borderWidth: 1.5,
    borderColor: colors.danger + '55',
    borderRadius: radius.md,
    paddingVertical: 14,
  },
  deleteBtnText: {
    color: colors.danger,
    fontSize: 15,
    fontWeight: '700',
  },

  /* Report cards */
  reportCard: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  reportWorker: { color: colors.textDim, fontSize: 12, fontWeight: '600' },
  reportBody: { color: colors.text, fontSize: 14, lineHeight: 20 },
  reportTime: { color: colors.textFaint, fontSize: 11, marginTop: 8 },
});
