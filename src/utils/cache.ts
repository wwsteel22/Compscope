import AsyncStorage from '@react-native-async-storage/async-storage';
import { Signal } from '../types';

const CACHE_KEY = 'COMPSCOPE_SIGNALS_CACHE';
const MAX_CACHED_ITEMS = 50;

interface CachedData {
  signals: Signal[];
  cachedAt: number;
}

export async function getCachedSignals(): Promise<Signal[]> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (!raw) return [];

    const data: CachedData = JSON.parse(raw);
    return data.signals.map((s) => ({
      ...s,
      timestamp: new Date(s.timestamp),
    }));
  } catch (error) {
    console.error('[CACHE] Read failed:', error);
    return [];
  }
}

export async function setCachedSignals(signals: Signal[]): Promise<void> {
  try {
    const trimmed = signals.slice(0, MAX_CACHED_ITEMS);
    const data: CachedData = {
      signals: trimmed,
      cachedAt: Date.now(),
    };
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('[CACHE] Write failed:', error);
  }
}

export async function clearCache(): Promise<void> {
  try {
    await AsyncStorage.removeItem(CACHE_KEY);
  } catch (error) {
    console.error('[CACHE] Clear failed:', error);
  }
}
