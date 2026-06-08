// LittleGurd Mobile — Alerts Screen (tab: Alerts)
// Shows active alerts breakdown and alert history
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand, Radius, Shadow } from '@/lib/brand';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { getAlertEmoji, getAlertLabel, formatTime } from '@/lib/helpers';
import type { Bag, Telemetry } from '@/lib/types';

interface AlertsScreenProps {
  history: Telemetry[];
  selectedBag: Bag | null;
  latest: Telemetry | null;
}

interface AlertStat {
  type: string | null;
  label: string;
  emoji: string;
  color: string;
  bgColor: string;
  borderColor: string;
  count: number;
}

export default function AlertsScreen({ history, selectedBag, latest }: AlertsScreenProps) {
  const insets = useSafeAreaInsets();

  const total = history.length;
  const alertRows = history.filter((r) => !!r.alert_type);
  const goodRows  = history.filter((r) => !r.alert_type);

  const alertStats: AlertStat[] = [
    {
      type: null,
      label: 'All Good',
      emoji: '🛡️',
      color: '#16a34a',
      bgColor: Brand.greenBg,
      borderColor: Brand.greenBorder,
      count: goodRows.length,
    },
    {
      type: 'ZIP_OPEN',
      label: 'Zip Open',
      emoji: '🔓',
      color: '#92400e',
      bgColor: Brand.amberBg,
      borderColor: '#fde68a',
      count: history.filter((r) => r.alert_type === 'ZIP_OPEN').length,
    },
    {
      type: 'HEAVY_BAG',
      label: 'Heavy Bag',
      emoji: '⚠️',
      color: '#92400e',
      bgColor: Brand.amberBg,
      borderColor: '#fde68a',
      count: history.filter((r) => r.alert_type === 'HEAVY_BAG').length,
    },
    {
      type: 'BAG_NOT_WORN',
      label: 'Not Worn',
      emoji: '🚶',
      color: '#b91c1c',
      bgColor: Brand.redBg,
      borderColor: Brand.redBorder,
      count: history.filter((r) => r.alert_type === 'BAG_NOT_WORN').length,
    },
    {
      type: 'LOW_BATTERY',
      label: 'Low Battery',
      emoji: '🪫',
      color: '#b91c1c',
      bgColor: Brand.redBg,
      borderColor: Brand.redBorder,
      count: history.filter((r) => r.alert_type === 'LOW_BATTERY').length,
    },
  ];

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: Brand.pageBg }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 100 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.heading}>Alerts</Text>
        <Text style={styles.subheading}>
          {selectedBag
            ? `Alert summary for ${selectedBag.bag_code}`
            : 'Select a bag to see alerts'}
        </Text>
      </View>

      {/* Current Alert Big Card */}
      <Text style={styles.sectionTitle}>Current Status</Text>
      <Card
        variant={latest?.alert_type ? 'red' : 'green'}
        style={styles.currentAlertCard}
      >
        <Text style={styles.currentAlertEmoji}>{getAlertEmoji(latest?.alert_type)}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.currentAlertLabel}>Current Alert</Text>
          <Text style={[
            styles.currentAlertValue,
            { color: latest?.alert_type ? Brand.red : Brand.green },
          ]}>
            {getAlertLabel(latest?.alert_type)}
          </Text>
          {latest && (
            <Text style={styles.currentAlertTime}>
              As of {formatTime(latest.created_at)}
            </Text>
          )}
        </View>
        <Badge
          label={latest?.alert_type ? 'Alert' : 'Safe'}
          variant={latest?.alert_type ? 'danger' : 'safe'}
          dot
        />
      </Card>

      {/* Alert stats */}
      <Text style={styles.sectionTitle}>Alert Breakdown</Text>
      <View style={styles.statsGrid}>
        {alertStats.map((stat) => (
          <View
            key={stat.label}
            style={[styles.statCard, { backgroundColor: stat.bgColor, borderColor: stat.borderColor }]}
          >
            <Text style={styles.statEmoji}>{stat.emoji}</Text>
            <Text style={[styles.statCount, { color: stat.color }]}>{stat.count}</Text>
            <Text style={[styles.statLabel, { color: stat.color }]}>{stat.label}</Text>
            {total > 0 && (
              <Text style={[styles.statPct, { color: stat.color }]}>
                {Math.round((stat.count / total) * 100)}%
              </Text>
            )}
          </View>
        ))}
      </View>

      {/* Visual breakdown bar */}
      {total > 0 && (
        <>
          <Text style={styles.sectionTitle}>Frequency Chart</Text>
          <Card style={styles.barCard}>
            {alertStats.filter((s) => s.count > 0).map((stat) => (
              <View key={stat.label} style={styles.barRow}>
                <Text style={styles.barLabel}>{stat.emoji} {stat.label}</Text>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${Math.round((stat.count / total) * 100)}%` as any,
                        backgroundColor: stat.color,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.barPct, { color: stat.color }]}>
                  {Math.round((stat.count / total) * 100)}%
                </Text>
              </View>
            ))}
          </Card>
        </>
      )}

      {/* Recent alert history */}
      {alertRows.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Recent Alerts</Text>
          <Card noPad style={styles.alertList}>
            {alertRows.slice(0, 8).map((row, idx) => (
              <View key={row.id}>
                <View style={styles.alertRow}>
                  <Text style={styles.alertRowEmoji}>{getAlertEmoji(row.alert_type)}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.alertRowLabel}>{getAlertLabel(row.alert_type)}</Text>
                    <Text style={styles.alertRowTime}>{formatTime(row.created_at)}</Text>
                  </View>
                  <Badge
                    label={row.alert_type ?? ''}
                    variant="danger"
                    small
                  />
                </View>
                {idx < alertRows.length - 1 && <View style={styles.divider} />}
              </View>
            ))}
          </Card>
        </>
      )}

      {/* Empty state */}
      {!selectedBag && (
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyEmoji}>🔔</Text>
          <Text style={styles.emptyTitle}>No Bag Selected</Text>
          <Text style={styles.emptyText}>Select a bag from the Bags tab to view alerts.</Text>
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 12 },

  header: { marginBottom: 4 },
  heading: { fontSize: 22, fontWeight: '800', color: Brand.navy },
  subheading: { fontSize: 13, color: Brand.grayLight, marginTop: 2 },

  sectionTitle: { fontSize: 15, fontWeight: '700', color: Brand.navy, marginTop: 4 },

  currentAlertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
  },
  currentAlertEmoji: { fontSize: 36 },
  currentAlertLabel: { fontSize: 11, fontWeight: '700', color: Brand.grayLight, textTransform: 'uppercase', letterSpacing: 0.5 },
  currentAlertValue: { fontSize: 20, fontWeight: '800', marginVertical: 2 },
  currentAlertTime: { fontSize: 11, color: Brand.grayLight },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    flex: 1,
    minWidth: '28%',
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
    gap: 3,
    ...Shadow.card,
  },
  statEmoji: { fontSize: 22 },
  statCount: { fontSize: 26, fontWeight: '800', letterSpacing: -1 },
  statLabel: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  statPct: { fontSize: 11, fontWeight: '600', opacity: 0.7 },

  barCard: { gap: 10 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barLabel: { fontSize: 12, color: Brand.navy, width: 100 },
  barTrack: {
    flex: 1,
    height: 8,
    backgroundColor: Brand.border,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  barFill: { height: '100%', borderRadius: Radius.full },
  barPct: { fontSize: 12, fontWeight: '700', width: 36, textAlign: 'right' },

  alertList: { overflow: 'hidden' },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  alertRowEmoji: { fontSize: 22 },
  alertRowLabel: { fontSize: 14, fontWeight: '700', color: Brand.navy },
  alertRowTime: { fontSize: 11, color: Brand.grayLight, marginTop: 1 },
  divider: { height: 1, backgroundColor: Brand.border, marginHorizontal: 14 },

  emptyCard: { alignItems: 'center', paddingVertical: 40, gap: 10, marginTop: 20 },
  emptyEmoji: { fontSize: 52 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Brand.navy },
  emptyText: { fontSize: 13, color: Brand.gray, textAlign: 'center', lineHeight: 20 },
});
