import * as Notifications from 'expo-notifications';

// Show alerts even while the app is foregrounded.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Fires a local notification when a new PENDING incident appears
 * during dashboard polling. (Full push requires an Expo push token
 * registered server-side; the backend doesn't expose that yet.)
 */
export async function alertNewIncident(count: number, latestDeviceId: string) {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: count === 1 ? '🚨 New emergency reported' : `🚨 ${count} new emergencies`,
        body: latestDeviceId
          ? `ESP32 device ${latestDeviceId} reported a road accident. Open the command dashboard.`
          : 'A new road accident was reported. Open the command dashboard.',
        sound: true,
      },
      trigger: null,
    });
  } catch {
    // Notifications may be denied or unavailable (e.g. web) — never crash polling.
  }
}
