/**
 * BondScope API Layer - LIVE DATA FEEDS
 * Twitter via Apify | News via GNews
 */
import { Platform } from 'react-native';

// ═══════════════════════════════════════════════════════════════════════════════
// ENVIRONMENT TOKENS (inline access - no destructuring)
// ═══════════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════════════
// API ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════════

const CORS_PROXY = 'https://api.allorigins.win/raw?url=';
const useProxy = Platform.OS === 'web';

const APIFY_TWEET_SCRAPER_URL =
  'https://api.apify.com/v2/acts/apidojo~tweet-scraper/run-sync-get-dataset-items';
const GNEWS_BASE_URL = 'https://gnews.io/api/v4';

// Google News RSS for macro/FICC news
const MACRO_NEWS_RSS = 'https://news.google.com/rss/search?q=bond+yields+OR+interest+rates+OR+forex+OR+central+bank+OR+treasury+OR+credit+markets&hl=en-US&gl=US&ceid=US:en';

// ═══════════════════════════════════════════════════════════════════════════════
// SURVEILLANCE TARGETS
// ═══════════════════════════════════════════════════════════════════════════════
export const TRACKED_FIRMS = [
  'Goldman Sachs',
  'JP Morgan',
  'Morgan Stanley',
  'Barclays',
  'Deutsche Bank',
  'BNP Paribas',
  'UBS',
  'SocGen',
  'HSBC',
  'Millennium',
  'Citadel',
  'Point72',
  'Balyasny',
  'Brevan Howard',
  'Rokos',
  'Capula',
];

export const MOVEMENT_KEYWORDS = ['joins', 'leaves', 'hired', 'exit', 'poached'];

export const TWITTER_HANDLE = 'NishantKumar7';

// ═══════════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════════
export interface ApifyTweet {
  id: string;
  text: string;
  url: string;
  createdAt: string;
  isReply: boolean;
  author?: {
    userName: string;
  };
}

export interface GNewsArticle {
  title: string;
  description: string;
  url: string;
  publishedAt: string;
  source: {
    name: string;
  };
}

export interface GNewsResponse {
  totalArticles: number;
  articles: GNewsArticle[];
}

// ═══════════════════════════════════════════════════════════════════════════════
// API FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

// Bloomberg Nishant Kumar RSS - Direct hedge fund intel from the best source
const NISHANT_KUMAR_RSS = 'https://www.bloomberg.com/authors/ASjo8wSqtMA/nishant-kumar.rss';

/**
 * Parse Bloomberg RSS XML to extract Nishant Kumar's articles
 */
function parseBloombergRss(xml: string): ApifyTweet[] {
  const items: ApifyTweet[] = [];

  // Match all <item> blocks
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRegex.exec(xml)) !== null) {
    const itemContent = match[1];

    // Extract fields - Bloomberg uses CDATA for titles
    const titleMatch = itemContent.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>|<title>([\s\S]*?)<\/title>/);
    const linkMatch = itemContent.match(/<link>([\s\S]*?)<\/link>/);
    const pubDateMatch = itemContent.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
    const guidMatch = itemContent.match(/<guid[^>]*>([\s\S]*?)<\/guid>/);
    const creatorMatch = itemContent.match(/<dc:creator><!\[CDATA\[([\s\S]*?)\]\]><\/dc:creator>/);

    const title = titleMatch ? (titleMatch[1] || titleMatch[2] || '').trim() : '';
    const link = linkMatch ? linkMatch[1].trim() : '';
    const pubDate = pubDateMatch ? pubDateMatch[1].trim() : new Date().toISOString();
    const guid = guidMatch ? guidMatch[1].trim() : link;
    const creator = creatorMatch ? creatorMatch[1].trim() : 'Nishant Kumar';

    // Generate unique ID from guid (simple hash)
    const hash = guid.split('').reduce((a, b) => ((a << 5) - a + b.charCodeAt(0)) | 0, 0);
    const id = `intel_${Math.abs(hash).toString(36)}`;

    if (title) {
      items.push({
        id,
        text: title,
        url: link,
        createdAt: pubDate,
        isReply: false,
        author: { userName: creator },
      });
    }
  }

  return items.slice(0, 20); // Limit to 20 items
}

