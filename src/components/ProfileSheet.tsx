import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme, ThemeMode } from '../context/ThemeContext';
import { updateWorker, apiErrorMessage } from '../services/api';
import { colors, makeColors, radius } from '../theme';

type IconName = keyof typeof Ionicons.glyphMap;

// ─── Shared row ───────────────────────────────────────────────────────────────

function SheetRow({
  icon,
  iconBg,
  iconColor,
  title,
  subtitle,
  right,
  onPress,
  danger,
}: {
  icon: IconName;
  iconBg?: string;
  iconColor?: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  danger?: boolean;
}) {
  const Wrap = onPress ? TouchableOpacity : View;
  return (
    <Wrap onPress={onPress} activeOpacity={0.75} style={styles.row}>
      <View
        style={[
          styles.rowIcon,
          { backgroundColor: danger ? colors.dangerSoft : (iconBg ?? colors.primarySoft) },
        ]}
      >
        <Ionicons
          name={icon}
          size={18}
          color={danger ? colors.danger : (iconColor ?? '#A5B4FC')}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, danger ? { color: colors.danger } : null]}>{title}</Text>
        {subtitle ? <Text style={styles.rowSub}>{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? (
        <Ionicons name="chevron-forward" size={16} color={colors.textFaint} />
      ) : null)}
    </Wrap>
  );
}

// ─── Theme options ────────────────────────────────────────────────────────────

const THEME_OPTIONS: { key: ThemeMode; label: string; icon: IconName }[] = [
  { key: 'light',  label: 'Light', icon: 'sunny'                   },
  { key: 'dark',   label: 'Dark',  icon: 'moon'                    },
  { key: 'system', label: 'Auto',  icon: 'phone-portrait-outline'  },
];

// ─── Change password modal ────────────────────────────────────────────────────

