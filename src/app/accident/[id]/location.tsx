import React from 'react';
import { Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../../../theme';

export default function LocationScreen() {
  const { id, lat, lng } = useLocalSearchParams<{ id: string; lat: string; lng: string }>();

  const latitude = Number.parseFloat(lat ?? '0');
  const longitude = Number.parseFloat(lng ?? '0');
  const valid =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    (latitude !== 0 || longitude !== 0);

  const openGoogleMaps = () => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=driving`;
    Linking.openURL(url).catch(() => {});
  };

  const openNativeMaps = () => {
    const url = Platform.select({
      ios: `maps://app?daddr=${latitude},${longitude}&dirflg=d`,
      android: `geo:${latitude},${longitude}?q=${latitude},${longitude}(Accident Scene)`,
      default: `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`,
    });
    Linking.openURL(url).catch(() => {
      Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`);
    });
  };

  if (!valid) {
    return (
      <View style={styles.screen}>
        <View style={styles.center}>
          <Ionicons name="location-outline" size={48} color={colors.textFaint} />
          <Text style={styles.missTitle}>No location available</Text>
          <Text style={styles.missSub}>This incident did not include coordinates.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {/* Map placeholder with coordinate info */}
      <View style={styles.mapArea}>
        <View style={styles.pinCircle}>
          <Ionicons name="location-sharp" size={40} color={colors.danger} />
        </View>
        <Text style={styles.coordTitle}>Accident Location</Text>
        <Text style={styles.coords}>{latitude.toFixed(6)}, {longitude.toFixed(6)}</Text>
        <Text style={styles.coordSub}>Tap a button below to get directions</Text>
      </View>

      {/* Action buttons */}
      <View style={styles.sheet}>
        <TouchableOpacity style={styles.btnPrimary} onPress={openNativeMaps} activeOpacity={0.85}>
          <Ionicons name="navigate" size={20} color="#fff" style={{ marginRight: 10 }} />
          <Text style={styles.btnText}>Open in Maps & Navigate</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnSecondary} onPress={openGoogleMaps} activeOpacity={0.85}>
          <Ionicons name="globe-outline" size={20} color={colors.primary} style={{ marginRight: 10 }} />
          <Text style={[styles.btnText, { color: colors.primary }]}>Open in Google Maps</Text>
        </TouchableOpacity>

        <View style={styles.coordRow}>
          <Ionicons name="pin-outline" size={16} color={colors.textFaint} style={{ marginRight: 6 }} />
          <Text style={styles.coordSmall}>
            {latitude.toFixed(6)}, {longitude.toFixed(6)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  missTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginTop: 16 },
  missSub: { color: colors.textFaint, fontSize: 13, marginTop: 8, textAlign: 'center' },

  mapArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
  },
  pinCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  coordTitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
  coords: { color: colors.textDim, fontSize: 14, marginTop: 8 },
  coordSub: { color: colors.textFaint, fontSize: 12, marginTop: 6 },

  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: colors.border,
    padding: 20,
    paddingBottom: 36,
  },
  btnPrimary: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  btnSecondary: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.primary + '55',
  },
  btnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  coordRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  coordSmall: { color: colors.textFaint, fontSize: 12 },
});
