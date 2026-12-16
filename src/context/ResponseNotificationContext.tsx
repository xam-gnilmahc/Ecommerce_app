import React, {
  createContext,
  useState,
  ReactNode,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import NetInfo from '@react-native-community/netinfo';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Platform,
  StatusBar,
} from 'react-native';
import * as Animatable from 'react-native-animatable';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { FONT } from '../theme';

const { width } = Dimensions.get('window');

type NotificationType = 'success' | 'error';

type Notification = {
  message: string;
  type: NotificationType;
};

type ResponseNotificationContextType = {
  showResponse: (message: string, type?: NotificationType) => void;
};

export const ResponseNotificationContext =
  createContext<ResponseNotificationContextType>({
    showResponse: () => {},
  });

export const ResponseNotificationProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [notification, setNotification] = useState<Notification | null>(null);
  const [offline, setOffline] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearHideTimer = useCallback(() => {
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
  }, []);

  // stop the pending timer when the provider unmounts
  useEffect(() => clearHideTimer, [clearHideTimer]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setOffline(!state.isConnected || state.isInternetReachable === false);
    });
    NetInfo.fetch().then(state => {
      setOffline(!state.isConnected || state.isInternetReachable === false);
    });
    return () => unsubscribe();
  }, []);

  const showResponse = useCallback(
    (message: string, type: NotificationType = 'success') => {
      // Offline, the OfflineBanner already tells the user; suppress error
      // toasts that would stack on it.
      if (type === 'error' && offline) return;
      if (message && message.toLowerCase().includes('no internet connection'))
        return;
      // a new message replaces the old one, so its old timer must be cleared
      clearHideTimer();
      setNotification({ message, type });
      hideTimer.current = setTimeout(() => {
        setNotification(null);
        hideTimer.current = null;
      }, 2000);
    },
    [offline, clearHideTimer],
  );

  const dismiss = useCallback(() => {
    clearHideTimer();
    setNotification(null);
  }, [clearHideTimer]);

  // A new object here each render re-rendered every consumer (Login, Cart,
  // Orders...) on each toast or NetInfo event. Memo keeps it stable.
  const value = useMemo(() => ({ showResponse }), [showResponse]);

  const isSuccess = notification?.type === 'success';

  return (
    <ResponseNotificationContext.Provider value={value}>
      {children}

      {notification && (
        <Animatable.View
          animation="fadeInDown"
          duration={300}
          easing="ease-out-cubic"
          style={styles.container}
          accessibilityLiveRegion="polite"
        >
          <View
            style={[
              styles.toast,
              isSuccess ? styles.toastSuccess : styles.toastError,
            ]}
          >
            <Ionicons
              name={
                isSuccess ? 'checkmark-circle-outline' : 'alert-circle-outline'
              }
              size={20}
              color={isSuccess ? '#000000' : '#8B0000'}
              style={styles.icon}
            />

            <Text style={styles.toastText}>{notification.message}</Text>

            <TouchableOpacity
              onPress={dismiss}
              style={styles.closeButton}
              accessibilityLabel="Close message"
            >
              <Ionicons name="close" size={18} color="#000000" />
            </TouchableOpacity>
          </View>
        </Animatable.View>
      )}
    </ResponseNotificationContext.Provider>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 56 : (StatusBar.currentHeight || 20) + 8,
    left: 16,
    right: 16,
    zIndex: 9999,
    alignItems: 'center',
  },
  toastSuccess: { borderColor: '#000000' },
  toastError: { borderColor: '#8B0000' },
  toast: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: Math.min(width - 32, 480),
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: '#FFFFFF',
  },
  toastText: {
    flex: 1,
    fontFamily: FONT, fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    color: '#000000',
    marginTop: 1,
  },
  icon: {
    marginRight: 10,
    marginTop: 1,
  },
  closeButton: {
    marginLeft: 10,
    padding: 2,
  },
});