/**
 * Fetch hedge fund intel from Bloomberg - Nishant Kumar's articles
 * Direct source: Bloomberg's top hedge fund reporter
 */
export async function fetchTwitterFeed(): Promise<ApifyTweet[]> {
  console.log("DEBUG: Fetching Nishant Kumar's Bloomberg articles");

  try {
    const url = useProxy ? `${CORS_PROXY}${encodeURIComponent(NISHANT_KUMAR_RSS)}` : NISHANT_KUMAR_RSS;

    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Accept': 'application/rss+xml, application/xml, text/xml' },
    });

    if (!response.ok) {
      throw new Error(`Bloomberg RSS HTTP ${response.status}`);
    }

    const xml = await response.text();
    const items = parseBloombergRss(xml);

    if (items.length > 0) {
      console.log(`[API] Bloomberg Intel: Got ${items.length} Nishant Kumar articles`);
      return items;
    }
  } catch (error) {
    console.error('[API] Bloomberg RSS failed:', error);
  }

  return [];
}

/**
 * Parse Google News RSS for macro/FICC news
 */
function parseMacroNewsRss(xml: string): GNewsArticle[] {
  const articles: GNewsArticle[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRegex.exec(xml)) !== null) {
    const itemContent = match[1];

    const titleMatch = itemContent.match(/<title>([\s\S]*?)<\/title>/);
    const linkMatch = itemContent.match(/<link>([\s\S]*?)<\/link>/);
    const pubDateMatch = itemContent.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
    const sourceMatch = itemContent.match(/<source[^>]*>([\s\S]*?)<\/source>/);

    let title = titleMatch ? titleMatch[1].trim() : '';
    const link = linkMatch ? linkMatch[1].trim() : '';
    const pubDate = pubDateMatch ? pubDateMatch[1].trim() : new Date().toISOString();
    const source = sourceMatch ? sourceMatch[1].trim() : 'News';

    // Clean title - remove " - Source" suffix
    title = title.replace(/\s*-\s*[^-]+$/, '').trim();

    if (title && !title.includes('Google News')) {
      articles.push({
        title,
        description: title,
        url: link,
        publishedAt: pubDate,
        source: { name: source },
      });
    }
  }

  return articles.slice(0, 30);
}

/**
 * Fetch macro/FICC news from Google News RSS
 */
export async function fetchNewsFeed(): Promise<GNewsArticle[]> {
  console.log("DEBUG: Fetching macro/FICC news from Google News RSS");

  try {
    const url = useProxy ? `${CORS_PROXY}${encodeURIComponent(MACRO_NEWS_RSS)}` : MACRO_NEWS_RSS;

    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Accept': 'application/rss+xml, application/xml, text/xml' },
    });

    if (!response.ok) {
      throw new Error(`Google News RSS HTTP ${response.status}`);
    }

    const xml = await response.text();
    const articles = parseMacroNewsRss(xml);

    if (articles.length > 0) {
      console.log(`[API] Macro News: Got ${articles.length} articles`);
      return articles;
    }
  } catch (error) {
    console.error('[API] Google News RSS failed:', error);
  }

  return [];
}

/**
 * Check if API credentials are configured
 */
export function isAuthenticated(): boolean {
  return Boolean(process.env.EXPO_PUBLIC_APIFY_TOKEN && process.env.EXPO_PUBLIC_NEWS_API_KEY);
}

/**
 * Get authentication status for each service
 */
export function getAuthStatus(): { twitter: boolean; news: boolean } {
  return {
    twitter: Boolean(process.env.EXPO_PUBLIC_APIFY_TOKEN),
    news: Boolean(process.env.EXPO_PUBLIC_NEWS_API_KEY),
  };
}
