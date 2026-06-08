// LittleGurd Mobile — Shared utility helpers

export function formatTime(dateValue: string | null | undefined): string {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatDateTime(dateValue: string | null | undefined): string {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getAlertLabel(alertType: string | null | undefined): string {
  switch (alertType) {
    case 'ZIP_OPEN':     return 'Zip Open';
    case 'BAG_NOT_WORN': return 'Bag Not Worn';
    case 'HEAVY_BAG':    return 'Heavy Bag';
    case 'LOW_BATTERY':  return 'Low Battery';
    default:             return alertType || 'All Good';
  }
}

export function getAlertEmoji(alertType: string | null | undefined): string {
  switch (alertType) {
    case 'ZIP_OPEN':     return '🔓';
    case 'BAG_NOT_WORN': return '🚶';
    case 'HEAVY_BAG':    return '⚠️';
    case 'LOW_BATTERY':  return '🪫';
    default:             return '🛡️';
  }
}

export function getBatteryLevel(pct: number): 'high' | 'medium' | 'low' {
  if (pct >= 50) return 'high';
  if (pct >= 30) return 'medium';
  return 'low';
}

export function shortId(id: string): string {
  if (!id) return '';
  return id.slice(0, 8) + '…';
}
