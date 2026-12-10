import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RoleGuard } from '../components/RoleGuard';
import {
  apiErrorMessage,
  createTeam,
  deleteTeam,
  listTeams,
  updateTeam,
} from '../services/api';
import { Screen } from '../ui/Screen';
import { PageTitle } from '../ui/Header';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/Misc';
import { colors, radius } from '../theme';
import { timeAgo } from '../utils/timeUtils';
import type { Team } from '../types';

export default function TeamsScreen() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const load = useCallback(async () => {
    try {
      setTeams(await listTeams());
      setError('');
    } catch (e) {
      setError(apiErrorMessage(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const add = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      await createTeam(name.trim());
      setName('');
      setAdding(false);
      await load();
    } catch (e) {
      Alert.alert('Failed', apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const saveRename = async () => {
    if (!editingId || !editingName.trim()) {
      setEditingId(null);
      return;
    }
    try {
      await updateTeam(editingId, editingName.trim());
      setEditingId(null);
      await load();
    } catch (e) {
      Alert.alert('Failed', apiErrorMessage(e));
      setEditingId(null);
    }
  };

  const remove = (team: Team) => {
    Alert.alert('Delete team', `Delete “${team.name}”? Workers assigned to it lose their team.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteTeam(team.id);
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
          <PageTitle title="Response Teams" subtitle={`${teams.length} teams · manage units`} />
          {error ? <Text style={{ color: colors.danger, fontSize: 13, marginBottom: 10 }}>{error}</Text> : null}
        </View>

        <FlatList
          data={teams}
          keyExtractor={(t) => t.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
          ListEmptyComponent={
            <EmptyState icon="people-outline" title="No teams yet" hint="Create your first response team to dispatch to incidents." />
          }
          ListHeaderComponent={
            <Button label="Create team" icon="add" full onPress={() => setAdding(true)} style={{ marginBottom: 16 }} />
          }
          renderItem={({ item, index }) => (
            <Card style={{ marginBottom: 12 }}>
              {editingId === item.id ? (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <TextInput
                    style={{
                      flex: 1,
                      backgroundColor: colors.bg,
                      color: colors.text,
                      borderWidth: 1.5,
                      borderColor: colors.primary,
                      borderRadius: radius.md,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      fontSize: 15,
                    }}
                    value={editingName}
                    onChangeText={setEditingName}
                    onSubmitEditing={saveRename}
                    autoFocus
                  />
                  <Button label="Save" size="sm" onPress={saveRename} style={{ marginLeft: 10 }} />
                </View>
              ) : (
                <View>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: radius.md,
                        backgroundColor: colors.infoSoft,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 13,
                      }}
                    >
                      <Ionicons name="people" size={20} color={colors.info} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>{item.name}</Text>
                      {item.createdAt ? (
                        <Text style={{ color: colors.textFaint, fontSize: 12, marginTop: 2 }}>
                          Created {timeAgo(item.createdAt)}
                        </Text>
                      ) : (
                        <Text style={{ color: colors.textFaint, fontSize: 12, marginTop: 2 }}>Team #{index + 1}</Text>
                      )}
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', marginTop: 14 }}>
                    <Button
                      label="Rename"
                      icon="create-outline"
                      size="sm"
                      variant="soft"
                      onPress={() => {
                        setEditingId(item.id);
                        setEditingName(item.name);
                      }}
                      style={{ marginRight: 8 }}
                    />
                    <Button label="Delete" icon="trash-outline" size="sm" variant="outline" onPress={() => remove(item)} />
                  </View>
                </View>
              )}
            </Card>
          )}
        />

        {/* Create team modal */}
        <Modal visible={adding} animationType="slide" transparent onRequestClose={() => setAdding(false)}>
          <Pressable style={modalStyles.backdrop} onPress={() => setAdding(false)}>
            <Pressable style={modalStyles.sheet}>
              <View style={modalStyles.handle} />
              <Text style={modalStyles.title}>Create team</Text>
              <Text style={modalStyles.label}>TEAM NAME</Text>
              <TextInput
                style={modalStyles.input}
                placeholder="e.g. Rescue Unit Alpha"
                placeholderTextColor={colors.textFaint}
                value={name}
                onChangeText={setName}
                onSubmitEditing={add}
                autoFocus
              />
              <Button label="Create" icon="add" full loading={busy} disabled={!name.trim()} onPress={add} style={{ marginTop: 18 }} />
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
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.borderStrong,
    marginBottom: 18,
  },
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
