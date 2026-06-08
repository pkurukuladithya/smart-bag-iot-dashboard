// LittleGurd Mobile — Main App Orchestrator
// Wires together: data hook, tab navigation, screens, and toast
import React, { useState, useCallback } from 'react';
import {
  Clipboard,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLittleGurd } from '@/hooks/use-littlegurd';
import { Brand, Radius, Shadow } from '@/lib/brand';
import { Toast } from '@/components/ui/Toast';
import DashboardScreen from '@/components/DashboardScreen';
import BagsScreen from '@/components/BagsScreen';
import HistoryScreen from '@/components/HistoryScreen';
import AlertsScreen from '@/components/AlertsScreen';
import type { Bag } from '@/lib/types';

// ─── Tab definitions ──────────────────────────────────────────
type TabId = 'dashboard' | 'bags' | 'history' | 'alerts';

const TABS: { id: TabId; label: string; emoji: string }[] = [
  { id: 'dashboard', label: 'Dashboard', emoji: '🏠' },
  { id: 'bags',      label: 'Bags',      emoji: '🎒' },
  { id: 'history',   label: 'History',   emoji: '📋' },
  { id: 'alerts',    label: 'Alerts',    emoji: '🔔' },
];

// ─── Bottom tab bar ───────────────────────────────────────────
function TabBar({
  active,
  onChange,
  alertCount,
}: {
  active: TabId;
  onChange: (tab: TabId) => void;
  alertCount: number;
}) {
  return (
    <View style={tab.bar}>
      {TABS.map((t) => {
        const isActive = t.id === active;
        const showBadge = t.id === 'alerts' && alertCount > 0;

        return (
          <TouchableOpacity
            key={t.id}
            style={tab.item}
            onPress={() => onChange(t.id)}
            activeOpacity={0.7}
          >
            <View style={[tab.iconWrap, isActive && tab.iconWrapActive]}>
              <Text style={[tab.emoji, isActive && tab.emojiActive]}>{t.emoji}</Text>
              {showBadge && (
                <View style={tab.badge}>
                  <Text style={tab.badgeText}>{alertCount}</Text>
                </View>
              )}
            </View>
            <Text style={[tab.label, isActive && tab.labelActive]}>{t.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─── Main component ───────────────────────────────────────────
export default function LittleGurdApp() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [toastText, setToastText] = useState('');
  const [toastVisible, setToastVisible] = useState(false);

  const {
    bags, selectedBag, latest, history, deviceStatus,
    loading, bagsLoading, errorMessage, realtimeStatus,
    setSelectedBag, setErrorMessage,
    loadBags, createBag, refresh,
  } = useLittleGurd();

  // ── Copy to clipboard ──────────────────────────────────────
  const copyToClipboard = useCallback(async (id: string) => {
    try {
      if (Platform.OS === 'web') {
        await navigator.clipboard.writeText(id);
      } else {
        Clipboard.setString(id);
      }
      setToastText(id);
      setToastVisible(true);
      setTimeout(() => setToastVisible(false), 3000);
    } catch (e) {
      console.error('Copy failed:', e);
    }
  }, []);

  // ── Handle create bag ──────────────────────────────────────
  const handleCreateBag = useCallback(
    async (code: string, child: string, parent: string): Promise<Bag | null> => {
      const bag = await createBag(code, child, parent);
      if (bag) {
        setActiveTab('dashboard');
        setTimeout(() => copyToClipboard(bag.id), 400);
      }
      return bag;
    },
    [createBag, copyToClipboard]
  );

  // ── Alert count for badge ──────────────────────────────────
  const alertCount = latest?.alert_type ? 1 : 0;

  // ── Render active screen ───────────────────────────────────
  function renderScreen() {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardScreen
            bags={bags}
            selectedBag={selectedBag}
            latest={latest}
            history={history}
            deviceStatus={deviceStatus}
            loading={loading}
            bagsLoading={bagsLoading}
            realtimeStatus={realtimeStatus}
            errorMessage={errorMessage}
            onRefresh={refresh}
            onAddBag={() => setActiveTab('bags')}
            onSelectBag={setSelectedBag}
            onCopyId={copyToClipboard}
          />
        );

      case 'bags':
        return (
          <BagsScreen
            bags={bags}
            selectedBag={selectedBag}
            bagsLoading={bagsLoading}
            errorMessage={errorMessage}
            onSelectBag={(bag) => { setSelectedBag(bag); setActiveTab('dashboard'); }}
            onCopyId={copyToClipboard}
            onRefreshBags={loadBags}
            onCreateBag={handleCreateBag}
          />
        );

      case 'history':
        return (
          <HistoryScreen
            history={history}
            selectedBag={selectedBag}
            loading={loading}
            onRefresh={refresh}
          />
        );

      case 'alerts':
        return (
          <AlertsScreen
            history={history}
            selectedBag={selectedBag}
            latest={latest}
          />
        );
    }
  }

  return (
    <View style={styles.root}>
      {/* Screen content */}
      <View style={styles.screen}>{renderScreen()}</View>

      {/* Bottom tab bar */}
      <TabBar
        active={activeTab}
        onChange={setActiveTab}
        alertCount={alertCount}
      />

      {/* Toast */}
      <Toast message={toastText} visible={toastVisible} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Brand.pageBg,
  },
  screen: {
    flex: 1,
  },
});

const tab = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: Brand.border,
    paddingTop: 8,
    paddingBottom: Platform.select({ ios: 24, default: 12 }),
    paddingHorizontal: 8,
    ...Shadow.cardHeavy,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  iconWrap: {
    width: 40,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconWrapActive: {
    backgroundColor: Brand.primaryLight,
  },
  emoji: {
    fontSize: 20,
    opacity: 0.5,
  },
  emojiActive: {
    opacity: 1,
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
    color: Brand.grayLight,
  },
  labelActive: {
    color: Brand.primary,
    fontWeight: '700',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: Brand.red,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
  },
});
