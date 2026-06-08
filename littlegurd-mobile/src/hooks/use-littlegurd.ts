// LittleGurd Mobile — Custom hook for Supabase data + realtime
import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import type { Bag, Telemetry, DeviceStatus } from '@/lib/types';

export function useLittleGurd() {
  const [bags, setBags] = useState<Bag[]>([]);
  const [selectedBag, setSelectedBag] = useState<Bag | null>(null);
  const [latest, setLatest] = useState<Telemetry | null>(null);
  const [history, setHistory] = useState<Telemetry[]>([]);
  const [deviceStatus, setDeviceStatus] = useState<DeviceStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [bagsLoading, setBagsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [realtimeStatus, setRealtimeStatus] = useState('Connecting…');
  const channelsRef = useRef<ReturnType<typeof supabase.channel>[]>([]);

  // ── Load all bags ──────────────────────────────────────────
  async function loadBags() {
    setBagsLoading(true);
    const { data, error } = await supabase
      .from('bags')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setErrorMessage(error.message);
      setBagsLoading(false);
      return;
    }

    const bagList = (data as Bag[]) || [];
    setBags(bagList);

    if (!selectedBag && bagList.length > 0) {
      setSelectedBag(bagList[0]);
    }
    setBagsLoading(false);
  }

  // ── Create new bag ─────────────────────────────────────────
  async function createBag(
    bagCode: string,
    childName: string,
    parentName: string
  ): Promise<Bag | null> {
    const { data, error } = await supabase
      .from('bags')
      .insert({
        bag_code: bagCode.trim(),
        child_name: childName.trim(),
        parent_name: parentName.trim() || null,
      })
      .select()
      .single();

    if (error) {
      setErrorMessage(error.message);
      return null;
    }

    const newBag = data as Bag;
    setBags((prev) => [newBag, ...prev]);
    setSelectedBag(newBag);
    return newBag;
  }

  // ── Load telemetry for selected bag ───────────────────────
  async function loadTelemetry(bagId: string) {
    setLoading(true);
    setErrorMessage('');
    const { data, error } = await supabase
      .from('telemetry')
      .select('*')
      .eq('bag_id', bagId)
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) {
      setErrorMessage(error.message);
      setLoading(false);
      return;
    }

    const rows = (data as Telemetry[]) || [];
    setHistory(rows);
    setLatest(rows[0] ?? null);
    setLoading(false);
  }

  // ── Load device status ─────────────────────────────────────
  async function loadDeviceStatus(bagId: string) {
    const { data, error } = await supabase
      .from('device_status')
      .select('*')
      .eq('bag_id', bagId)
      .maybeSingle();

    if (error) return;
    setDeviceStatus(data as DeviceStatus | null);
  }

  // ── Refresh everything for selected bag ───────────────────
  async function refresh() {
    if (!selectedBag?.id) return;
    await Promise.all([
      loadTelemetry(selectedBag.id),
      loadDeviceStatus(selectedBag.id),
    ]);
  }

  // ── Initial load ───────────────────────────────────────────
  useEffect(() => {
    loadBags();
  }, []);

  // ── Realtime subscriptions when selectedBag changes ───────
  useEffect(() => {
    if (!selectedBag?.id) return;

    loadTelemetry(selectedBag.id);
    loadDeviceStatus(selectedBag.id);

    // Clean up previous channels
    channelsRef.current.forEach((ch) => supabase.removeChannel(ch));
    channelsRef.current = [];

    const telCh = supabase
      .channel(`mobile-tele-${selectedBag.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'telemetry',
          filter: `bag_id=eq.${selectedBag.id}`,
        },
        (payload) => {
          const row = payload.new as Telemetry;
          setLatest(row);
          setHistory((prev) => [row, ...prev].slice(0, 10));
        }
      )
      .subscribe((status) => setRealtimeStatus(status));

    const devCh = supabase
      .channel(`mobile-dev-${selectedBag.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'device_status',
          filter: `bag_id=eq.${selectedBag.id}`,
        },
        (payload) => {
          setDeviceStatus(payload.new as DeviceStatus);
        }
      )
      .subscribe();

    channelsRef.current = [telCh, devCh];

    return () => {
      channelsRef.current.forEach((ch) => supabase.removeChannel(ch));
      channelsRef.current = [];
    };
  }, [selectedBag?.id]);

  return {
    // Data
    bags,
    selectedBag,
    latest,
    history,
    deviceStatus,
    // Status
    loading,
    bagsLoading,
    errorMessage,
    realtimeStatus,
    // Actions
    setSelectedBag,
    setErrorMessage,
    loadBags,
    createBag,
    refresh,
  };
}
