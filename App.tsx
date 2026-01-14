import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { StatusBar as TerminalStatusBar, LiveFeed, WatchlistModal, MarketPulse, CompNexus, RatesTicker } from './src/components';
import DataOrchestrator from './src/services/DataOrchestrator';
import WatchlistService from './src/services/WatchlistService';
import { getCachedSignals, setCachedSignals } from './src/utils/cache';
import { Signal, StreamStatus, WatchlistItem, FilterMode } from './src/types';

const REFRESH_INTERVAL = 60000; // 1 minute

export default function App() {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [status, setStatus] = useState<StreamStatus>({
    twitter: 'OFFLINE',
    news: 'OFFLINE',
  });
  const [isLoading, setIsLoading] = useState(true);

  // Watchlist state
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [filterMode, setFilterMode] = useState<FilterMode>('ALL');
  const [watchlistModalVisible, setWatchlistModalVisible] = useState(false);
  const [watchlistMatches, setWatchlistMatches] = useState<Map<string, string[]>>(new Map());

  // Market Pulse state
  const [showPulse, setShowPulse] = useState(false);

  // Comp Nexus state
  const [showComp, setShowComp] = useState(false);

  // Pull-to-refresh state
  const [isRefreshing, setIsRefreshing] = useState(false);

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

  const loadWatchlist = useCallback(async () => {
    const items = await WatchlistService.getWatchlist();
    setWatchlist(items);
  }, []);

  const handleWatchlistChange = useCallback(async () => {
    await loadWatchlist();
  }, [loadWatchlist]);

  const handleFilterToggle = useCallback(() => {
    setFilterMode((prev) => (prev === 'ALL' ? 'WATCHLIST' : 'ALL'));
  }, []);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await fetchData();
    setIsRefreshing(false);
  }, [fetchData]);

  // Recompute matches when signals or watchlist change
  useEffect(() => {
    const matches = WatchlistService.computeAllMatches(signals, watchlist);
    setWatchlistMatches(matches);
  }, [signals, watchlist]);

  useEffect(() => {
    // Instant-on: Load cached data and watchlist first
    loadCachedData();
    loadWatchlist();

    // Then fetch fresh data
    fetchData();

    // Set up polling interval
    const interval = setInterval(fetchData, REFRESH_INTERVAL);

    return () => clearInterval(interval);
  }, [fetchData, loadCachedData, loadWatchlist]);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <StatusBar style="light" />
        <View style={styles.content}>
          <TerminalStatusBar
            signalCount={signals.length}
            status={status}
            isAuthenticated={DataOrchestrator.isAuthenticated()}
            filterMode={filterMode}
            watchlistMatchCount={watchlistMatches.size}
            onFilterToggle={handleFilterToggle}
            onWatchlistOpen={() => setWatchlistModalVisible(true)}
            onPulseToggle={() => { setShowPulse(!showPulse); setShowComp(false); }}
            showPulse={showPulse}
            onCompToggle={() => { setShowComp(!showComp); setShowPulse(false); }}
            showComp={showComp}
            onHomePress={() => { setShowPulse(false); setShowComp(false); }}
          />
          <RatesTicker />
          {showComp ? (
            <CompNexus onClose={() => setShowComp(false)} />
          ) : showPulse ? (
            <MarketPulse signals={signals} onClose={() => setShowPulse(false)} />
          ) : (
            <LiveFeed
              signals={signals}
              isLoading={isLoading}
              filterMode={filterMode}
              watchlistMatches={watchlistMatches}
              onRefresh={handleRefresh}
              isRefreshing={isRefreshing}
            />
          )}
        </View>
        <WatchlistModal
          visible={watchlistModalVisible}
          onClose={() => setWatchlistModalVisible(false)}
          watchlist={watchlist}
          onWatchlistChange={handleWatchlistChange}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  content: {
    flex: 1,
    backgroundColor: '#000000',
  },
});
