import { useEffect, useRef } from 'react';
import { Linking } from 'react-native';
import { useAuth } from '../context/AuthContext';
import {
  registerPushUser,
  unregisterPushUser,
} from '../services/pushService';
import { openOrderFromNotification } from '../navigation/navigationRef';

// The native side turns a push tap into this link: myecommerceapp://order/12
function orderIdFromLink(url: string): number | null {
  const match = url.match(/^myecommerceapp:\/\/order\/(\d+)/);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isFinite(id) && id > 0 ? id : null;
}

// Keeps the phone linked to the signed-in user for Pusher Beams pushes.
const PushNotificationBridge = () => {
  const { user } = useAuth();
  const lastUserId = useRef<string | null>(null);

  useEffect(() => {
    const id = user?.id ?? null;
    console.log('PushNotificationBridge user change:', id, lastUserId.current);
    if (id) {
      if (lastUserId.current === id) return;
      lastUserId.current = id;
      console.log('Registering push user:', id);
      registerPushUser(id);
    } else {
      if (lastUserId.current) unregisterPushUser();
      lastUserId.current = null;
    }
  }, [user?.id]);

  // Open the order details when the user taps a push notification.
  useEffect(() => {
    if (!user?.id) return;

    const openFromLink = (url: string | null) => {
      if (!url) return;
      const orderId = orderIdFromLink(url);
      if (orderId) openOrderFromNotification(orderId);
    };

    // App was closed: read the link that started the app.
    Linking.getInitialURL().then(openFromLink).catch(() => {});

    // App was open or in background: listen for new links.
    const sub = Linking.addEventListener('url', event =>
      openFromLink(event.url),
    );
    return () => sub.remove();
  }, [user?.id]);

  return null;
};

export default PushNotificationBridge;
