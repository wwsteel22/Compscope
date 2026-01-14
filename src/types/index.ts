export type SignalSource = 'TWITTER' | 'NEWS';

export type SignalPriority = 'BREAKING' | 'STANDARD';

export type SourceTag = 'HEDGE FUND' | 'GENERAL' | 'INTEL' | 'MOVE';

export interface Signal {
  id: string;
  source: SignalSource;
  sourceTag: SourceTag;
  priority: SignalPriority;
  headline: string;
  timestamp: Date;
  url: string;
  author?: string;
}

export interface GNewsArticle {
  title: string;
  description: string;
  url: string;
  publishedAt: string;
  source: {
    name: string;
  };
  author?: string;
}

export interface GNewsResponse {
  totalArticles: number;
  articles: GNewsArticle[];
}

export interface StreamStatus {
  twitter: 'ONLINE' | 'OFFLINE';
  news: 'ONLINE' | 'OFFLINE';
}

export interface OrchestratorResult {
  signals: Signal[];
  status: StreamStatus;
}

// Re-export watchlist types
export * from './watchlist';
