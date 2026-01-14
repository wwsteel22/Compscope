import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Plus, Trash2, Building2, Hash, User } from 'lucide-react-native';
import { WatchlistItem, WatchlistItemType } from '../types';
import WatchlistService from '../services/WatchlistService';

interface WatchlistModalProps {
  visible: boolean;
  onClose: () => void;
  watchlist: WatchlistItem[];
  onWatchlistChange: () => void;
}

const COLORS = {
  background: '#000000',
  cardBg: '#0a0a0a',
  lime: '#32CD32',
  dimGray: '#696969',
  red: '#FF4444',
  cyan: '#00FFFF',
  magenta: '#FF00FF',
  border: '#1a1a1a',
};

const TYPE_ICONS: Record<WatchlistItemType, React.ReactNode> = {
  FIRM: <Building2 size={12} color={COLORS.cyan} />,
  KEYWORD: <Hash size={12} color={COLORS.magenta} />,
  PERSON: <User size={12} color={COLORS.lime} />,
};

const TYPE_COLORS: Record<WatchlistItemType, string> = {
  FIRM: COLORS.cyan,
  KEYWORD: COLORS.magenta,
  PERSON: COLORS.lime,
};

export const WatchlistModal: React.FC<WatchlistModalProps> = ({
  visible,
  onClose,
  watchlist,
  onWatchlistChange,
}) => {
  const insets = useSafeAreaInsets();
  const [selectedType, setSelectedType] = useState<WatchlistItemType>('FIRM');
  const [inputValue, setInputValue] = useState('');

  const suggestedFirms = WatchlistService.getSuggestedFirms();
  const watchlistValues = new Set(watchlist.map((item) => item.value.toLowerCase()));

  const handleAddItem = async () => {
    if (!inputValue.trim()) return;

    await WatchlistService.addItem(selectedType, inputValue.trim());
    setInputValue('');
    onWatchlistChange();
  };

  const handleAddSuggested = async (firm: string) => {
    await WatchlistService.addItem('FIRM', firm);
    onWatchlistChange();
  };

  const handleRemoveItem = async (id: string) => {
    await WatchlistService.removeItem(id);
    onWatchlistChange();
  };

  const availableSuggestions = suggestedFirms.filter(
    (firm) => !watchlistValues.has(firm.toLowerCase())
  );

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>WATCHLIST</Text>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <X size={20} color={COLORS.lime} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.content}
            contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
            showsVerticalScrollIndicator={false}
          >
            {/* Add Custom Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>+ ADD CUSTOM</Text>
              <View style={styles.typeSelector}>
                {(['FIRM', 'KEYWORD', 'PERSON'] as WatchlistItemType[]).map((type) => (
                  <Pressable
                    key={type}
                    style={[styles.typeButton, selectedType === type && styles.typeButtonActive]}
                    onPress={() => setSelectedType(type)}
                  >
                    {TYPE_ICONS[type]}
                    <Text
                      style={[
                        styles.typeButtonText,
                        selectedType === type && { color: TYPE_COLORS[type] },
                      ]}
                    >
                      {type}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.inputRow}>
                <TextInput
                  style={styles.input}
                  value={inputValue}
                  onChangeText={setInputValue}
                  placeholder={`Enter ${selectedType.toLowerCase()}...`}
                  placeholderTextColor={COLORS.dimGray}
                  onSubmitEditing={handleAddItem}
                  returnKeyType="done"
                />
                <Pressable
                  style={[styles.addButton, !inputValue.trim() && styles.addButtonDisabled]}
                  onPress={handleAddItem}
                  disabled={!inputValue.trim()}
                >
                  <Plus size={16} color={inputValue.trim() ? COLORS.lime : COLORS.dimGray} />
                </Pressable>
              </View>
            </View>

            {/* Suggested Firms Section */}
            {availableSuggestions.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>SUGGESTED FIRMS</Text>
                <View style={styles.chipContainer}>
                  {availableSuggestions.slice(0, 8).map((firm) => (
                    <Pressable
                      key={firm}
                      style={styles.chip}
                      onPress={() => handleAddSuggested(firm)}
                    >
                      <Plus size={10} color={COLORS.cyan} />
                      <Text style={styles.chipText}>{firm}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}

            {/* Current Watchlist Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>YOUR WATCHLIST ({watchlist.length})</Text>
              {watchlist.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>No items in watchlist</Text>
                  <Text style={styles.emptySubtext}>Add firms, keywords, or people to track</Text>
                </View>
              ) : (
                <View style={styles.watchlistItems}>
                  {watchlist.map((item) => (
                    <View key={item.id} style={styles.watchlistItem}>
                      <View style={styles.itemInfo}>
                        {TYPE_ICONS[item.type]}
                        <Text style={[styles.itemType, { color: TYPE_COLORS[item.type] }]}>
                          {item.type}:
                        </Text>
                        <Text style={styles.itemValue}>{item.value}</Text>
                      </View>
                      <Pressable
                        style={styles.removeButton}
                        onPress={() => handleRemoveItem(item.id)}
                      >
                        <Trash2 size={14} color={COLORS.red} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: COLORS.lime,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontFamily: 'monospace',
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.lime,
    letterSpacing: 2,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.dimGray,
    marginBottom: 12,
    letterSpacing: 1,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  typeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.dimGray,
    backgroundColor: COLORS.cardBg,
  },
  typeButtonActive: {
    borderColor: COLORS.lime,
  },
  typeButtonText: {
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.dimGray,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    flex: 1,
    fontFamily: 'monospace',
    fontSize: 13,
    color: COLORS.lime,
    borderWidth: 1,
    borderColor: COLORS.dimGray,
    backgroundColor: COLORS.cardBg,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  addButton: {
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.lime,
    backgroundColor: COLORS.cardBg,
  },
  addButtonDisabled: {
    borderColor: COLORS.dimGray,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.cyan,
    backgroundColor: COLORS.cardBg,
  },
  chipText: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: COLORS.cyan,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 24,
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: COLORS.dimGray,
    fontWeight: '700',
  },
  emptySubtext: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: COLORS.dimGray,
    marginTop: 4,
  },
  watchlistItems: {
    gap: 8,
  },
  watchlistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itemInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  itemType: {
    fontFamily: 'monospace',
    fontSize: 9,
    fontWeight: '700',
  },
  itemValue: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: COLORS.lime,
    flex: 1,
  },
  removeButton: {
    padding: 6,
  },
});
