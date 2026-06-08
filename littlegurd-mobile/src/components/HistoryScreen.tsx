// LittleGurd Mobile — History Screen (tab: History)
// Shows paginated telemetry history table for selected bag
import React from 'react';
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
import { Brand, Radius } from '@/lib/brand';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatTime, getAlertLabel, getBatteryLevel } from '@/lib/helpers';
import type { Bag, Telemetry } from '@/lib/types';

interface HistoryScreenProps {
  history: Telemetry[];
  selectedBag: Bag | null;
  loading: boolean;
  onRefresh: () => void;
}

function RowItem({ row, bagCode }: { row: Telemetry; bagCode: string }) {
  const alertLabel = getAlertLabel(row.alert_type);
  const alertVariant: any = !row.alert_type ? 'safe' :
    row.alert_type === 'ZIP_OPEN' ? 'warn' :
    row.alert_type === 'HEAVY_BAG' ? 'warn' : 'danger';

  const battVariant: any =
    getBatteryLevel(row.battery_percent) === 'low' ? 'danger' :
    getBatteryLevel(row.battery_percent) === 'medium' ? 'warn' : 'safe';

  return (
    <View style={row_styles.row}>
      {/* Time + Bag Code */}
      <View style={row_styles.topRow}>
        <Text style={row_styles.time}>{formatTime(row.created_at)}</Text>
        <Text style={row_styles.bagCode}>{bagCode}</Text>
      </View>

      {/* Chips row */}
      <View style={row_styles.chips}>
        <Badge
          label={`${row.weight_kg} kg`}
          variant={row.weight_kg > 6 ? 'warn' : 'safe'}
          small
        />
        <Badge
          label={row.zip_closed ? 'Zip Closed' : 'Zip Open'}
          variant={row.zip_closed ? 'safe' : 'danger'}
          small
        />
        <Badge
          label={row.is_worn ? 'Worn' : 'Not Worn'}
          variant={row.is_worn ? 'safe' : 'warn'}
          small
        />
        <Badge
          label={`${row.battery_percent}%`}
          variant={battVariant}
          small
        />
        <Badge
          label={alertLabel}
          variant={alertVariant}
          small
        />
      </View>
    </View>
  );
}

export default function HistoryScreen({
  history,
  selectedBag,
  loading,
  onRefresh,
}: HistoryScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: Brand.pageBg }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 100 },
      ]}
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={onRefresh}
          tintColor={Brand.primary}
          colors={[Brand.primary]}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.heading}>Recent Activity</Text>
          <Text style={styles.subheading}>
            {selectedBag
              ? `Last ${history.length} records for ${selectedBag.bag_code}`
              : 'Select a bag to view history'}
          </Text>
        </View>
      </View>

      {!selectedBag ? (
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyEmoji}>📋</Text>
          <Text style={styles.emptyTitle}>No Bag Selected</Text>
          <Text style={styles.emptyText}>
            Go to the Bags tab and select a bag to see its history.
          </Text>
        </Card>
      ) : loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={Brand.primary} />
          <Text style={styles.loadingText}>Loading history…</Text>
        </View>
      ) : history.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyEmoji}>📡</Text>
          <Text style={styles.emptyTitle}>No Records Yet</Text>
          <Text style={styles.emptyText}>
            Start the Python simulator with this bag's ID to generate telemetry data.
          </Text>
        </Card>
      ) : (
        <Card noPad style={styles.historyCard}>
          {/* Column headers */}
          <View style={styles.colHeader}>
            <Text style={styles.colHeaderText}>Time</Text>
            <Text style={styles.colHeaderText}>Bag</Text>
            <Text style={styles.colHeaderText}>Status Indicators</Text>
          </View>

          {history.map((row, idx) => (
            <View key={row.id}>
              <RowItem row={row} bagCode={selectedBag.bag_code} />
              {idx < history.length - 1 && <View style={styles.divider} />}
            </View>
          ))}
        </Card>
      )}

      {/* Legend */}
      {history.length > 0 && (
        <Card style={styles.legendCard}>
          <Text style={styles.legendTitle}>Legend</Text>
          <View style={styles.legendGrid}>
            {[
              { label: 'All Good',  variant: 'safe'   as const },
              { label: 'Warning',   variant: 'warn'   as const },
              { label: 'Alert',     variant: 'danger' as const },
            ].map((item) => (
              <View style={styles.legendRow} key={item.label}>
                <Badge label={item.label} variant={item.variant} small />
                <Text style={styles.legendText}>
                  {item.label === 'All Good'  ? 'Normal readings' :
                   item.label === 'Warning'   ? 'Needs attention' : 'Immediate action'}
                </Text>
              </View>
            ))}
          </View>
        </Card>
      )}
    </ScrollView>
  );
}

const row_styles = StyleSheet.create({
  row: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  time: { fontSize: 12, color: Brand.gray, fontWeight: '600' },
  bagCode: {
    fontSize: 11,
    color: Brand.primary,
    fontWeight: '700',
    backgroundColor: Brand.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
});

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 12 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  heading: { fontSize: 22, fontWeight: '800', color: Brand.navy },
  subheading: { fontSize: 13, color: Brand.grayLight, marginTop: 2 },

  loadingBox: { alignItems: 'center', paddingVertical: 48, gap: 12 },
  loadingText: { fontSize: 14, color: Brand.grayLight },

  emptyCard: { alignItems: 'center', paddingVertical: 40, gap: 10, marginTop: 20 },
  emptyEmoji: { fontSize: 52 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Brand.navy },
  emptyText: { fontSize: 13, color: Brand.gray, textAlign: 'center', lineHeight: 20 },

  historyCard: { overflow: 'hidden' },
  colHeader: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: Brand.pageBg,
    borderBottomWidth: 1,
    borderBottomColor: Brand.border,
  },
  colHeaderText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.grayLight,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    flex: 1,
  },
  divider: { height: 1, backgroundColor: Brand.border, marginHorizontal: 14 },

  legendCard: { gap: 8 },
  legendTitle: { fontSize: 13, fontWeight: '700', color: Brand.navy, marginBottom: 4 },
  legendGrid: { gap: 8 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  legendText: { fontSize: 12, color: Brand.gray },
});
