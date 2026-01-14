import React, { useMemo } from 'react';
import { View, Text, StyleSheet, RefreshControl, Pressable } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RefreshCw } from 'lucide-react-native';
import { Signal, FilterMode } from '../types';
import { FeedItem } from './FeedItem';

interface LiveFeedProps {
  signals: Signal[];
  isLoading: boolean;
  filterMode: FilterMode;
  watchlistMatches: Map<string, string[]>;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export const LiveFeed: React.FC<LiveFeedProps> = ({
  signals,
  isLoading,
  filterMode,
  watchlistMatches,
  onRefresh,
  isRefreshing = false,
}) => {
  const insets = useSafeAreaInsets();

  const displayedSignals = useMemo(() => {
    if (filterMode === 'WATCHLIST') {
      return signals.filter((s) => watchlistMatches.has(s.id));
    }
    return signals;
  }, [signals, filterMode, watchlistMatches]);

  if (isLoading && signals.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>INITIALIZING STREAMS...</Text>
        <Text style={styles.loadingSubtext}>Establishing data handshake</Text>
      </View>
    );
  }

  if (displayedSignals.length === 0) {
    const isWatchlistEmpty = filterMode === 'WATCHLIST';
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>{isWatchlistEmpty ? 'NO WATCHLIST MATCHES' : 'NO SIGNALS'}</Text>
        <Text style={styles.emptySubtext}>
          {isWatchlistEmpty ? 'Add items to your watchlist or switch to ALL' : 'Awaiting data feed'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Manual Refresh Button */}
      {onRefresh && (
        <Pressable
          style={[styles.refreshButton, isRefreshing && styles.refreshButtonActive]}
          onPress={onRefresh}
          disabled={isRefreshing}
        >
          <RefreshCw
            size={14}
            color={isRefreshing ? '#32CD32' : '#696969'}
            style={isRefreshing ? styles.spinning : undefined}
          />
          <Text style={[styles.refreshText, isRefreshing && styles.refreshTextActive]}>
            {isRefreshing ? 'REFRESHING...' : 'TAP TO REFRESH'}
          </Text>
        </Pressable>
      )}
      <FlashList
        data={displayedSignals}
        renderItem={({ item }) => (
          <FeedItem
            signal={item}
            isWatchlisted={watchlistMatches.has(item.id)}
            matchedTerms={watchlistMatches.get(item.id)}
          />
        )}
        keyExtractor={(item) => item.id}
        estimatedItemSize={100}
        showsVerticalScrollIndicator={false}
        drawDistance={250}
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor="#32CD32"
              colors={['#32CD32']}
              progressBackgroundColor="#0a0a0a"
            />
          ) : undefined
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    backgroundColor: '#0a0a0a',
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  refreshButtonActive: {
    backgroundColor: '#0a1a0a',
  },
  refreshText: {
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: '700',
    color: '#696969',
    letterSpacing: 1,
  },
  refreshTextActive: {
    color: '#32CD32',
  },
  spinning: {
    // Note: React Native doesn't support CSS animations, but we keep this for potential future use
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
  },
  loadingText: {
    fontFamily: 'monospace',
    fontSize: 14,
    color: '#32CD32',
    fontWeight: '700',
  },
  loadingSubtext: {
    fontFamily: 'monospace',
    fontSize: 11,
    color: '#696969',
    marginTop: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
  },
  emptyText: {
    fontFamily: 'monospace',
    fontSize: 14,
    color: '#696969',
    fontWeight: '700',
  },
  emptySubtext: {
    fontFamily: 'monospace',
    fontSize: 11,
    color: '#696969',
    marginTop: 8,
  },
});
