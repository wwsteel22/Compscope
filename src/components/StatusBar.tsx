import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, useWindowDimensions } from 'react-native';
import { Activity, ShieldCheck, ShieldOff, Zap, Star, List, BarChart3, DollarSign, Home } from 'lucide-react-native';
import { StreamStatus, FilterMode } from '../types';

interface StatusBarProps {
  signalCount: number;
  status: StreamStatus;
  isAuthenticated: boolean;
  filterMode: FilterMode;
  watchlistMatchCount: number;
  onFilterToggle: () => void;
  onWatchlistOpen: () => void;
  onPulseToggle: () => void;
  showPulse: boolean;
  onCompToggle: () => void;
  showComp: boolean;
  onHomePress: () => void;
}

const COLORS = {
  background: '#000000',
  lime: '#32CD32',
  amber: '#FFBF00',
  dimGray: '#696969',
  red: '#FF4444',
  cyan: '#00FFFF',
  magenta: '#FF00FF',
};

export const StatusBar: React.FC<StatusBarProps> = ({
  signalCount,
  status,
  isAuthenticated,
  filterMode,
  watchlistMatchCount,
  onFilterToggle,
  onWatchlistOpen,
  onPulseToggle,
  showPulse,
  onCompToggle,
  showComp,
  onHomePress,
}) => {
  const [blink, setBlink] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => setBlink((prev) => !prev), 500);
    return () => clearInterval(interval);
  }, []);

  const isLive = status.twitter === 'ONLINE' || status.news === 'ONLINE';
  const isHandshake = status.twitter === 'ONLINE' && status.news === 'ONLINE';
  const isWatchlistMode = filterMode === 'WATCHLIST';

  return (
    <View style={styles.container}>
      {/* LIVE HANDSHAKE BANNER */}
      {isHandshake && (
        <View style={styles.handshakeBanner}>
          <Zap size={12} color={blink ? COLORS.magenta : COLORS.cyan} />
          <Text style={[styles.handshakeText, { color: blink ? COLORS.magenta : COLORS.cyan }]}>
            LIVE HANDSHAKE
          </Text>
          <Zap size={12} color={blink ? COLORS.magenta : COLORS.cyan} />
        </View>
      )}

      <View style={styles.mainBar}>
        <View style={styles.leftSection}>
          <View style={styles.liveIndicator}>
            <Activity
              size={14}
              color={isLive ? (blink ? COLORS.lime : COLORS.dimGray) : COLORS.red}
            />
            <Text style={[styles.liveText, { color: isLive ? COLORS.lime : COLORS.red }]}>
              {isLive ? 'LIVE' : 'OFFLINE'}
            </Text>
          </View>
          <Text style={styles.signalCount}>{signalCount} SIGNALS</Text>
        </View>

        <View style={styles.centerSection}>
          <Text style={styles.title}>COMPSCOPE v2.1</Text>
          <View style={styles.streamStatus}>
            <Text style={styles.streamLabel}>TW:</Text>
            <View style={[styles.statusDot, { backgroundColor: status.twitter === 'ONLINE' ? COLORS.lime : COLORS.red }]} />
            <Text style={styles.streamLabel}>NW:</Text>
            <View style={[styles.statusDot, { backgroundColor: status.news === 'ONLINE' ? COLORS.lime : COLORS.red }]} />
          </View>
        </View>

        <View style={styles.rightSection}>
          <View style={styles.syncIndicator}>
            {isAuthenticated ? (
              <ShieldCheck size={12} color={COLORS.cyan} />
            ) : (
              <ShieldOff size={12} color={COLORS.red} />
            )}
            <Text style={[styles.syncText, { color: isAuthenticated ? COLORS.cyan : COLORS.red }]}>
              {isAuthenticated ? 'AUTH' : 'OFFLINE'}
            </Text>
          </View>
          <Text style={styles.syncLabel}>SYNC</Text>
        </View>
      </View>

      {/* WATCHLIST CONTROLS */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.watchlistBar}
        style={styles.watchlistBarScroll}
      >
        <Pressable
          style={[styles.homeButton, !showPulse && !showComp && styles.homeButtonActive]}
          onPress={onHomePress}
        >
          <Home size={12} color={!showPulse && !showComp ? COLORS.cyan : COLORS.dimGray} />
          <Text style={[styles.homeButtonText, !showPulse && !showComp && styles.homeButtonTextActive]}>HOME</Text>
        </Pressable>

        <Pressable style={[styles.pulseButton, showPulse && styles.pulseButtonActive]} onPress={onPulseToggle}>
          <BarChart3 size={12} color={showPulse ? COLORS.magenta : COLORS.dimGray} />
          <Text style={[styles.pulseButtonText, showPulse && styles.pulseButtonTextActive]}>PULSE</Text>
        </Pressable>

        <Pressable style={[styles.compButton, showComp && styles.compButtonActive]} onPress={onCompToggle}>
          <DollarSign size={12} color={showComp ? COLORS.lime : COLORS.dimGray} />
          <Text style={[styles.compButtonText, showComp && styles.compButtonTextActive]}>COMP</Text>
        </Pressable>

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0a0a0a',
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  handshakeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 6,
    backgroundColor: '#0f0f1a',
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a2a',
  },
  handshakeText: {
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
  },
  mainBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  leftSection: {
    flex: 1,
    alignItems: 'flex-start',
  },
  centerSection: {
    flex: 1.5,
    alignItems: 'center',
  },
  rightSection: {
    flex: 1,
    alignItems: 'flex-end',
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  liveText: {
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontFamily: 'monospace',
    fontSize: 13,
    fontWeight: '700',
    color: '#32CD32',
    letterSpacing: 1,
  },
  signalCount: {
    fontFamily: 'monospace',
    fontSize: 9,
    color: '#696969',
    marginTop: 2,
  },
  streamStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  streamLabel: {
    fontFamily: 'monospace',
    fontSize: 9,
    color: '#696969',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  syncIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  syncText: {
    fontFamily: 'monospace',
    fontSize: 8,
    fontWeight: '700',
  },
  syncLabel: {
    fontFamily: 'monospace',
    fontSize: 9,
    color: '#696969',
    marginTop: 1,
  },
  watchlistBarScroll: {
    borderTopWidth: 1,
    borderTopColor: '#1a1a1a',
    backgroundColor: '#050505',
  },
  watchlistBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    minWidth: '100%',
  },
  filterToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#333',
  },
  filterText: {
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: '700',
    color: '#696969',
  },
  filterTextActive: {
    color: '#32CD32',
  },
  matchBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#0a1a0a',
    borderWidth: 1,
    borderColor: '#32CD32',
  },
  matchCount: {
    fontFamily: 'monospace',
    fontSize: 9,
    fontWeight: '700',
    color: '#32CD32',
  },
  watchlistButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#32CD32',
  },
  watchlistButtonText: {
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: '700',
    color: '#32CD32',
  },
  pulseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#333',
  },
  pulseButtonActive: {
    borderColor: '#FF00FF',
    backgroundColor: '#1a0a1a',
  },
  pulseButtonText: {
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: '700',
    color: '#696969',
  },
  pulseButtonTextActive: {
    color: '#FF00FF',
  },
  compButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#333',
  },
  compButtonActive: {
    borderColor: '#32CD32',
    backgroundColor: '#0a1a0a',
  },
  compButtonText: {
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: '700',
    color: '#696969',
  },
  compButtonTextActive: {
    color: '#32CD32',
  },
  homeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#333',
  },
  homeButtonActive: {
    borderColor: '#00FFFF',
    backgroundColor: '#0a1a1a',
  },
  homeButtonText: {
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: '700',
    color: '#696969',
  },
  homeButtonTextActive: {
    color: '#00FFFF',
  },
});
