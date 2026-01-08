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

// Yahoo Finance bond/FICC ETF RSS - reliable CORS-friendly source
const YAHOO_BOND_RSS = 'https://feeds.finance.yahoo.com/rss/2.0/headline?s=TLT,IEF,LQD,HYG,TIP,AGG&region=US&lang=en-US';

// eFinancialCareers RSS - FICC/banking career moves & hiring intel
const EFINANCIAL_RSS = 'https://www.efinancialcareers.com/feed/syndication/rss.xml';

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

// Import from central types module (also re-exported for backwards compatibility)
import { GNewsArticle, GNewsResponse } from './types';
export { GNewsArticle, GNewsResponse };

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
 * Parse Yahoo Finance RSS for bond/FICC news
 */
function parseYahooFinanceRss(xml: string): GNewsArticle[] {
  const articles: GNewsArticle[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRegex.exec(xml)) !== null) {
    const itemContent = match[1];

    const titleMatch = itemContent.match(/<title>([\s\S]*?)<\/title>/);
    const linkMatch = itemContent.match(/<link>([\s\S]*?)<\/link>/);
    const pubDateMatch = itemContent.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
    const descMatch = itemContent.match(/<description>([\s\S]*?)<\/description>/);

    const title = titleMatch ? titleMatch[1].trim() : '';
    const link = linkMatch ? linkMatch[1].trim() : '';
    const pubDate = pubDateMatch ? pubDateMatch[1].trim() : new Date().toISOString();
    const description = descMatch ? descMatch[1].replace(/<[^>]*>/g, '').trim() : title;

    // Extract source from link URL
    let source = 'Yahoo Finance';
    if (link.includes('fool.com')) source = 'Motley Fool';
    else if (link.includes('247wallst')) source = '24/7 Wall St';
    else if (link.includes('bloomberg')) source = 'Bloomberg';
    else if (link.includes('reuters')) source = 'Reuters';
    else if (link.includes('wsj.com')) source = 'WSJ';

    if (title) {
      articles.push({
        title,
        description: description.slice(0, 200),
        url: link,
        publishedAt: pubDate,
        source: { name: source },
      });
    }
  }

  return articles.slice(0, 30);
}

/**
 * Fetch bond/FICC news from Yahoo Finance RSS
 */
export async function fetchNewsFeed(): Promise<GNewsArticle[]> {
  console.log("DEBUG: Fetching bond/FICC news from Yahoo Finance RSS");

  try {
    const url = useProxy ? `${CORS_PROXY}${encodeURIComponent(YAHOO_BOND_RSS)}` : YAHOO_BOND_RSS;

    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Accept': 'application/rss+xml, application/xml, text/xml' },
    });

    if (!response.ok) {
      throw new Error(`Yahoo Finance RSS HTTP ${response.status}`);
    }

    const xml = await response.text();
    const articles = parseYahooFinanceRss(xml);

    if (articles.length > 0) {
      console.log(`[API] Bond/FICC News: Got ${articles.length} articles`);
      return articles;
    }
  } catch (error) {
    console.error('[API] Yahoo Finance RSS failed:', error);
  }

  return [];
}

/**
 * Parse eFinancialCareers RSS for career moves
 */
function parseEFinancialRss(xml: string): GNewsArticle[] {
  const articles: GNewsArticle[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRegex.exec(xml)) !== null) {
    const itemContent = match[1];

    const titleMatch = itemContent.match(/<title>([\s\S]*?)<\/title>/);
    const linkMatch = itemContent.match(/<link>([\s\S]*?)<\/link>/);
    const pubDateMatch = itemContent.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
    const authorMatch = itemContent.match(/<author>[^(]*\(([^)]+)\)<\/author>/);

    const title = titleMatch ? titleMatch[1].trim() : '';
    const link = linkMatch ? linkMatch[1].trim() : '';
    const pubDate = pubDateMatch ? pubDateMatch[1].trim() : new Date().toISOString();
    const author = authorMatch ? authorMatch[1].trim() : 'eFinancialCareers';

    if (title) {
      articles.push({
        title,
        description: title,
        url: link,
        publishedAt: pubDate,
        source: { name: author },
      });
    }
  }

  return articles.slice(0, 20);
}

/**
 * Fetch career moves from eFinancialCareers RSS
 */
export async function fetchMovesFeed(): Promise<GNewsArticle[]> {
  console.log("DEBUG: Fetching career moves from eFinancialCareers RSS");

  try {
    const url = useProxy ? `${CORS_PROXY}${encodeURIComponent(EFINANCIAL_RSS)}` : EFINANCIAL_RSS;

    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Accept': 'application/rss+xml, application/xml, text/xml' },
    });

    if (!response.ok) {
      throw new Error(`eFinancialCareers RSS HTTP ${response.status}`);
    }

    const xml = await response.text();
    const articles = parseEFinancialRss(xml);

    if (articles.length > 0) {
      console.log(`[API] Career Moves: Got ${articles.length} articles`);
      return articles;
    }
  } catch (error) {
    console.error('[API] eFinancialCareers RSS failed:', error);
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
