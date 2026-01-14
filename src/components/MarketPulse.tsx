import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TrendingUp, Users, BarChart3, Zap, X } from 'lucide-react-native';
import { Signal } from '../types';
import { TRACKED_FIRMS } from '../api';

interface MarketPulseProps {
  signals: Signal[];
  onClose: () => void;
}

const COLORS = {
  background: '#000000',
  cardBg: '#0a0a0a',
  lime: '#32CD32',
  amber: '#FFBF00',
  dimGray: '#696969',
  cyan: '#00FFFF',
  magenta: '#FF00FF',
  orange: '#FF8C00',
  yellow: '#FFD700',
  red: '#FF4444',
};

export const MarketPulse: React.FC<MarketPulseProps> = ({ signals, onClose }) => {
  const insets = useSafeAreaInsets();

  const analysis = useMemo(() => {
    // Count firm mentions
    const firmCounts: Record<string, number> = {};
    TRACKED_FIRMS.forEach(firm => { firmCounts[firm] = 0; });

    signals.forEach(signal => {
      const text = signal.headline.toUpperCase();
      TRACKED_FIRMS.forEach(firm => {
        if (text.includes(firm.toUpperCase())) {
          firmCounts[firm]++;
        }
      });
    });

    // Top 5 firms
    const topFirms = Object.entries(firmCounts)
      .filter(([_, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    // Category breakdown
    const intel = signals.filter(s => s.sourceTag === 'INTEL').length;
    const moves = signals.filter(s => s.sourceTag === 'MOVE').length;
    const hedgeFund = signals.filter(s => s.sourceTag === 'HEDGE FUND').length;
    const general = signals.filter(s => s.sourceTag === 'GENERAL').length;
    const total = signals.length || 1;

    // Signal velocity (signals per hour based on timestamps)
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 3600000);
    const recentSignals = signals.filter(s => s.timestamp > oneHourAgo).length;

    let velocity: 'QUIET' | 'NORMAL' | 'BUSY' | 'HOT' = 'QUIET';
    if (recentSignals > 20) velocity = 'HOT';
    else if (recentSignals > 10) velocity = 'BUSY';
    else if (recentSignals > 3) velocity = 'NORMAL';

    // Recent moves
    const recentMoves = signals
      .filter(s => s.sourceTag === 'MOVE')
      .slice(0, 3);

    return {
      topFirms,
      categories: { intel, moves, hedgeFund, general, total },
      velocity,
      recentSignals,
      recentMoves,
      totalSignals: signals.length,
    };
  }, [signals]);

  const velocityColor = {
    'QUIET': COLORS.dimGray,
    'NORMAL': COLORS.lime,
    'BUSY': COLORS.amber,
    'HOT': COLORS.red,
  }[analysis.velocity];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <BarChart3 size={18} color={COLORS.lime} />
          <Text style={styles.title}>MARKET PULSE</Text>
        </View>
        <Pressable onPress={onClose} style={styles.closeButton}>
          <X size={20} color={COLORS.dimGray} />
        </Pressable>
      </View>

      {/* Velocity Indicator */}
      <View style={styles.velocityCard}>
        <View style={styles.velocityHeader}>
          <Zap size={14} color={velocityColor} />
          <Text style={[styles.velocityLabel, { color: velocityColor }]}>
            {analysis.velocity}
          </Text>
        </View>
        <Text style={styles.velocityDetail}>
          {analysis.recentSignals} signals in last hour
        </Text>
      </View>

      {/* Most Mentioned Firms */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <TrendingUp size={12} color={COLORS.magenta} />
          <Text style={styles.sectionTitle}>MOST MENTIONED</Text>
        </View>
        {analysis.topFirms.length > 0 ? (
          analysis.topFirms.map(([firm, count], index) => (
            <View key={firm} style={styles.firmRow}>
              <Text style={styles.firmRank}>#{index + 1}</Text>
              <Text style={styles.firmName}>{firm}</Text>
              <View style={styles.firmCountBadge}>
                <Text style={styles.firmCount}>{count}</Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>No firm mentions detected</Text>
        )}
      </View>

      {/* Category Breakdown */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <BarChart3 size={12} color={COLORS.cyan} />
          <Text style={styles.sectionTitle}>SIGNAL BREAKDOWN</Text>
        </View>
        <View style={styles.categoriesGrid}>
          <View style={styles.categoryItem}>
            <Text style={[styles.categoryCount, { color: COLORS.orange }]}>
              {analysis.categories.intel}
            </Text>
            <Text style={styles.categoryLabel}>INTEL</Text>
          </View>
          <View style={styles.categoryItem}>
            <Text style={[styles.categoryCount, { color: COLORS.yellow }]}>
              {analysis.categories.moves}
            </Text>
            <Text style={styles.categoryLabel}>MOVES</Text>
          </View>
          <View style={styles.categoryItem}>
            <Text style={[styles.categoryCount, { color: COLORS.magenta }]}>
              {analysis.categories.hedgeFund}
            </Text>
            <Text style={styles.categoryLabel}>HF</Text>
          </View>
          <View style={styles.categoryItem}>
            <Text style={[styles.categoryCount, { color: COLORS.cyan }]}>
              {analysis.categories.general}
            </Text>
            <Text style={styles.categoryLabel}>GEN</Text>
          </View>
        </View>
        {/* Visual bar */}
        <View style={styles.breakdownBar}>
          <View style={[styles.barSegment, {
            flex: analysis.categories.intel,
            backgroundColor: COLORS.orange
          }]} />
          <View style={[styles.barSegment, {
            flex: analysis.categories.moves,
            backgroundColor: COLORS.yellow
          }]} />
          <View style={[styles.barSegment, {
            flex: analysis.categories.hedgeFund,
            backgroundColor: COLORS.magenta
          }]} />
          <View style={[styles.barSegment, {
            flex: analysis.categories.general,
            backgroundColor: COLORS.cyan
          }]} />
        </View>
      </View>

      {/* Recent Moves Ticker */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Users size={12} color={COLORS.yellow} />
          <Text style={styles.sectionTitle}>RECENT MOVES</Text>
        </View>
        {analysis.recentMoves.length > 0 ? (
          analysis.recentMoves.map((move) => (
            <Text key={move.id} style={styles.moveItem} numberOfLines={2}>
              {move.headline}
            </Text>
          ))
        ) : (
          <Text style={styles.emptyText}>No recent moves</Text>
        )}
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {analysis.totalSignals} TOTAL SIGNALS
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontFamily: 'monospace',
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.lime,
    letterSpacing: 2,
  },
  closeButton: {
    padding: 4,
  },
  velocityCard: {
    backgroundColor: COLORS.cardBg,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1a1a1a',
  },
  velocityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  velocityLabel: {
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1,
  },
  velocityDetail: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: COLORS.dimGray,
    marginTop: 4,
  },
  section: {
    backgroundColor: COLORS.cardBg,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#1a1a1a',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.dimGray,
    letterSpacing: 1,
  },
  firmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  firmRank: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: COLORS.dimGray,
    width: 24,
  },
  firmName: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: COLORS.lime,
    flex: 1,
  },
  firmCountBadge: {
    backgroundColor: COLORS.magenta,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  firmCount: {
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: '700',
    color: '#000',
  },
  emptyText: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: COLORS.dimGray,
    fontStyle: 'italic',
  },
  categoriesGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 10,
  },
  categoryItem: {
    alignItems: 'center',
  },
  categoryCount: {
    fontFamily: 'monospace',
    fontSize: 18,
    fontWeight: '700',
  },
  categoryLabel: {
    fontFamily: 'monospace',
    fontSize: 8,
    color: COLORS.dimGray,
    marginTop: 2,
  },
  breakdownBar: {
    flexDirection: 'row',
    height: 6,
    backgroundColor: '#1a1a1a',
    overflow: 'hidden',
  },
  barSegment: {
    height: '100%',
  },
  moveItem: {
    fontFamily: 'monospace',
    fontSize: 11,
    color: COLORS.yellow,
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  footer: {
    alignItems: 'center',
    paddingTop: 8,
  },
  footerText: {
    fontFamily: 'monospace',
    fontSize: 9,
    color: COLORS.dimGray,
  },
});
