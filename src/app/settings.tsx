import React, { useState } from 'react';
import { Alert, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme, ThemeMode } from '../context/ThemeContext';
import { RoleGuard } from '../components/RoleGuard';

type IconName = keyof typeof Ionicons.glyphMap;
import { Screen } from '../ui/Screen';
import { PageTitle } from '../ui/Header';
import { Card, SectionTitle } from '../ui/Card';
import { ListRow } from '../ui/ListRow';
import { Badge } from '../ui/Badge';
import { colors, radius } from '../theme';

// ─── Shared primitives ────────────────────────────────────────────────────────

function Group({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      {children}
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

function ValueText({ children }: { children: React.ReactNode }) {
  return <Text style={styles.valueText} numberOfLines={1}>{children}</Text>;
}

// ─── Theme segment ────────────────────────────────────────────────────────────

const THEME_OPTIONS: { key: ThemeMode; icon: IconName; label: string }[] = [
  { key: 'light',  icon: 'sunny',                  label: 'Light'  },
  { key: 'dark',   icon: 'moon',                   label: 'Dark'   },
  { key: 'system', icon: 'phone-portrait-outline',  label: 'Auto'   },
];

function ThemeSegment() {
  const { mode, setMode } = useTheme();
  return (
    <View style={styles.themeRow}>
      {THEME_OPTIONS.map((opt) => {
        const active = mode === opt.key;
        return (
          <TouchableOpacity
            key={opt.key}
            onPress={() => setMode(opt.key)}
            activeOpacity={0.8}
            style={[styles.themeChip, active ? styles.themeChipActive : styles.themeChipIdle]}
          >
            <Ionicons name={opt.icon} size={15} color={active ? '#fff' : colors.textDim} style={{ marginRight: 5 }} />
            <Text style={[styles.themeChipLabel, active ? styles.themeChipLabelActive : null]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─── Main screen ─────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const { worker, signOut } = useAuth();
  const { resolved } = useTheme();
  const [notifEnabled, setNotifEnabled] = useState(true);

  const handleSignOut = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  return (
    <RoleGuard role="INSTRUCTOR">
      <Screen scroll>
        <PageTitle title="Settings" subtitle="Your profile & preferences" />

        {/* ── Account ──────────────────────────────────── */}
        <SectionTitle title="Profile" />
        <Group>
          <ListRow
            icon="person-circle-outline"
            iconBg={colors.primarySoft}
            iconColor="#A5B4FC"
            title={worker?.email ?? '—'}
            subtitle="You are signed in"
            last
          />
        </Group>

        <Group>
          <ListRow
            icon="id-card-outline"
            iconBg={colors.infoSoft}
            iconColor={colors.info}
            title="Your role"
            right={<ValueText>Supervisor</ValueText>}
          />
          <Divider />
          <ListRow
            icon="finger-print-outline"
            iconBg={colors.infoSoft}
            iconColor={colors.info}
            title="Your ID"
            right={<ValueText>{(worker?.id ?? '—').slice(0, 12)}</ValueText>}
            last
          />
        </Group>

        {/* ── Appearance ───────────────────────────────── */}
        <SectionTitle title="Appearance" />
        <View style={styles.group}>
          <View style={styles.appearRow}>
            <View style={styles.rowIcon}>
              <Ionicons name={resolved === 'dark' ? 'moon' : 'sunny'} size={18} color="#A5B4FC" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Display</Text>
              <Text style={styles.rowSub}>Pick how the app looks on your screen</Text>
            </View>
          </View>
          <ThemeSegment />
        </View>

        {/* ── Notifications ────────────────────────────── */}
        <SectionTitle title="Alerts" />
        <Group>
          <ListRow
            icon="notifications-outline"
            iconBg={colors.warnSoft}
            iconColor={colors.warn}
            title="Accident alerts"
            subtitle="Get notified when a new accident is reported"
            right={
              <Switch
                value={notifEnabled}
                onValueChange={setNotifEnabled}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#fff"
              />
            }
          />
          <Divider />
          <ListRow
            icon="volume-high-outline"
            iconBg={colors.warnSoft}
            iconColor={colors.warn}
            title="Alert sound"
            subtitle="Play a sound when an alert arrives"
            right={
              <Switch
                value={notifEnabled}
                onValueChange={setNotifEnabled}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#fff"
              />
            }
            last
          />
        </Group>

        {/* ── About ────────────────────────────────────── */}
        <SectionTitle title="About" />
        <Card>
          <View style={styles.aboutRow}>
            <View style={styles.aboutLogo}>
              <Text style={styles.aboutGlyph}>T</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.aboutName}>Theta</Text>
              <Text style={styles.aboutSub}>Emergency Response · v1.0.0</Text>
              <Text style={styles.aboutSub}>Road Accident Monitoring</Text>
            </View>
            <Badge label="ONLINE" color={colors.ok} bg={colors.okSoft} />
          </View>
        </Card>

        {/* ── Sign out ──────────────────────────────── */}
        <SectionTitle title="Sign Out" />
        <Group>
          <ListRow
            icon="log-out-outline"
            title="Sign Out"
            subtitle="You will be taken back to the login screen"
            danger
            onPress={handleSignOut}
            last
          />
        </Group>

        <View style={{ height: 16 }} />
      </Screen>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  group: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: 16,
  },
  divider: { height: 1, backgroundColor: colors.border, marginLeft: 56 },
  valueText: { color: colors.textDim, fontSize: 13, maxWidth: 180, textAlign: 'right' },

  /* Appearance block */
  appearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowTitle: { color: colors.text, fontSize: 14, fontWeight: '600' },
  rowSub: { color: colors.textFaint, fontSize: 12, marginTop: 2 },
  themeRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 8,
  },
  themeChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  themeChipActive:      { backgroundColor: colors.primary,     borderColor: colors.primary },
  themeChipIdle:        { backgroundColor: colors.surfaceRaised, borderColor: colors.border },
  themeChipLabel:       { color: colors.textDim, fontSize: 13, fontWeight: '700' },
  themeChipLabelActive: { color: '#fff' },

  /* About */
  aboutRow: { flexDirection: 'row', alignItems: 'center' },
  aboutLogo: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  aboutGlyph: { color: '#fff', fontSize: 24, fontWeight: '800' },
  aboutName:  { color: colors.text,    fontSize: 16, fontWeight: '800' },
  aboutSub:   { color: colors.textFaint, fontSize: 12, marginTop: 2 },
});
