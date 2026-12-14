// Shared formatters. Every screen shows prices and dates the same way.

export const formatCurrency = (value: unknown): string => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '$0.00';
  return `$${amount.toFixed(2)}`;
};

export const formatLineTotal = (
  unitPrice: unknown,
  quantity: unknown,
): string => formatCurrency(Number(unitPrice || 0) * Number(quantity || 0));

export const formatDate = (value: unknown): string => {
  if (!value) return '—';
  const date = new Date(value as string);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatTime = (value: unknown): string => {
  const date = new Date(value as string);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export const isSameDay = (value: unknown): boolean => {
  const date = new Date(value as string);
  if (Number.isNaN(date.getTime())) return false;
  return date.toDateString() === new Date().toDateString();
};

// "2 items" / "1 item"
export const pluralizeItems = (count: number): string =>
  `${count} ${count === 1 ? 'item' : 'items'}`;

/**
 * Shipping address from an order row. The column holds a JSON text for some
 * rows and an already-parsed object for others, so both are accepted:
 * rendering the raw object would crash the screen.
 */
export const formatAddress = (shippingAddress: unknown): string => {
  if (shippingAddress === null || shippingAddress === undefined) return '—';

  let value: unknown = shippingAddress;
  if (typeof value === 'string') {
    const text = value.trim();
    if (!text) return '—';
    try {
      value = JSON.parse(text);
    } catch {
      return text;
    }
  }

  if (value && typeof value === 'object') {
    const address = value as Record<string, unknown>;
    const line = [
      address.addressLine1,
      address.addressLine2,
      address.state,
      address.zipCode,
      address.country,
    ]
      .map(part => (typeof part === 'string' ? part.trim() : ''))
      .filter(Boolean)
      .join(', ');
    return line || '—';
  }

  return String(value);
};
