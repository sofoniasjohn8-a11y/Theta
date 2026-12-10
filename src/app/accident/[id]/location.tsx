import React, { useMemo } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker } from 'react-native-maps';
import { colors, radius } from '../../../theme';

export default function LocationScreen() {
  const { id, lat, lng } = useLocalSearchParams<{ id: string; lat: string; lng: string }>();

  const latitude = Number.parseFloat(lat ?? '0');
  const longitude = Number.parseFloat(lng ?? '0');
  const valid =
    Number.isFinite(latitude) && Number.isFinite(longitude) && (latitude !== 0 || longitude !== 0);

  const region = useMemo(
    () => ({
      latitude: valid ? latitude : 0,
      longitude: valid ? longitude : 0,
      latitudeDelta: 0.008,
      longitudeDelta: 0.008,
    }),
    [valid, latitude, longitude],
  );

  const openExternal = () => {
    const scheme = Platform.select({
      ios: `maps://app?daddr=${latitude},${longitude}&dirflg=d`,
      default: `google.navigation:q=${latitude},${longitude}`,
    });
    const web = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
    Linking.canOpenURL(scheme)
      .then((ok: boolean) => Linking.openURL(ok ? scheme : web))
      .catch(() => Linking.openURL(web));
  };

  if (!valid) {
    return (
      <View style={styles.miss}>
        <Ionicons name="location-outline" size={40} color={colors.textFaint} />
        <Text style={styles.missTitle}>No usable coordinates</Text>
        <Text style={styles.missText}>This incident did not include a valid location.</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <MapView style={{ flex: 1 }} region={region}>
        <Marker
          coordinate={{ latitude, longitude }}
          title={`Incident ${id?.slice(0, 8) ?? ''}`}
          description="Reported by ESP32 device"
          pinColor="#F43F5E"
        />
      </MapView>

      <View style={styles.sheet}>
        <View style={styles.coordRow}>
          <View style={styles.pin}>
            <Ionicons name="location-sharp" size={20} color={colors.danger} />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.coordLabel}>INCIDENT COORDINATES</Text>
            <Text style={styles.coordValue}>
              {latitude.toFixed(6)}, {longitude.toFixed(6)}
            </Text>
          </View>
        </View>
        <Pressable style={styles.navBtn} onPress={openExternal}>
          <Ionicons name="navigate" size={19} color="#fff" style={{ marginRight: 8 }} />
          <Text style={styles.navText}>Navigate to scene</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    paddingBottom: 34,
  },
  coordRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  pin: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coordLabel: { color: colors.textFaint, fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  coordValue: { color: colors.text, fontSize: 15, fontWeight: '700', marginTop: 3 },
  navBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  miss: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: 40 },
  missTitle: { color: colors.text, fontSize: 17, fontWeight: '700', marginTop: 16 },
  missText: { color: colors.textFaint, fontSize: 13, marginTop: 6, textAlign: 'center' },
});
