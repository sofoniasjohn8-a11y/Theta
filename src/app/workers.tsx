import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RoleGuard } from '../components/RoleGuard';
import {
  apiErrorMessage,
  deleteWorker,
  listTeams,
  listWorkers,
  registerWorker,
  updateWorker,
} from '../services/api';
import { Screen } from '../ui/Screen';
import { PageTitle } from '../ui/Header';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/Misc';
import { Badge } from '../ui/Badge';
import { colors, radius } from '../theme';
import type { Team, Worker } from '../types';

export default function WorkersScreen() {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [teamId, setTeamId] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [w, t] = await Promise.all([listWorkers(), listTeams()]);
      setWorkers(w);
      setTeams(t);
      setError('');
    } catch (e) {
      setError(apiErrorMessage(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const teamName = (id?: string | null) => teams.find((t) => t.id === id)?.name ?? 'No team';

  const register = async () => {
    const normalized = email.trim().toLowerCase();
    if (!normalized || !password || !teamId) {
      Alert.alert('Missing fields', 'Email, password and team are all required.');
      return;
    }
    setBusy(true);
    try {
      await registerWorker(normalized, password, teamId);
      setModalOpen(false);
      setEmail('');
      setPassword('');
      setTeamId('');
      await load();
    } catch (e) {
      Alert.alert('Failed', apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const reassign = (worker: Worker) => {
    Alert.alert(
      'Assign team',
      `Currently: ${teamName(worker.team_id)}`,
      [
        { text: 'Cancel', style: 'cancel' },
        ...teams.map((t) => ({
          text: t.name,
          onPress: async () => {
            try {
              await updateWorker(worker.id, { teamId: t.id });
              await load();
            } catch (e) {
              Alert.alert('Failed', apiErrorMessage(e));
            }
          },
        })),
        {
          text: 'Unassign',
          style: 'destructive',
          onPress: async () => {
            try {
              await updateWorker(worker.id, { teamId: '' });
              await load();
            } catch (e) {
              Alert.alert('Failed', apiErrorMessage(e));
            }
          },
        },
      ],
      { cancelable: true },
    );
  };

  const toggleActive = async (worker: Worker) => {
    try {
      await updateWorker(worker.id, { active: !worker.active });
      await load();
    } catch (e) {
      Alert.alert('Failed', apiErrorMessage(e));
    }
  };

  const remove = (worker: Worker) => {
    Alert.alert('Delete worker', `Delete ${worker.email}? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteWorker(worker.id);
            await load();
          } catch (e) {
            Alert.alert('Failed', apiErrorMessage(e));
          }
        },
      },
    ]);
  };

  return (
    <RoleGuard role="INSTRUCTOR">
      <Screen padded={false}>
        <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          <PageTitle title="Workers" subtitle={`${workers.length} registered · team assignment`} />
          {error ? <Text style={{ color: colors.danger, fontSize: 13, marginBottom: 10 }}>{error}</Text> : null}
        </View>

        <FlatList
          data={workers}
          keyExtractor={(w) => w.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
          ListEmptyComponent={
            <EmptyState icon="person-outline" title="No workers" hint="Register response workers and assign them to teams." />
          }
          ListHeaderComponent={
            <Button label="Register worker" icon="person-add" full onPress={() => setModalOpen(true)} style={{ marginBottom: 16 }} />
          }
          renderItem={({ item }) => {
            const initials = item.email.slice(0, 2).toUpperCase();
            const active = item.active !== false;
            return (
              <Card style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: radius.pill,
                      backgroundColor: colors.primarySoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 13,
                    }}
                  >
                    <Text style={{ color: '#A5B4FC', fontSize: 15, fontWeight: '800' }}>{initials}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700' }} numberOfLines={1}>
                      {item.email}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 5 }}>
                      <Badge
                        label={active ? 'ACTIVE' : 'INACTIVE'}
                        color={active ? colors.ok : colors.textFaint}
                        bg={active ? colors.okSoft : 'rgba(140,160,181,0.12)'}
                      />
                      <Text style={{ color: colors.textFaint, fontSize: 12, marginLeft: 8 }}>{teamName(item.team_id)}</Text>
                    </View>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', marginTop: 14 }}>
                  <Button label="Assign" icon="git-network-outline" size="sm" variant="soft" onPress={() => reassign(item)} style={{ marginRight: 8 }} />
                  <Button
                    label={active ? 'Deactivate' : 'Activate'}
                    icon={active ? 'pause-circle-outline' : 'play-circle-outline'}
                    size="sm"
                    variant="outline"
                    onPress={() => toggleActive(item)}
                    style={{ marginRight: 8 }}
                  />
                  <Button label="Delete" icon="trash-outline" size="sm" variant="outline" onPress={() => remove(item)} />
                </View>
              </Card>
            );
          }}
        />

        {/* Register modal */}
        <Modal visible={modalOpen} animationType="slide" transparent onRequestClose={() => setModalOpen(false)}>
          <Pressable style={modalStyles.backdrop} onPress={() => setModalOpen(false)}>
            <Pressable style={modalStyles.sheet}>
              <View style={modalStyles.handle} />
              <Text style={modalStyles.title}>Register worker</Text>

              <Text style={modalStyles.label}>EMAIL</Text>
              <TextInput
                style={modalStyles.input}
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                placeholder="worker@theta.io"
                placeholderTextColor={colors.textFaint}
              />

              <Text style={[modalStyles.label, { marginTop: 14 }]}>TEMPORARY PASSWORD</Text>
              <TextInput
                style={modalStyles.input}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={colors.textFaint}
              />

              <Text style={[modalStyles.label, { marginTop: 14 }]}>TEAM</Text>
              {teams.length === 0 ? (
                <Text style={{ color: colors.warn, fontSize: 13 }}>Create a team first (Teams page).</Text>
              ) : (
                teams.map((t) => {
                  const on = teamId === t.id;
                  return (
                    <Pressable
                      key={t.id}
                      onPress={() => setTeamId(t.id)}
                      style={{
                        borderWidth: 1.5,
                        borderColor: on ? colors.primary : colors.border,
                        backgroundColor: on ? colors.primarySoft : 'transparent',
                        borderRadius: radius.md,
                        paddingHorizontal: 14,
                        paddingVertical: 12,
                        marginBottom: 8,
                        flexDirection: 'row',
                        alignItems: 'center',
                      }}
                    >
                      <Ionicons
                        name={on ? 'checkmark-circle' : 'ellipse-outline'}
                        size={19}
                        color={on ? colors.primary : colors.textFaint}
                        style={{ marginRight: 10 }}
                      />
                      <Text style={{ color: on ? '#A5B4FC' : colors.textDim, fontSize: 14, fontWeight: '600' }}>{t.name}</Text>
                    </Pressable>
                  );
                })
              )}

              <Button
                label="Create worker"
                icon="checkmark"
                full
                loading={busy}
                disabled={!email.trim() || !password || !teamId}
                onPress={register}
                style={{ marginTop: 18 }}
              />
            </Pressable>
          </Pressable>
        </Modal>
      </Screen>
    </RoleGuard>
  );
}

const modalStyles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(4,8,14,0.7)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 22,
    paddingBottom: 40,
  },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong, marginBottom: 18 },
  title: { color: colors.text, fontSize: 20, fontWeight: '800', marginBottom: 16 },
  label: { color: colors.textFaint, fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 8 },
  input: {
    backgroundColor: colors.bg,
    color: colors.text,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
  },
});
