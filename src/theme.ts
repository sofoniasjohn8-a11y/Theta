import { Platform, StyleSheet } from 'react-native';

// ─── Palettes ────────────────────────────────────────────────────────────────

const dark = {
  bg: '#0B0F14',
  surface: '#111823',
  surfaceRaised: '#182130',
  surfaceActive: '#1F2A3C',
  border: '#243040',
  borderStrong: '#334257',
  text: '#F1F5F9',
  textDim: '#8CA0B5',
  textFaint: '#5D7185',
};

const light = {
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceRaised: '#F1F5F9',
  surfaceActive: '#E2E8F0',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  text: '#0F172A',
  textDim: '#475569',
  textFaint: '#94A3B8',
};

// ─── Accent (same in both modes) ─────────────────────────────────────────────

const accent = {
  primary: '#6366F1',
  primaryDeep: '#4F46E5',
  primarySoft: 'rgba(99,102,241,0.14)',
  danger: '#F43F5E',
  dangerSoft: 'rgba(244,63,94,0.14)',
  warn: '#F59E0B',
  warnSoft: 'rgba(245,158,11,0.14)',
  ok: '#34D399',
  okSoft: 'rgba(52,211,153,0.14)',
  info: '#38BDF8',
  infoSoft: 'rgba(56,189,248,0.14)',
};

// ─── Build a full color object for a given mode ───────────────────────────────

export type ColorMode = 'dark' | 'light';

export function makeColors(mode: ColorMode) {
  const base = mode === 'dark' ? dark : light;
  return { ...base, ...accent };
}

// Default export (dark) — used by all components that don't need dynamic theming.
// Components that need to react to theme changes should use useTheme() +
// makeColors(resolved) instead.
export const colors = makeColors('dark');

export const statusColors: Record<string, string> = {
  PENDING: accent.danger,
  ACKNOWLEDGED: accent.warn,
  ASSIGNED: accent.primary,
  RESOLVED: accent.ok,
};

export const statusSoft: Record<string, string> = {
  PENDING: accent.dangerSoft,
  ACKNOWLEDGED: accent.warnSoft,
  ASSIGNED: accent.primarySoft,
  RESOLVED: accent.okSoft,
};

export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };

export const shadow = Platform.select({
  ios: {
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  android: { elevation: 6 },
  default: {},
});

export const common = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, padding: 20 },
  empty: { color: colors.textFaint, textAlign: 'center', marginTop: 48, fontSize: 15, lineHeight: 22 },
  input: {
    backgroundColor: colors.surface,
    color: colors.text,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
  },
  error: { color: accent.danger, marginBottom: 12, fontSize: 13 },
});
