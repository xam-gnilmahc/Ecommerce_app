import { BRAND } from '../theme';

// Status colours shared by the orders list and the order detail screen,
// so a status always looks the same on both.
export const STATUS_COLOR: Record<string, string> = {
  pending: '#9A5B00',
  confirmed: '#3D4A63',
  packed: '#3D4A63',
  shipped: '#2B5F3B',
  shippedout: '#2B5F3B',
  outfordelivery: '#9A5B00',
  delivered: '#1F6B35',
  cancelled: '#8B2F2F',
};

export const STATUS_BG: Record<string, string> = {
  pending: '#FDF4E7',
  confirmed: '#EEF1F7',
  packed: '#EEF1F7',
  shipped: '#EDF3EE',
  shippedout: '#EDF3EE',
  outfordelivery: '#FDF4E7',
  delivered: '#E9F4EC',
  cancelled: '#FBEEEE',
};

export const statusSlug = (status?: string) =>
  String(status || '')
    .toLowerCase()
    .replace(/\s+/g, '-');

// Lifecycle order, so status chips on the Orders screen read left to right
// the way an order actually moves (Pending → … → Delivered / Cancelled).
export const STATUS_ORDER = [
  'pending',
  'confirmed',
  'packed',
  'shipped',
  'shippedout',
  'outfordelivery',
  'delivered',
  'cancelled',
];

export const statusRank = (slug: string) => {
  const index = STATUS_ORDER.indexOf(slug);
  return index === -1 ? STATUS_ORDER.length : index;
};

export const statusColor = (slug: string) => STATUS_COLOR[slug] || BRAND.ink;

export const statusBg = (slug: string) => STATUS_BG[slug] || '#F2F2F2';
