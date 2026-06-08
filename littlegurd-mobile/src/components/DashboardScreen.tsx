// LittleGurd Mobile — Dashboard Screen (Home Tab)
// Shows stats, selected bag info, live telemetry cards
import React, { useContext } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand, Radius, Shadow } from '@/lib/brand';
import {
  formatTime,
  getAlertEmoji,
  getAlertLabel,
  getBatteryLevel,
} from '@/lib/helpers';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type { Bag, Telemetry, DeviceStatus } from '@/lib/types';

// ─── Props passed from parent ────────────────────────────────
interface DashboardScreenProps {
  bags: Bag[];
  selectedBag: Bag | null;
  latest: Telemetry | null;
  history: Telemetry[];
  deviceStatus: DeviceStatus | null;
  loading: boolean;
  bagsLoading: boolean;
  realtimeStatus: string;
  errorMessage: string;
  onRefresh: () => void;
  onAddBag: () => void;
  onSelectBag: (bag: Bag) => void;
  onCopyId: (id: string) => void;
}

// ─── Small stat card ─────────────────────────────────────────
function StatCard({
  label,
  value,
  sub,
  emoji,
  bg,
}: {
  label: string;
  value: number | string;
  sub: string;
  emoji: string;
  bg: string;
}) {
  return (
    <Card style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: bg }]}>
        <Text style={styles.statEmoji}>{emoji}</Text>
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statSub}>{sub}</Text>
    </Card>
  );
}

// ─── Telemetry metric card ────────────────────────────────────
function MetricCard({
  label,
  value,
  unit,
  emoji,
  subLabel,
  subVariant,
  extra,
}: {
  label: string;
  value: string | number;
  unit?: string;
  emoji: string;
  subLabel: string;
  subVariant: 'safe' | 'warn' | 'danger' | 'muted';
  extra?: React.ReactNode;
}) {
  const subColor =
    subVariant === 'safe'   ? Brand.green :
    subVariant === 'danger' ? Brand.red :
    subVariant === 'warn'   ? Brand.amber :
    Brand.grayLight;

  return (
    <Card style={styles.metricCard}>
      <Text style={styles.metricEmoji}>{emoji}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
      <View style={styles.metricValueRow}>
        <Text style={styles.metricValue}>{value}</Text>
        {unit && <Text style={styles.metricUnit}>{unit}</Text>}
      </View>
      <Text style={[styles.metricSub, { color: subColor }]}>{subLabel}</Text>
      {extra}
    </Card>
  );
}

// ─── Battery bar ─────────────────────────────────────────────
function BatteryBar({ pct }: { pct: number }) {
  const level = getBatteryLevel(pct);
  const color =
    level === 'high'   ? Brand.green :
    level === 'medium' ? Brand.amber :
    Brand.red;

  return (
    <View style={styles.batteryWrap}>
      <View style={[styles.batteryFill, { width: `${pct}%` as any, backgroundColor: color }]} />
    </View>
  );
}

