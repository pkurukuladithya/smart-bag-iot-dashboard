// LittleGurd Mobile — Shared TypeScript types
// Mirrors the Supabase table structure exactly

export interface Bag {
  id: string;
  bag_code: string;
  child_name: string;
  parent_name: string | null;
  created_at: string;
}

export interface Telemetry {
  id: string;
  bag_id: string;
  device_id: string;
  latitude: number;
  longitude: number;
  weight_kg: number;
  is_worn: boolean;
  zip_closed: boolean;
  battery_percent: number;
  alert_type: string | null;
  created_at: string;
}

export interface DeviceStatus {
  device_id: string;
  bag_id: string;
  is_online: boolean;
  last_seen: string;
  updated_at: string;
}

export type AlertType = 'ZIP_OPEN' | 'BAG_NOT_WORN' | 'HEAVY_BAG' | 'LOW_BATTERY' | null;
