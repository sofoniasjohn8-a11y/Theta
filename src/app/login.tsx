import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { apiErrorMessage } from '../services/api';
import { Button } from '../ui/Button';
import { colors, common, radius } from '../theme';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async () => {
    const normalized = email.trim().toLowerCase();
    if (!normalized || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const w = await signIn(normalized, password);
      router.replace(w.role === 'TEAM' ? '/team-portal' : '/home');
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={common.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 28 }}>
        <View style={styles.logoWrap}>
          <View style={styles.logoTile}>
            <Text style={styles.logoGlyph}>T</Text>
          </View>
          <Text style={styles.brand}>Theta</Text>
          <Text style={styles.tagline}>Emergency Response Command</Text>
        </View>

        <View style={styles.card}>
          {error ? (
            <View style={styles.errBox}>
              <Ionicons name="alert-circle" size={16} color={colors.danger} />
              <Text style={styles.errText}>{error}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Email</Text>
          <View style={styles.field}>
            <Ionicons name="mail-outline" size={17} color={colors.textFaint} style={styles.fieldIcon} />
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@theta.io"
              placeholderTextColor={colors.textFaint}
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.inputText}
            />
          </View>

          <Text style={[styles.label, { marginTop: 16 }]}>Password</Text>
          <View style={styles.field}>
            <Ionicons name="lock-closed-outline" size={17} color={colors.textFaint} style={styles.fieldIcon} />
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={colors.textFaint}
              secureTextEntry={!showPassword}
              style={styles.inputText}
              onSubmitEditing={onSubmit}
            />
            <TouchableOpacity
              onPress={() => setShowPassword((v) => !v)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={{ paddingLeft: 8 }}
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={19}
                color={showPassword ? colors.primary : colors.textFaint}
              />
            </TouchableOpacity>
          </View>

          <Button label="Sign In" icon="arrow-forward" full loading={busy} onPress={onSubmit} style={{ marginTop: 22 }} />
        </View>

        <Text style={styles.foot}>Your session is kept secure on this device</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  logoWrap: { alignItems: 'center', marginBottom: 40 },
  logoTile: {
    width: 88,
    height: 88,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOpacity: 0.45,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
    marginBottom: 22,
  },
  logoGlyph: { color: '#fff', fontSize: 44, fontWeight: '800' },
  brand: { color: colors.text, fontSize: 34, fontWeight: '800', letterSpacing: -0.5 },
  tagline: { color: colors.textFaint, fontSize: 14, marginTop: 6, letterSpacing: 0.3 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 24,
  },
  errBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
  },
  errText: { color: colors.danger, fontSize: 13, marginLeft: 8, flex: 1 },
  label: { color: colors.textFaint, fontSize: 12, fontWeight: '700', letterSpacing: 0.6, marginBottom: 8 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
  },
  fieldIcon: { marginRight: 10 },
  inputText: { flex: 1, color: colors.text, fontSize: 15, paddingVertical: 13 },
  foot: { color: colors.textFaint, fontSize: 12, textAlign: 'center', marginTop: 24 },
});
