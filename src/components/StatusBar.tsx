import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Activity, ShieldCheck, ShieldOff, Zap } from 'lucide-react-native';
import { StreamStatus } from '../types';

interface StatusBarProps {
  signalCount: number;
  status: StreamStatus;
  isAuthenticated: boolean;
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

export const StatusBar: React.FC<StatusBarProps> = ({ signalCount, status, isAuthenticated }) => {
  const [blink, setBlink] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => setBlink((prev) => !prev), 500);
    return () => clearInterval(interval);
  }, []);

  const isLive = status.twitter === 'ONLINE' || status.news === 'ONLINE';
  const isHandshake = status.twitter === 'ONLINE' && status.news === 'ONLINE';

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
          <Text style={styles.title}>BONDSCOPE v2.0</Text>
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
});
