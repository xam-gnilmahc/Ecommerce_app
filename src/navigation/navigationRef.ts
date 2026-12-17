import { createNavigationContainerRef } from '@react-navigation/native';
import { RootStackParamList } from '../types/navigation';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

let pendingOrderId: number | null = null;

export function openOrderFromNotification(orderId: number) {
  if (navigationRef.isReady()) {
    navigationRef.navigate('OrderDetail', { id: orderId });
    pendingOrderId = null;
  } else {
    pendingOrderId = orderId;
  }
}

export function flushPendingOrder() {
  if (pendingOrderId === null || !navigationRef.isReady()) return;
  const orderId = pendingOrderId;
  pendingOrderId = null;
  navigationRef.navigate('OrderDetail', { id: orderId });
}