// ─── Main component ───────────────────────────────────────────
export default function DashboardScreen({
  bags,
  selectedBag,
  latest,
  history,
  deviceStatus,
  loading,
  bagsLoading,
  realtimeStatus,
  errorMessage,
  onRefresh,
  onAddBag,
  onSelectBag,
  onCopyId,
}: DashboardScreenProps) {
  const insets = useSafeAreaInsets();
  const isOnline = deviceStatus?.is_online === true;
  const isLive = realtimeStatus === 'SUBSCRIBED';

  // Derived stats
  const totalBags   = bags.length;
  const onlineBags  = isOnline ? 1 : 0;
  const activeAlerts = latest?.alert_type ? 1 : 0;
  const battLow      = latest?.battery_percent != null && latest.battery_percent < 30 ? 1 : 0;

  const alertLevel = latest?.alert_type ? 'danger' : 'safe';
  const battVariant =
    latest == null ? 'muted' :
    getBatteryLevel(latest.battery_percent) === 'low' ? 'danger' :
    getBatteryLevel(latest.battery_percent) === 'medium' ? 'warn' : 'safe';

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: Brand.pageBg }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 100 },
      ]}
      refreshControl={
        <RefreshControl
          refreshing={loading && !!selectedBag}
          onRefresh={onRefresh}
          tintColor={Brand.primary}
          colors={[Brand.primary]}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* ── Header ── */}
      <View style={styles.header}>
        <View>
          <View style={styles.logoRow}>
            <View style={styles.logoIcon}>
              <Text style={styles.logoEmoji}>🛡️</Text>
            </View>
            <View>
              <Text style={styles.logoText}>
                Little<Text style={{ color: Brand.primary }}>Gurd</Text>
              </Text>
              <Text style={styles.logoTagline}>Smart Bag. Safe Child.</Text>
            </View>
          </View>
        </View>
        <View style={styles.headerRight}>
          <View style={[styles.liveBadge, isLive ? styles.liveBadgeLive : styles.liveBadgeDim]}>
            <View style={[styles.liveDot, { backgroundColor: isLive ? Brand.green : Brand.grayLight }]} />
            <Text style={[styles.liveText, { color: isLive ? '#16a34a' : Brand.grayLight }]}>
              {isLive ? 'Live' : 'Connecting'}
            </Text>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={onAddBag} activeOpacity={0.85}>
            <Text style={styles.addBtnText}>+ Add Bag</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Error banner ── */}
      {!!errorMessage && (
        <Card variant="red" style={styles.errorCard}>
          <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
        </Card>
      )}

      {/* ── Stats grid ── */}
      <Text style={styles.sectionTitle}>Overview</Text>
      <View style={styles.statsGrid}>
        <StatCard label="Total Bags"  value={totalBags}   sub="Registered"  emoji="🎒" bg={Brand.primaryLight} />
        <StatCard label="Online"      value={onlineBags}   sub="Connected"   emoji="📡" bg={Brand.greenBg} />
        <StatCard label="Alerts"      value={activeAlerts} sub="Active"      emoji="🔔" bg={Brand.redBg} />
        <StatCard label="Battery Low" value={battLow}      sub="Needs charge" emoji="🪫" bg={Brand.amberBg} />
      </View>

      {/* ── Selected Bag Card ── */}
      {selectedBag ? (
        <>
          <Text style={styles.sectionTitle}>Selected Bag</Text>
          <Card variant={isOnline ? 'green' : 'default'} style={styles.selectedCard}>
            <View style={styles.selectedTop}>
              <View style={styles.bagVisual}>
                <Text style={styles.bagEmoji}>🎒</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.selectedCode}>{selectedBag.bag_code}</Text>
                <Text style={styles.selectedChild}>👦 {selectedBag.child_name}</Text>
                {selectedBag.parent_name ? (
                  <Text style={styles.selectedParent}>👨 {selectedBag.parent_name}</Text>
                ) : null}
                <Badge
                  label={isOnline ? 'ONLINE' : 'OFFLINE'}
                  variant={isOnline ? 'online' : 'offline'}
                  dot
                />
                <Text style={styles.lastSeen}>
                  Last seen: {formatTime(deviceStatus?.last_seen)}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.copyBtn}
              onPress={() => onCopyId(selectedBag.id)}
              activeOpacity={0.75}
            >
              <Text style={styles.copyBtnText}>📋 Copy Bag ID for Simulator</Text>
            </TouchableOpacity>
          </Card>

          {/* Offline warning */}
          {!isOnline && deviceStatus && (
            <Card variant="red" style={styles.offlineCard}>
              <Text style={styles.offlineTitle}>📴 Device Offline</Text>
              <Text style={styles.offlineText}>
                Showing last recorded data. Simulator is not sending updates.
              </Text>
            </Card>
          )}

          {/* ── GPS Card ── */}
          {latest && (
            <>
              <Text style={styles.sectionTitle}>Location</Text>
              <Card style={styles.gpsCard}>
                <Text style={styles.gpsSectionLabel}>📍 GPS Coordinates</Text>
                <Text style={styles.gpsCoords}>
                  {latest.latitude?.toFixed(6)},{'\n'}{latest.longitude?.toFixed(6)}
                </Text>
                <View style={styles.mapPlaceholder}>
                  <View style={styles.mapGrid} />
                  <Text style={styles.mapPin}>📍</Text>
                  <View style={styles.mapChip}>
                    <Text style={styles.mapChipText}>
                      {latest.latitude?.toFixed(4)}, {latest.longitude?.toFixed(4)}
                    </Text>
                  </View>
                </View>
              </Card>
            </>
          )}

          {/* ── Telemetry Section ── */}
          <Text style={styles.sectionTitle}>Live Telemetry</Text>

          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={Brand.primary} />
              <Text style={styles.loadingText}>Loading telemetry…</Text>
            </View>
          ) : !latest ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>📡</Text>
              <Text style={styles.emptyTitle}>No Telemetry Yet</Text>
              <Text style={styles.emptyText}>
                Copy the Bag ID and paste it into your Python simulator to start sending data.
              </Text>
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => onCopyId(selectedBag.id)}
                activeOpacity={0.85}
              >
                <Text style={styles.addBtnText}>📋 Copy Bag ID</Text>
              </TouchableOpacity>
            </Card>
          ) : (
            <>
              {/* Telemetry 2-column grid */}
              <View style={styles.metricsGrid}>
                {/* Weight */}
                <MetricCard
                  label="Weight"
                  value={latest.weight_kg}
                  unit=" kg"
                  emoji="⚖️"
                  subLabel={latest.weight_kg > 6 ? '⚠️ Heavy bag' : '✓ Normal'}
                  subVariant={latest.weight_kg > 6 ? 'danger' : 'safe'}
                />

                {/* Battery */}
                <MetricCard
                  label="Battery"
                  value={latest.battery_percent}
                  unit="%"
                  emoji="🔋"
                  subLabel={
                    getBatteryLevel(latest.battery_percent) === 'low'    ? '⚠️ Low battery' :
                    getBatteryLevel(latest.battery_percent) === 'medium' ? '◑ Moderate' : '✓ Healthy'
                  }
                  subVariant={battVariant}
                  extra={<BatteryBar pct={latest.battery_percent} />}
                />

                {/* Zip */}
                <MetricCard
                  label="Zip Status"
                  value={latest.zip_closed ? 'Closed' : 'Open'}
                  emoji={latest.zip_closed ? '🔒' : '🔓'}
                  subLabel={latest.zip_closed ? '✓ Secured' : '⚠️ Zip open!'}
                  subVariant={latest.zip_closed ? 'safe' : 'danger'}
                />

                {/* Wearing */}
                <MetricCard
                  label="Wearing"
                  value={latest.is_worn ? 'Worn' : 'Not Worn'}
                  emoji={latest.is_worn ? '🙋' : '🚶'}
                  subLabel={latest.is_worn ? '✓ Good' : '⚠️ Not worn'}
                  subVariant={latest.is_worn ? 'safe' : 'warn'}
                />
              </View>

              {/* Alert card — full width */}
              <Card
                variant={latest.alert_type ? 'red' : 'green'}
                style={styles.alertCard}
              >
                <View style={styles.alertRow}>
                  <Text style={styles.alertEmoji}>{getAlertEmoji(latest.alert_type)}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.alertLabel}>Current Alert</Text>
                    <Text style={[
                      styles.alertValue,
                      { color: latest.alert_type ? Brand.red : Brand.green },
                    ]}>
                      {getAlertLabel(latest.alert_type)}
                    </Text>
                  </View>
                  <Badge
                    label={latest.alert_type ? 'Action Required' : 'All Clear'}
                    variant={latest.alert_type ? 'danger' : 'safe'}
                    small
                  />
                </View>
              </Card>
            </>
          )}
        </>
      ) : (
        /* No bag selected empty state */
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyEmoji}>🎒</Text>
          <Text style={styles.emptyTitle}>No Bag Selected</Text>
          <Text style={styles.emptyText}>
            Go to the Bags tab to select or add a smart bag.
          </Text>
          <TouchableOpacity style={styles.addBtn} onPress={onAddBag} activeOpacity={0.85}>
            <Text style={styles.addBtnText}>+ Add New Bag</Text>
          </TouchableOpacity>
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 8 },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Brand.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoEmoji: { fontSize: 20 },
  logoText: { fontSize: 20, fontWeight: '800', color: Brand.navy, letterSpacing: -0.5 },
  logoTagline: { fontSize: 10, color: Brand.grayLight, fontWeight: '600' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  liveBadgeLive: { backgroundColor: Brand.greenBg, borderColor: Brand.greenBorder },
  liveBadgeDim:  { backgroundColor: Brand.pageBg, borderColor: Brand.border },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  liveText: { fontSize: 11, fontWeight: '700' },
  addBtn: {
    backgroundColor: Brand.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    ...Shadow.card,
  },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },

  // Section
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Brand.navy,
    marginTop: 8,
    marginBottom: 4,
  },

  // Error
  errorCard: { marginBottom: 4 },
  errorText: { fontSize: 13, color: '#b91c1c', fontWeight: '600' },

  // Stats
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 4,
  },
  statCard: {
    flex: 1,
    minWidth: '44%',
    alignItems: 'flex-start',
    gap: 4,
    padding: 14,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  statEmoji: { fontSize: 18 },
  statValue: { fontSize: 26, fontWeight: '800', color: Brand.navy, letterSpacing: -1 },
  statLabel: { fontSize: 12, fontWeight: '700', color: Brand.navy },
  statSub: { fontSize: 11, color: Brand.grayLight },

  // Selected bag
  selectedCard: { gap: 12 },
  selectedTop: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  bagVisual: {
    width: 64,
    height: 76,
    borderRadius: 14,
    backgroundColor: Brand.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Brand.primary,
  },
  bagEmoji: { fontSize: 32 },
  selectedCode: { fontSize: 22, fontWeight: '800', color: Brand.navy, marginBottom: 2 },
  selectedChild: { fontSize: 13, color: Brand.gray, marginBottom: 2 },
  selectedParent: { fontSize: 12, color: Brand.grayLight, marginBottom: 6 },
  lastSeen: { fontSize: 11, color: Brand.grayLight, marginTop: 6 },
  copyBtn: {
    backgroundColor: Brand.pageBg,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: Radius.sm,
    padding: 10,
    alignItems: 'center',
  },
  copyBtnText: { fontSize: 13, fontWeight: '600', color: Brand.navy },

  // Offline
  offlineCard: { marginBottom: 0 },
  offlineTitle: { fontSize: 14, fontWeight: '700', color: '#b91c1c', marginBottom: 4 },
  offlineText: { fontSize: 13, color: Brand.red },

  // GPS
  gpsCard: { gap: 8 },
  gpsSectionLabel: { fontSize: 11, fontWeight: '700', color: Brand.grayLight, textTransform: 'uppercase', letterSpacing: 0.8 },
  gpsCoords: { fontSize: 17, fontWeight: '700', color: Brand.navy, fontVariant: ['tabular-nums'] as any },
  mapPlaceholder: {
    height: 110,
    backgroundColor: '#e8f4fd',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#bae6fd',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  mapGrid: {
    position: 'absolute',
    inset: 0,
    opacity: 0.4,
  },
  mapPin: { fontSize: 28 },
  mapChip: {
    backgroundColor: '#fff',
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
    ...Shadow.card,
  },
  mapChipText: { fontSize: 10, fontWeight: '700', color: Brand.primary },

  // Loading/empty states
  loadingBox: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 12,
  },
  loadingText: { fontSize: 14, color: Brand.grayLight },
  emptyCard: { alignItems: 'center', paddingVertical: 32, gap: 8 },
  emptyEmoji: { fontSize: 48, marginBottom: 4 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Brand.navy },
  emptyText: { fontSize: 13, color: Brand.gray, textAlign: 'center', lineHeight: 20 },

  // Telemetry grid
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metricCard: {
    flex: 1,
    minWidth: '44%',
    gap: 2,
    padding: 14,
  },
  metricEmoji: { fontSize: 22, marginBottom: 4 },
  metricLabel: { fontSize: 11, fontWeight: '700', color: Brand.grayLight, textTransform: 'uppercase', letterSpacing: 0.5 },
  metricValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  metricValue: { fontSize: 22, fontWeight: '800', color: Brand.navy, letterSpacing: -0.5 },
  metricUnit: { fontSize: 13, fontWeight: '500', color: Brand.gray },
  metricSub: { fontSize: 12, fontWeight: '600' },

  // Battery bar
  batteryWrap: {
    height: 5,
    backgroundColor: Brand.border,
    borderRadius: Radius.full,
    marginTop: 6,
    overflow: 'hidden',
  },
  batteryFill: { height: '100%', borderRadius: Radius.full },

  // Alert card
  alertCard: { gap: 0 },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  alertEmoji: { fontSize: 28 },
  alertLabel: { fontSize: 11, fontWeight: '700', color: Brand.grayLight, textTransform: 'uppercase', marginBottom: 2 },
  alertValue: { fontSize: 18, fontWeight: '800' },
});
