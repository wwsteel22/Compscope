import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface WatchlistBadgeProps {
  matchedTerms?: string[];
}

const COLORS = {
  lime: '#32CD32',
};

export const WatchlistBadge: React.FC<WatchlistBadgeProps> = ({ matchedTerms }) => {
  if (!matchedTerms || matchedTerms.length === 0) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.star}>★</Text>
      <Text style={styles.label}>TRACKED</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  star: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: COLORS.lime,
  },
  label: {
    fontFamily: 'monospace',
    fontSize: 8,
    fontWeight: '700',
    color: COLORS.lime,
  },
});
