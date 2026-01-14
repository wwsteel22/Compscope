import {
  Signal,
  StreamStatus,
  OrchestratorResult,
  SourceTag,
} from '../types';
import {
  fetchTwitterFeed,
  fetchNewsFeed,
  fetchMovesFeed,
  isAuthenticated,
  TWITTER_HANDLE,
  ApifyTweet,
  GNewsArticle,
} from '../api';

// ═══════════════════════════════════════════════════════════════════════════════
// CLASSIFICATION CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════
const HEDGE_FUNDS = ['Millennium', 'Millennium Management', 'Citadel', 'Point72', 'Balyasny', 'Brevan Howard', 'Rokos', 'Capula', 'Eisler', 'ExodusPoint', 'Schonfeld', 'BlueCrest', 'D.E. Shaw', 'DE Shaw', 'Two Sigma', 'Bridgewater', 'Jane Street', 'Hudson River', 'Squarepoint', 'Man Group', 'Marshall Wace', 'Elliott', 'Sculptor', 'Magnetar', 'Anchorage'];
const INVESTMENT_BANKS = ['Goldman Sachs', 'JP Morgan', 'JPMorgan', 'Morgan Stanley', 'Barclays', 'Deutsche Bank', 'BNP Paribas', 'UBS', 'SocGen', 'HSBC', 'Citi', 'Bank of America', 'Credit Suisse', 'Nomura'];
const BREAKING_KEYWORDS = ['BREAKING', 'ALERT', 'EXCLUSIVE', 'URGENT', 'JUST IN', 'FLASH'];
const MOVE_KEYWORDS = ['hired', 'hires', 'joins', 'joined', 'leaves', 'left', 'exit', 'exits', 'poached', 'departed', 'departs', 'appointed', 'promoted', 'recruits', 'recruited', 'MD', 'managing director', 'head of', 'chief'];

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

  private isCareerMove(text: string): boolean {
    const lowerText = (text ?? '').toLowerCase();
    return MOVE_KEYWORDS.some((kw) => lowerText.includes(kw.toLowerCase()));
  }

  private classifySource(text: string): SourceTag {
    const upperText = (text ?? '').toUpperCase();

    // Check if it's a career move first
    if (this.isCareerMove(text)) return 'MOVE';

    for (const hf of HEDGE_FUNDS) {
      if (upperText.includes(hf.toUpperCase())) return 'HEDGE FUND';
    }
    for (const ib of INVESTMENT_BANKS) {
      if (upperText.includes(ib.toUpperCase())) return 'GENERAL';
    }
    return 'GENERAL';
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

  // NEWS STREAM - via Yahoo Finance RSS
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

  // MOVES STREAM - via eFinancialCareers RSS (career moves & hiring intel)
  private async fetchMovesStream(): Promise<Signal[]> {
    try {
      const articles = await fetchMovesFeed();

      return articles.map((article: GNewsArticle, idx: number) => ({
        id: `mv_${this.hashString(article.url || String(idx))}_${idx}`,
        source: 'NEWS' as const,
        sourceTag: 'MOVE' as SourceTag,
        priority: this.detectPriority(article.title ?? ''),
        headline: article.title ?? 'UNKNOWN',
        timestamp: new Date(article.publishedAt),
        url: article.url,
        author: article.source?.name ?? 'eFinancialCareers',
      }));
    } catch (error) {
      console.error('[ORCHESTRATOR] Moves fetch failed:', error);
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

    const [twitterSignals, newsSignals, movesSignals] = await Promise.all([
      this.fetchTwitterStream(),
      this.fetchNewsStream(),
      this.fetchMovesStream(),
    ]);

    if (twitterSignals.length > 0) status.twitter = 'ONLINE';
    if (newsSignals.length > 0 || movesSignals.length > 0) status.news = 'ONLINE';

    const merged = [...twitterSignals, ...newsSignals, ...movesSignals];
    const signals = this.deduplicateAndSort(merged);

    return { signals, status };
  }

  generateOfflineSignal(source: 'TWITTER' | 'NEWS'): Signal {
    return {
      id: `offline_${source}_${Date.now()}`,
      source,
      sourceTag: source === 'TWITTER' ? 'INTEL' : 'GENERAL',
      priority: 'STANDARD',
      headline: `[SOURCE OFFLINE] ${source} stream unavailable`,
      timestamp: new Date(),
      url: '',
    };
  }
}

export default DataOrchestrator.getInstance();
