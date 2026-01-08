/**
 * BondScope Watchlist Types
 * Personal tracking for firms, keywords, and people
 */

export type WatchlistItemType = 'FIRM' | 'KEYWORD' | 'PERSON';

export interface WatchlistItem {
  id: string;
  type: WatchlistItemType;
  value: string;
  createdAt: Date;
}

export interface WatchlistMatch {
  signalId: string;
  matchedItems: string[];
}

export type FilterMode = 'ALL' | 'WATCHLIST';