function ChangePasswordModal({
  visible,
  workerId,
  onClose,
}: {
  visible: boolean;
  workerId: string;
  onClose: () => void;
}) {
  const [current, setCurrent]         = useState('');
  const [next, setNext]               = useState('');
  const [confirm, setConfirm]         = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext]       = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy]               = useState(false);
  const [error, setError]             = useState('');

  const reset = () => {
    setCurrent(''); setNext(''); setConfirm('');
    setShowCurrent(false); setShowNext(false); setShowConfirm(false);
    setError('');
  };

  const handleClose = () => { reset(); onClose(); };

  const handleSave = async () => {
    setError('');
    if (!current)          { setError('Please enter your current password.'); return; }
    if (next.length < 6)   { setError('New password must be at least 6 characters.'); return; }
    if (next !== confirm)  { setError('The passwords you entered do not match.'); return; }
    setBusy(true);
    try {
      await updateWorker(workerId, { password: next });
      reset();
      onClose();
      Alert.alert('Password updated', 'Your password has been changed successfully.');
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={handleClose} />
      <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />

        <Text style={styles.pwTitle}>Change password</Text>
        <Text style={styles.pwSub}>Choose a strong password to keep your account safe.</Text>

        {error ? (
          <View style={styles.errBox}>
            <Ionicons name="alert-circle" size={15} color={colors.danger} />
            <Text style={styles.errText}>{error}</Text>
          </View>
        ) : null}

        {/* Current password */}
        <Text style={styles.fieldLabel}>CURRENT PASSWORD</Text>
        <View style={styles.fieldWrap}>
          <Ionicons name="lock-closed-outline" size={16} color={colors.textFaint} style={{ marginRight: 8 }} />
          <TextInput
            style={styles.fieldInput}
            secureTextEntry={!showCurrent}
            value={current}
            onChangeText={setCurrent}
            placeholder="••••••••"
            placeholderTextColor={colors.textFaint}
          />
          <TouchableOpacity onPress={() => setShowCurrent((v) => !v)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons
              name={showCurrent ? 'eye-off-outline' : 'eye-outline'}
              size={18}
              color={showCurrent ? colors.primary : colors.textFaint}
            />
          </TouchableOpacity>
        </View>

        {/* New password */}
        <Text style={[styles.fieldLabel, { marginTop: 14 }]}>NEW PASSWORD</Text>
        <View style={styles.fieldWrap}>
          <Ionicons name="key-outline" size={16} color={colors.textFaint} style={{ marginRight: 8 }} />
          <TextInput
            style={styles.fieldInput}
            secureTextEntry={!showNext}
            value={next}
            onChangeText={setNext}
            placeholder="At least 6 characters"
            placeholderTextColor={colors.textFaint}
          />
          <TouchableOpacity onPress={() => setShowNext((v) => !v)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons
              name={showNext ? 'eye-off-outline' : 'eye-outline'}
              size={18}
              color={showNext ? colors.primary : colors.textFaint}
            />
          </TouchableOpacity>
        </View>

        {/* Confirm password */}
        <Text style={[styles.fieldLabel, { marginTop: 14 }]}>REPEAT NEW PASSWORD</Text>
        <View style={styles.fieldWrap}>
          <Ionicons name="checkmark-circle-outline" size={16} color={colors.textFaint} style={{ marginRight: 8 }} />
          <TextInput
            style={styles.fieldInput}
            secureTextEntry={!showConfirm}
            value={confirm}
            onChangeText={setConfirm}
            placeholder="Same as above"
            placeholderTextColor={colors.textFaint}
            onSubmitEditing={handleSave}
          />
          <TouchableOpacity onPress={() => setShowConfirm((v) => !v)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons
              name={showConfirm ? 'eye-off-outline' : 'eye-outline'}
              size={18}
              color={showConfirm ? colors.primary : colors.textFaint}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.pwButtons}>
          <TouchableOpacity style={styles.pwCancel} onPress={handleClose}>
            <Text style={{ color: colors.textDim, fontSize: 15, fontWeight: '600' }}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.pwSave, { opacity: busy ? 0.6 : 1 }]}
            onPress={handleSave}
            disabled={busy}
          >
            {busy ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700' }}>Save</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ─── Main profile sheet ───────────────────────────────────────────────────────

export function ProfileSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { worker, signOut } = useAuth();
  const { mode, resolved, setMode } = useTheme();
  const [pwOpen, setPwOpen] = useState(false);

  const c = makeColors(resolved);

  const initials = (worker?.email ?? '')
    .split('@')[0]
    .split(/[._-]+/)
    .slice(0, 2)
    .map((p: string) => p[0]?.toUpperCase())
    .join('') || '?';

  const navigate = (href: string) => {
    onClose();
    setTimeout(() => router.push(href as any), 180);
  };

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={onClose}
        statusBarTranslucent
      >
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View style={[styles.sheet, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={[styles.handle, { backgroundColor: c.borderStrong }]} />

          {/* ── Avatar + name ── */}
          <View style={styles.profile}>
            <View
              style={[
                styles.avatar,
                { backgroundColor: colors.primarySoft, borderColor: colors.primary + '55' },
              ]}
            >
              <Text style={styles.initials}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: c.text }]} numberOfLines={1}>
                {worker?.email ?? '—'}
              </Text>
              <Text style={[styles.role, { color: c.textFaint }]}>
                {worker?.role === 'INSTRUCTOR' ? 'Instructor' : 'Response Team'}
                {worker?.team_id ? ` · Team ${worker.team_id.slice(0, 6)}` : ''}
              </Text>
            </View>
            {/* Change password button next to name */}
            <TouchableOpacity
              onPress={() => setPwOpen(true)}
              activeOpacity={0.75}
              style={styles.pwBadge}
            >
              <Ionicons name="key-outline" size={14} color="#A5B4FC" />
              <Text style={styles.pwBadgeText}>Change password</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 440 }}>
            {/* ── Display ── */}
            <Text style={[styles.section, { color: c.textFaint }]}>DISPLAY</Text>
            <View style={[styles.group, { backgroundColor: c.surfaceRaised, borderColor: c.border }]}>
              <View style={styles.themeRow}>
                {THEME_OPTIONS.map((opt) => {
                  const active = mode === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => setMode(opt.key)}
                      activeOpacity={0.8}
                      style={[
                        styles.themeChip,
                        {
                          backgroundColor: active ? colors.primary : c.surface,
                          borderColor: active ? colors.primary : c.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={opt.icon}
                        size={15}
                        color={active ? '#fff' : c.textDim}
                        style={{ marginRight: 5 }}
                      />
                      <Text
                        style={{
                          color: active ? '#fff' : c.textDim,
                          fontSize: 13,
                          fontWeight: '700',
                        }}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* ── Pages ── */}
            <Text style={[styles.section, { color: c.textFaint }]}>PAGES</Text>
            <View style={[styles.group, { backgroundColor: c.surfaceRaised, borderColor: c.border }]}>
              <SheetRow
                icon="speedometer-outline"
                iconBg={colors.dangerSoft}
                iconColor={colors.danger}
                title="Live Accidents"
                subtitle="See accidents as they happen"
                onPress={() => navigate('/dashboard')}
              />
              <View style={[styles.divider, { backgroundColor: c.border }]} />
              <SheetRow
                icon="list-outline"
                title="All Accidents"
                subtitle="Browse & filter records"
                onPress={() => navigate('/incidents')}
              />
              <View style={[styles.divider, { backgroundColor: c.border }]} />
              <SheetRow
                icon="people-outline"
                iconBg={colors.infoSoft}
                iconColor={colors.info}
                title="Response Teams"
                onPress={() => navigate('/teams')}
              />
              <View style={[styles.divider, { backgroundColor: c.border }]} />
              <SheetRow
                icon="person-add-outline"
                iconBg={colors.warnSoft}
                iconColor={colors.warn}
                title="Staff"
                onPress={() => navigate('/workers')}
              />
              <View style={[styles.divider, { backgroundColor: c.border }]} />
              <SheetRow
                icon="clipboard-outline"
                iconBg={colors.okSoft}
                iconColor={colors.ok}
                title="Field Reports"
                onPress={() => navigate('/reports')}
              />
            </View>

            {/* ── More ── */}
            <Text style={[styles.section, { color: c.textFaint }]}>MORE</Text>
            <View style={[styles.group, { backgroundColor: c.surfaceRaised, borderColor: c.border }]}>
              <SheetRow
                icon="settings-outline"
                title="Settings"
                subtitle="Alerts, display & account"
                onPress={() => navigate('/settings')}
              />
            </View>

            {/* ── Sign out ── */}
            <View
              style={[
                styles.group,
                { backgroundColor: c.surfaceRaised, borderColor: c.border, marginBottom: 8 },
              ]}
            >
              <SheetRow
                icon="log-out-outline"
                title="Sign Out"
                subtitle="You will be taken back to the login screen"
                danger
                onPress={() => {
                  onClose();
                  setTimeout(() => signOut(), 200);
                }}
              />
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Change password — rendered as a separate modal so it stays above the sheet */}
      {worker ? (
        <ChangePasswordModal
          visible={pwOpen}
          workerId={worker.id}
          onClose={() => setPwOpen(false)}
        />
      ) : null}
    </>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingTop: 10,
    paddingHorizontal: 20,
    paddingBottom: 36,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    marginBottom: 18,
  },

  /* Profile header */
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexWrap: 'wrap',
    gap: 10,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { color: '#A5B4FC', fontSize: 20, fontWeight: '800' },
  name: { fontSize: 15, fontWeight: '700' },
  role: { fontSize: 12, marginTop: 2 },
  pwBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary + '55',
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pwBadgeText: { color: '#A5B4FC', fontSize: 12, fontWeight: '700', marginLeft: 5 },

  /* Sections */
  section: { fontSize: 11, fontWeight: '700', letterSpacing: 0.9, marginBottom: 8, marginTop: 16 },
  group: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  divider: { height: 1, marginLeft: 56 },

  /* Theme chips */
  themeRow: { flexDirection: 'row', padding: 12, gap: 8 },
  themeChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },

  /* Rows */
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 13 },
  rowIcon: { width: 36, height: 36, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  rowTitle: { color: colors.text, fontSize: 14, fontWeight: '600' },
  rowSub: { color: colors.textFaint, fontSize: 12, marginTop: 2 },

  /* Change-password modal */
  pwTitle: { color: colors.text, fontSize: 20, fontWeight: '800', marginBottom: 6 },
  pwSub: { color: colors.textFaint, fontSize: 13, marginBottom: 18, lineHeight: 18 },
  errBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  errText: { color: colors.danger, fontSize: 13, marginLeft: 8, flex: 1 },
  fieldLabel: { color: colors.textFaint, fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginBottom: 8 },
  fieldWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
  },
  fieldInput: { flex: 1, color: colors.text, fontSize: 15, paddingVertical: 12 },
  pwButtons: { flexDirection: 'row', marginTop: 24, gap: 10 },
  pwCancel: {
    flex: 1,
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pwSave: {
    flex: 2,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
