import {
  Signal,
  StreamStatus,
  OrchestratorResult,
  SourceTag,
} from '../types';
import {
  fetchTwitterFeed,
  fetchNewsFeed,
  isAuthenticated,
  TRACKED_FIRMS,
  TWITTER_HANDLE,
  ApifyTweet,
  GNewsArticle,
} from '../api';

// ═══════════════════════════════════════════════════════════════════════════════
// CLASSIFICATION CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════
const HEDGE_FUNDS = ['Millennium', 'Citadel', 'Point72', 'Balyasny', 'Brevan Howard', 'Rokos', 'Capula'];
const INVESTMENT_BANKS = ['Goldman Sachs', 'JP Morgan', 'Morgan Stanley', 'Barclays', 'Deutsche Bank', 'BNP Paribas', 'UBS', 'SocGen', 'HSBC'];
const BREAKING_KEYWORDS = ['BREAKING', 'ALERT', 'EXCLUSIVE', 'URGENT', 'JUST IN', 'FLASH'];

// ═══════════════════════════════════════════════════════════════════════════════
// DATA ORCHESTRATOR
// ═══════════════════════════════════════════════════════════════════════════════
class DataOrchestrator {
  private static instance: DataOrchestrator;

  private constructor() {}

  static getInstance(): DataOrchestrator {
    if (!DataOrchestrator.instance) {
      DataOrchestrator.instance = new DataOrchestrator();
    }
    return DataOrchestrator.instance;
  }

  isAuthenticated(): boolean {
    return isAuthenticated();
  }

  private hashString(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }

  private detectPriority(text: string): 'BREAKING' | 'STANDARD' {
    const upperText = (text ?? '').toUpperCase();
    return BREAKING_KEYWORDS.some((kw) => upperText.includes(kw)) ? 'BREAKING' : 'STANDARD';
  }

  private classifySource(text: string): SourceTag {
    const upperText = (text ?? '').toUpperCase();
    for (const hf of HEDGE_FUNDS) {
      if (upperText.includes(hf.toUpperCase())) return 'HEDGE FUND';
    }
    for (const ib of INVESTMENT_BANKS) {
      if (upperText.includes(ib.toUpperCase())) return 'INVESTMENT BANK';
    }
    return 'INVESTMENT BANK';
  }

  // TWITTER STREAM - via Apify
  private async fetchTwitterStream(): Promise<Signal[]> {
    try {
      const tweets = await fetchTwitterFeed();

      return tweets.map((tweet: ApifyTweet) => ({
        id: `tw_${tweet.id}`,
        source: 'TWITTER' as const,
        sourceTag: 'INTEL' as SourceTag,
        priority: this.detectPriority(tweet.text ?? ''),
        headline: tweet.text ?? 'UNKNOWN',
        timestamp: new Date(tweet.createdAt),
        url: tweet.url || `https://x.com/${TWITTER_HANDLE}/status/${tweet.id}`,
        author: tweet.author?.userName ?? TWITTER_HANDLE,
      }));
    } catch (error) {
      console.error('[ORCHESTRATOR] Twitter fetch failed:', error);
      return [];
    }
  }

  // NEWS STREAM - via GNews
  private async fetchNewsStream(): Promise<Signal[]> {
    try {
      const articles = await fetchNewsFeed();

      return articles.map((article: GNewsArticle, idx: number) => ({
        id: `nw_${this.hashString(article.url || String(idx))}_${idx}`,
        source: 'NEWS' as const,
        sourceTag: this.classifySource((article.title ?? '') + ' ' + (article.description ?? '')),
        priority: this.detectPriority(article.title ?? ''),
        headline: article.title ?? 'UNKNOWN',
        timestamp: new Date(article.publishedAt),
        url: article.url,
        author: article.source?.name ?? 'UNKNOWN',
      }));
    } catch (error) {
      console.error('[ORCHESTRATOR] News fetch failed:', error);
      return [];
    }
  }

  private deduplicateAndSort(signals: Signal[]): Signal[] {
    const seen = new Set<string>();
    const unique: Signal[] = [];

    for (const signal of signals) {
      if (!seen.has(signal.id)) {
        seen.add(signal.id);
        unique.push(signal);
      }
    }

    return unique.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  async fetchAllStreams(): Promise<OrchestratorResult> {
    const status: StreamStatus = { twitter: 'OFFLINE', news: 'OFFLINE' };

    const [twitterSignals, newsSignals] = await Promise.all([
      this.fetchTwitterStream(),
      this.fetchNewsStream(),
    ]);

    if (twitterSignals.length > 0) status.twitter = 'ONLINE';
    if (newsSignals.length > 0) status.news = 'ONLINE';

    const merged = [...twitterSignals, ...newsSignals];
    const signals = this.deduplicateAndSort(merged);

    return { signals, status };
  }

  generateOfflineSignal(source: 'TWITTER' | 'NEWS'): Signal {
    return {
      id: `offline_${source}_${Date.now()}`,
      source,
      sourceTag: source === 'TWITTER' ? 'INTEL' : 'INVESTMENT BANK',
      priority: 'STANDARD',
      headline: `[SOURCE OFFLINE] ${source} stream unavailable`,
      timestamp: new Date(),
      url: '',
    };
  }
}

export default DataOrchestrator.getInstance();
