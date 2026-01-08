import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, SafeAreaView, Platform, StatusBar as RNStatusBar } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { StatusBar as TerminalStatusBar, LiveFeed } from './src/components';
import DataOrchestrator from './src/services/DataOrchestrator';
import { getCachedSignals, setCachedSignals } from './src/utils/cache';
import { Signal, StreamStatus } from './src/types';

const REFRESH_INTERVAL = 60000; // 1 minute

export default function App() {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [status, setStatus] = useState<StreamStatus>({
    twitter: 'OFFLINE',
    news: 'OFFLINE',
  });
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const result = await DataOrchestrator.fetchAllStreams();

      // Handle graceful degradation
      const displaySignals: Signal[] = [...result.signals];

      if (result.status.twitter === 'OFFLINE') {
        displaySignals.unshift(DataOrchestrator.generateOfflineSignal('TWITTER'));
      }

      if (result.status.news === 'OFFLINE') {
        displaySignals.unshift(DataOrchestrator.generateOfflineSignal('NEWS'));
      }

      setSignals(displaySignals);
      setStatus(result.status);

      // Cache successful results (exclude offline indicators)
      if (result.signals.length > 0) {
        await setCachedSignals(result.signals);
      }
    } catch (error) {
      console.error('[APP] Fetch failed:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadCachedData = useCallback(async () => {
    const cached = await getCachedSignals();
    if (cached.length > 0) {
      setSignals(cached);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Instant-on: Load cached data first
    loadCachedData();

    // Then fetch fresh data
    fetchData();

    // Set up polling interval
    const interval = setInterval(fetchData, REFRESH_INTERVAL);

    return () => clearInterval(interval);
  }, [fetchData, loadCachedData]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.content}>
        <TerminalStatusBar signalCount={signals.length} status={status} isAuthenticated={DataOrchestrator.isAuthenticated()} />
        <LiveFeed signals={signals} isLoading={isLoading} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight : 0,
  },
  content: {
    flex: 1,
    backgroundColor: '#000000',
  },
});
