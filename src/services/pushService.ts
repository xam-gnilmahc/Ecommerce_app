import { PermissionsAndroid, Platform } from 'react-native';
import { pusherBeams } from 'rn-pusher-beams-sdk';
import setting from '../config/setting';
import { apiClient } from '../api/apiClient';
import { getAccessToken } from '../api/tokenStore';

const instanceId = String(setting.PUSHER_BEAMS_INSTANCE_ID || '12effc35-a27f-4fd4-ba62-1812b323b16c').trim();
const supabaseUrl = String(setting.SUPABASE_URL || 'https://fzliiwigydluhgbuvnmr.supabase.co').replace(/\/+$/, '');
const beamsAuthBaseUrl = `${supabaseUrl}/functions/v1/beams-auth`;

let started = false;

//Request permission for push notifications on Android 13+
const requestAndroidPermission = async () => {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 33) return;
  try {
    await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
  } catch (error) {
    console.warn('Push permission request failed:', error);
  }
};

// Ensure the Pusher Beams SDK is started before using it
const ensureStarted = async () => {
  if (started) return true;
  if (!instanceId) {
    console.warn('PUSHER_BEAMS_INSTANCE_ID is missing');
    return false;
  }
  // the SDK needs this call before start
  await pusherBeams.registerForRemoteNotifications();
  await pusherBeams.start(instanceId);
  started = true;
  return true;
};

// Register the user with Pusher Beams for push notifications
export async function registerPushUser(userId: string) {
  try {
    if (!userId) return;
    if (!(await ensureStarted())) return;
    await requestAndroidPermission();
    const token = getAccessToken();
    if (!token) return;
    console.log('Calling pusherBeams.setUserId with userId:', userId, 'beamsAuthUrl:', beamsAuthBaseUrl);
    pusherBeams.setUserId(userId, beamsAuthBaseUrl, token);
  } catch (error) {
    console.warn('Push register failed:', error);
  }
}

// Unregister the user from Pusher Beams for push notifications
export function unregisterPushUser() {
  try {
    if (started) pusherBeams.clearAllState();
  } catch (error) {
    console.warn('Push unregister failed:', error);
  }
}

// Extract the order ID from a push notification message, if present
export function notificationOrderId(message: any): number | null {
  const candidates = [
    message?.orderId,
    message?.data?.orderId,
    message?.aps?.orderId,
    message?.userInfo?.orderId,
    message?.notification?.data?.orderId,
  ];
  for (const value of candidates) {
    const id = Number(value);
    if (Number.isFinite(id) && id > 0) return id;
  }
  return null;
}

// Send a push notification to the user about their order
export async function sendOrderPush(
  userId: string,
  orderId: number,
  message: string,
  type = 0,
) {
  try {
    await apiClient.post(
      '/functions/v1/send-order-push',
      { userId, orderId, message, type },
      { auth: false },
    );
  } catch (error) {
    console.warn('Order push failed:', error);
  }
}

// Send an order event to the user, which can be used for in-app notifications or other channels
export async function sendOrderEvent(
  userId: string,
  orderId: number,
  title: string,
  message: string,
  type = 0,
) {
  try {
    await apiClient.post(
      '/functions/v1/send-order-event',
      { userId, orderId, title, message, type },
      { auth: false },
    );
  } catch (error) {
    console.warn('Order event failed:', error);
  }
}
