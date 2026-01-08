import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Signal, FilterMode } from '../types';
import { FeedItem } from './FeedItem';

interface LiveFeedProps {
  signals: Signal[];
  isLoading: boolean;
  filterMode: FilterMode;
  watchlistMatches: Map<string, string[]>;
}

export const LiveFeed: React.FC<LiveFeedProps> = ({ signals, isLoading, filterMode, watchlistMatches }) => {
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
    />
  );
};

const styles = StyleSheet.create({
  listContent: {
    paddingVertical: 8,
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
