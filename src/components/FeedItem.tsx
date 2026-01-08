import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import * as Linking from 'expo-linking';
import { ExternalLink } from 'lucide-react-native';
import { Signal, SourceTag } from '../types';
import { WatchlistBadge } from './WatchlistBadge';

interface FeedItemProps {
  signal: Signal;
  isWatchlisted?: boolean;
  matchedTerms?: string[];
}

const COLORS = {
  background: '#000000',
  lime: '#32CD32',
  amber: '#FFBF00',
  dimGray: '#696969',
  red: '#FF4444',
  cardBg: '#0a0a0a',
  cyan: '#00FFFF',
  magenta: '#FF00FF',
  orange: '#FF8C00',
  yellow: '#FFD700',
};

const TAG_COLORS: Record<SourceTag, string> = {
  'HEDGE FUND': COLORS.magenta,
  'INVESTMENT BANK': COLORS.cyan,
  'INTEL': COLORS.orange,
  'MOVE': COLORS.yellow,
};

const formatTimestamp = (date: Date): string => {
  if (!date || isNaN(date.getTime())) return '—';

  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'NOW';
  if (minutes < 60) return `${minutes}m`;
  if (hours < 24) return `${hours}h`;
  return `${days}d`;
};

export const FeedItem: React.FC<FeedItemProps> = ({ signal, isWatchlisted, matchedTerms }) => {
  const handleGoPress = async () => {
    if (signal.url) {
      await Linking.openURL(signal.url);
    }
  };

  const isBreaking = signal.priority === 'BREAKING';
  const isOffline = signal.headline.includes('[SOURCE OFFLINE]');
  const tagColor = TAG_COLORS[signal.sourceTag];

  return (
    <View style={[
      styles.container,
      isBreaking && styles.breakingContainer,
      isOffline && styles.offlineContainer,
      isWatchlisted && styles.watchlistedContainer
    ]}>
      <View style={styles.header}>
        <View style={styles.sourceInfo}>
          <Text style={[styles.sourceTag, { backgroundColor: tagColor }]}>{signal.sourceTag}</Text>
          {signal.author && <Text style={styles.authorText}>@{signal.author}</Text>}
          {isWatchlisted && <WatchlistBadge matchedTerms={matchedTerms} />}
        </View>
        <View style={styles.metaInfo}>
          {isBreaking && <Text style={styles.breakingBadge}>BREAKING</Text>}
          <Text style={styles.timestamp}>{formatTimestamp(signal.timestamp)}</Text>
        </View>
      </View>

      <Text
        style={[styles.headline, isBreaking && styles.breakingHeadline, isOffline && styles.offlineHeadline]}
        numberOfLines={4}
      >
        {signal.headline}
      </Text>

      {signal.url && !isOffline && (
        <Pressable style={styles.goButton} onPress={handleGoPress}>
          <Text style={styles.goText}>GO</Text>
          <ExternalLink size={10} color={COLORS.lime} />
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.cardBg,
    borderLeftWidth: 2,
    borderLeftColor: COLORS.dimGray,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginHorizontal: 8,
    marginVertical: 4,
  },
  breakingContainer: {
    borderLeftColor: COLORS.amber,
    backgroundColor: '#1a1500',
  },
  offlineContainer: {
    borderLeftColor: COLORS.red,
    backgroundColor: '#1a0a0a',
  },
  watchlistedContainer: {
    borderLeftColor: COLORS.lime,
    backgroundColor: '#0a1a0a',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  sourceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sourceTag: {
    fontFamily: 'monospace',
    fontSize: 8,
    fontWeight: '700',
    color: '#000',
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  authorText: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: COLORS.lime,
  },
  metaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  breakingBadge: {
    fontFamily: 'monospace',
    fontSize: 9,
    fontWeight: '700',
    color: '#000',
    backgroundColor: COLORS.amber,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  timestamp: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: COLORS.dimGray,
  },
  headline: {
    fontFamily: 'monospace',
    fontSize: 13,
    color: COLORS.lime,
    lineHeight: 18,
  },
  breakingHeadline: {
    color: COLORS.amber,
  },
  offlineHeadline: {
    color: COLORS.red,
  },
  goButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 4,
    marginTop: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.lime,
  },
  goText: {
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.lime,
  },
});
