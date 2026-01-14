/**
 * CompScope Watchlist Service
 * Manages watchlist CRUD operations and signal matching
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Signal } from '../types';
import { WatchlistItem, WatchlistItemType, WatchlistMatch } from '../types/watchlist';
import { TRACKED_FIRMS } from '../api';

const WATCHLIST_CACHE_KEY = 'COMPSCOPE_WATCHLIST';

interface CachedWatchlist {
  items: WatchlistItem[];
  cachedAt: number;
}

class WatchlistService {
  private static instance: WatchlistService;

  private constructor() {}

  static getInstance(): WatchlistService {
    if (!WatchlistService.instance) {
      WatchlistService.instance = new WatchlistService();
    }
    return WatchlistService.instance;
  }

  /**
   * Generate a unique ID for watchlist items
   */
  private generateId(type: WatchlistItemType, value: string): string {
    const hash = `${type}_${value}`.split('').reduce(
      (a, b) => ((a << 5) - a + b.charCodeAt(0)) | 0,
      0
    );
    return `wl_${Math.abs(hash).toString(36)}`;
  }

  /**
   * Get all watchlist items from storage
   */
  async getWatchlist(): Promise<WatchlistItem[]> {
    try {
      const raw = await AsyncStorage.getItem(WATCHLIST_CACHE_KEY);
      if (!raw) return [];

      const data: CachedWatchlist = JSON.parse(raw);
      return data.items.map((item) => ({
        ...item,
        createdAt: new Date(item.createdAt),
      }));
    } catch (error) {
      console.error('[WATCHLIST] Read failed:', error);
      return [];
    }
  }

  /**
   * Save watchlist to storage
   */
  private async saveWatchlist(items: WatchlistItem[]): Promise<void> {
    try {
      const data: CachedWatchlist = {
        items,
        cachedAt: Date.now(),
      };
      await AsyncStorage.setItem(WATCHLIST_CACHE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('[WATCHLIST] Write failed:', error);
    }
  }

  /**
   * Add an item to the watchlist
   */
  async addItem(type: WatchlistItemType, value: string): Promise<WatchlistItem | null> {
    const trimmedValue = value.trim();
    if (!trimmedValue) return null;

    const watchlist = await this.getWatchlist();

    // Check for duplicates (case-insensitive)
    const exists = watchlist.some(
      (item) => item.value.toLowerCase() === trimmedValue.toLowerCase() && item.type === type
    );
    if (exists) return null;

    const newItem: WatchlistItem = {
      id: this.generateId(type, trimmedValue),
      type,
      value: trimmedValue,
      createdAt: new Date(),
    };

    watchlist.push(newItem);
    await this.saveWatchlist(watchlist);
    console.log(`[WATCHLIST] Added: ${type} - ${trimmedValue}`);
    return newItem;
  }

  /**
   * Remove an item from the watchlist
   */
  async removeItem(id: string): Promise<void> {
    const watchlist = await this.getWatchlist();
    const filtered = watchlist.filter((item) => item.id !== id);
    await this.saveWatchlist(filtered);
    console.log(`[WATCHLIST] Removed item: ${id}`);
  }

  /**
   * Clear all watchlist items
   */
  async clearWatchlist(): Promise<void> {
    try {
      await AsyncStorage.removeItem(WATCHLIST_CACHE_KEY);
      console.log('[WATCHLIST] Cleared');
    } catch (error) {
      console.error('[WATCHLIST] Clear failed:', error);
    }
  }

  /**
   * Check if a signal matches any watchlist items
   */
  matchSignal(signal: Signal, watchlist: WatchlistItem[]): WatchlistMatch | null {
    if (watchlist.length === 0) return null;

    const matchedItems: string[] = [];
    const headlineLower = signal.headline.toLowerCase();
    const authorLower = (signal.author || '').toLowerCase();

    for (const item of watchlist) {
      const valueLower = item.value.toLowerCase();

      // Check headline for all types
      if (headlineLower.includes(valueLower)) {
        matchedItems.push(item.id);
        continue;
      }

      // For PERSON type, also check author field
      if (item.type === 'PERSON' && authorLower.includes(valueLower)) {
        matchedItems.push(item.id);
      }
    }

    if (matchedItems.length === 0) return null;

    return {
      signalId: signal.id,
      matchedItems,
    };
  }

  /**
   * Get the display values of matched items for a signal
   */
  getMatchedItemValues(signal: Signal, watchlist: WatchlistItem[]): string[] {
    const match = this.matchSignal(signal, watchlist);
    if (!match) return [];

    return match.matchedItems
      .map((id) => watchlist.find((item) => item.id === id)?.value)
      .filter((v): v is string => Boolean(v));
  }

  /**
   * Compute matches for all signals
   */
  computeAllMatches(signals: Signal[], watchlist: WatchlistItem[]): Map<string, string[]> {
    const matches = new Map<string, string[]>();

    for (const signal of signals) {
      const matchedValues = this.getMatchedItemValues(signal, watchlist);
      if (matchedValues.length > 0) {
        matches.set(signal.id, matchedValues);
      }
    }

    return matches;
  }

  /**
   * Get suggested firms for quick-add
   */
  getSuggestedFirms(): string[] {
    return TRACKED_FIRMS;
  }
}

export default WatchlistService.getInstance();
