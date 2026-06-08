// LittleGurd Mobile — Bags Screen (tab: Bags)
// Shows all registered bags, select, copy ID, add new bag
import React, { useState } from 'react';
import {
  Alert,
  Clipboard,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand, Radius, Shadow } from '@/lib/brand';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type { Bag } from '@/lib/types';

interface BagsScreenProps {
  bags: Bag[];
  selectedBag: Bag | null;
  bagsLoading: boolean;
  errorMessage: string;
  onSelectBag: (bag: Bag) => void;
  onCopyId: (id: string) => void;
  onRefreshBags: () => void;
  onCreateBag: (code: string, child: string, parent: string) => Promise<Bag | null>;
}

function AddBagModal({
  visible,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (code: string, child: string, parent: string) => void;
}) {
  const [code, setCode]   = useState('');
  const [child, setChild] = useState('');
  const [parent, setParent] = useState('');
  const [error, setError]   = useState('');
  const [submitting, setSubmitting] = useState(false);

  function reset() {
    setCode(''); setChild(''); setParent(''); setError('');
  }

  async function handleSubmit() {
    if (!code.trim() || !child.trim()) {
      setError('Bag Code and Child Name are required.');
      return;
    }
    setSubmitting(true);
    setError('');
    await onSubmit(code.trim(), child.trim(), parent.trim());
    setSubmitting(false);
    reset();
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={modal.overlay}>
        <View style={modal.sheet}>
          {/* Handle */}
          <View style={modal.handle} />

          <View style={modal.iconWrap}>
            <Text style={modal.iconEmoji}>🎒</Text>
          </View>
          <Text style={modal.title}>Add New Smart Bag</Text>
          <Text style={modal.subtitle}>Register a bag and copy its ID for the simulator</Text>

          <View style={modal.field}>
            <Text style={modal.label}>Bag Code <Text style={{ color: Brand.red }}>*</Text></Text>
            <TextInput
              style={modal.input}
              value={code}
              onChangeText={setCode}
              placeholder="e.g. LG-1003"
              placeholderTextColor={Brand.grayLight}
              autoCapitalize="characters"
            />
          </View>

          <View style={modal.field}>
            <Text style={modal.label}>Child Name <Text style={{ color: Brand.red }}>*</Text></Text>
            <TextInput
              style={modal.input}
              value={child}
              onChangeText={setChild}
              placeholder="e.g. Ravi Kumar"
              placeholderTextColor={Brand.grayLight}
            />
          </View>

          <View style={modal.field}>
            <Text style={modal.label}>Parent / Guardian Name</Text>
            <TextInput
              style={modal.input}
              value={parent}
              onChangeText={setParent}
              placeholder="e.g. Kumari Perera"
              placeholderTextColor={Brand.grayLight}
            />
          </View>

          {!!error && (
            <Text style={modal.error}>⚠️ {error}</Text>
          )}

          <View style={modal.actions}>
            <TouchableOpacity style={modal.cancelBtn} onPress={() => { reset(); onClose(); }}>
              <Text style={modal.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[modal.createBtn, submitting && { opacity: 0.7 }]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.85}
            >
              <Text style={modal.createText}>
                {submitting ? 'Creating…' : '🎒 Create & Copy ID'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function BagCard({
  bag,
  isSelected,
  onSelect,
  onCopy,
}: {
  bag: Bag;
  isSelected: boolean;
  onSelect: () => void;
  onCopy: () => void;
}) {
  return (
    <Card variant={isSelected ? 'orange' : 'default'} style={styles.bagCard}>
      <View style={styles.bagCardTop}>
        <View style={styles.bagIconWrap}>
          <Text style={styles.bagEmoji}>🎒</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.bagCode}>{bag.bag_code}</Text>
          <Text style={styles.bagChild}>👦 {bag.child_name}</Text>
          {bag.parent_name ? (
            <Text style={styles.bagParent}>👨 {bag.parent_name}</Text>
          ) : null}
        </View>
        {isSelected && (
          <Badge label="Selected" variant="orange" small />
        )}
      </View>

      <View style={styles.bagIdRow}>
        <Text style={styles.bagIdLabel}>Bag ID:</Text>
        <Text style={styles.bagId} numberOfLines={1} ellipsizeMode="middle">
          {bag.id}
        </Text>
      </View>

      <View style={styles.bagActions}>
        <TouchableOpacity
          style={[styles.viewBtn, isSelected && styles.viewBtnActive]}
          onPress={onSelect}
          activeOpacity={0.8}
        >
          <Text style={[styles.viewBtnText, isSelected && { color: '#fff' }]}>
            {isSelected ? '✓ Viewing' : 'View Bag'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.copyBtn} onPress={onCopy} activeOpacity={0.8}>
          <Text style={styles.copyBtnText}>📋 Copy ID</Text>
        </TouchableOpacity>
      </View>
    </Card>
  );
}

export default function BagsScreen({
  bags,
  selectedBag,
  bagsLoading,
  errorMessage,
  onSelectBag,
  onCopyId,
  onRefreshBags,
  onCreateBag,
}: BagsScreenProps) {
  const insets = useSafeAreaInsets();
  const [showModal, setShowModal] = useState(false);

  async function handleCreate(code: string, child: string, parent: string) {
    const bag = await onCreateBag(code, child, parent);
    if (bag) {
      setShowModal(false);
      onCopyId(bag.id);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: Brand.pageBg }}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 100 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={bagsLoading}
            onRefresh={onRefreshBags}
            tintColor={Brand.primary}
            colors={[Brand.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.heading}>Smart Bags</Text>
            <Text style={styles.subheading}>{bags.length} bag{bags.length !== 1 ? 's' : ''} registered</Text>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)} activeOpacity={0.85}>
            <Text style={styles.addBtnText}>+ Add Bag</Text>
          </TouchableOpacity>
        </View>

        {!!errorMessage && (
          <Card variant="red" style={{ marginBottom: 8 }}>
            <Text style={{ color: '#b91c1c', fontSize: 13 }}>⚠️ {errorMessage}</Text>
          </Card>
        )}

        {bags.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>🎒</Text>
            <Text style={styles.emptyTitle}>No Bags Found</Text>
            <Text style={styles.emptyText}>
              Add your first smart bag to start monitoring your child's journey.
            </Text>
            <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
              <Text style={styles.addBtnText}>+ Add First Bag</Text>
            </TouchableOpacity>
          </Card>
        ) : (
          <View style={styles.bagList}>
            {bags.map((bag) => (
              <BagCard
                key={bag.id}
                bag={bag}
                isSelected={selectedBag?.id === bag.id}
                onSelect={() => onSelectBag(bag)}
                onCopy={() => onCopyId(bag.id)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <AddBagModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={handleCreate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 10 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  heading: { fontSize: 22, fontWeight: '800', color: Brand.navy },
  subheading: { fontSize: 13, color: Brand.grayLight, marginTop: 2 },

  addBtn: {
    backgroundColor: Brand.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.sm,
    ...Shadow.card,
  },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },

  emptyCard: { alignItems: 'center', paddingVertical: 40, gap: 10, marginTop: 20 },
  emptyEmoji: { fontSize: 52 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Brand.navy },
  emptyText: { fontSize: 13, color: Brand.gray, textAlign: 'center', lineHeight: 20 },

  bagList: { gap: 12 },

  bagCard: { gap: 10 },
  bagCardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  bagIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Brand.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#fed7aa',
  },
  bagEmoji: { fontSize: 22 },
  bagCode: { fontSize: 18, fontWeight: '800', color: Brand.navy },
  bagChild: { fontSize: 13, color: Brand.gray, marginTop: 2 },
  bagParent: { fontSize: 12, color: Brand.grayLight, marginTop: 1 },

  bagIdRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  bagIdLabel: { fontSize: 11, fontWeight: '700', color: Brand.grayLight },
  bagId: {
    flex: 1,
    fontSize: 11,
    color: Brand.gray,
    fontFamily: 'monospace' as any,
    backgroundColor: Brand.pageBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },

  bagActions: { flexDirection: 'row', gap: 8 },
  viewBtn: {
    flex: 1,
    backgroundColor: Brand.pageBg,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: Radius.sm,
    paddingVertical: 9,
    alignItems: 'center',
  },
  viewBtnActive: {
    backgroundColor: Brand.primary,
    borderColor: Brand.primary,
  },
  viewBtnText: { fontSize: 13, fontWeight: '600', color: Brand.navy },
  copyBtn: {
    flex: 1,
    backgroundColor: Brand.primaryLight,
    borderWidth: 1,
    borderColor: '#fed7aa',
    borderRadius: Radius.sm,
    paddingVertical: 9,
    alignItems: 'center',
  },
  copyBtnText: { fontSize: 13, fontWeight: '600', color: Brand.primary },
});

const modal = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    gap: 12,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: Brand.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 8,
  },
  iconWrap: {
    width: 52,
    height: 52,
    backgroundColor: Brand.primaryLight,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  iconEmoji: { fontSize: 26 },
  title: { fontSize: 20, fontWeight: '800', color: Brand.navy, textAlign: 'center' },
  subtitle: { fontSize: 13, color: Brand.grayLight, textAlign: 'center', marginBottom: 4 },
  field: { gap: 4 },
  label: { fontSize: 13, fontWeight: '600', color: Brand.navy },
  input: {
    backgroundColor: Brand.pageBg,
    borderWidth: 1.5,
    borderColor: Brand.border,
    borderRadius: Radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: Brand.navy,
  },
  error: { fontSize: 13, color: Brand.red, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: {
    flex: 1,
    backgroundColor: Brand.pageBg,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: Radius.sm,
    paddingVertical: 13,
    alignItems: 'center',
  },
  cancelText: { fontSize: 14, fontWeight: '600', color: Brand.gray },
  createBtn: {
    flex: 2,
    backgroundColor: Brand.primary,
    borderRadius: Radius.sm,
    paddingVertical: 13,
    alignItems: 'center',
    ...Shadow.card,
  },
  createText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
