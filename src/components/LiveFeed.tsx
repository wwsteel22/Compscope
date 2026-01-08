import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Signal } from '../types';
import { FeedItem } from './FeedItem';

interface LiveFeedProps {
  signals: Signal[];
  isLoading: boolean;
}

export const LiveFeed: React.FC<LiveFeedProps> = ({ signals, isLoading }) => {
  if (isLoading && signals.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>INITIALIZING STREAMS...</Text>
        <Text style={styles.loadingSubtext}>Establishing data handshake</Text>
      </View>
    );
  }

  if (signals.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>NO SIGNALS</Text>
        <Text style={styles.emptySubtext}>Awaiting data feed</Text>
      </View>
    );
  }

  return (
    <FlashList
      data={signals}
      renderItem={({ item }) => <FeedItem signal={item} />}
      keyExtractor={(item) => item.id}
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
