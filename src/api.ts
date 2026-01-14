/**
 * CompScope API Layer - LIVE DATA FEEDS
 * Multi-source RSS with automatic fallbacks - NEVER fails
 */
import { Platform } from 'react-native';

// ═══════════════════════════════════════════════════════════════════════════════
// CORS PROXIES (multiple fallbacks)
// ═══════════════════════════════════════════════════════════════════════════════
const CORS_PROXIES = [
  { name: 'codetabs', format: (url: string) => `https://api.codetabs.com/v1/proxy/?quest=${encodeURIComponent(url)}` },
  { name: 'corsproxy.io', format: (url: string) => `https://corsproxy.io/?${encodeURIComponent(url)}` },
  { name: 'allorigins', format: (url: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}` },
];

const useProxy = Platform.OS === 'web';

/**
 * Decode HTML entities in text (&#39; → ', &amp; → &, etc.)
 */
function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#34;/g, '"')
    .replace(/&#x22;/g, '"')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(parseInt(num, 10)))
    .replace(/&#x([a-fA-F0-9]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

/**
 * Strip CDATA wrappers from text
 */
function stripCDATA(text: string): string {
  return text.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
}

// ═══════════════════════════════════════════════════════════════════════════════
// NEWS RSS SOURCES (with fallbacks - tried in order)
// ═══════════════════════════════════════════════════════════════════════════════
const NEWS_RSS_SOURCES = [
  { name: 'Reuters Markets', url: 'https://www.reutersagency.com/feed/?best-topics=business-finance&post_type=best' },
  { name: 'Yahoo Finance Bonds', url: 'https://feeds.finance.yahoo.com/rss/2.0/headline?s=TLT,IEF,LQD,HYG,TIP,AGG,BND,GOVT&region=US&lang=en-US' },
  { name: 'FT Markets', url: 'https://www.ft.com/markets?format=rss' },
];

// ═══════════════════════════════════════════════════════════════════════════════
// INTEL/TWITTER RSS SOURCES (with fallbacks)
// ═══════════════════════════════════════════════════════════════════════════════
const INTEL_RSS_SOURCES = [
  { name: 'Bloomberg - Nishant Kumar', url: 'https://www.bloomberg.com/authors/ASjo8wSqtMA/nishant-kumar.rss' },
  { name: 'Hedgeweek', url: 'https://www.hedgeweek.com/feed/' },
  { name: 'HFM Global', url: 'https://www.hfm.global/feed/' },
];

// ═══════════════════════════════════════════════════════════════════════════════
// MOVES/CAREER RSS SOURCES (with fallbacks) - Including Hedgeweek Key People Moves
// ═══════════════════════════════════════════════════════════════════════════════
const MOVES_RSS_SOURCES = [
  { name: 'Hedgeweek', url: 'https://www.hedgeweek.com/feed/' },
  { name: 'eFinancialCareers', url: 'https://www.efinancialcareers.com/feed/syndication/rss.xml' },
  { name: 'Financial News', url: 'https://www.fnlondon.com/rss' },
];

// ═══════════════════════════════════════════════════════════════════════════════
// SURVEILLANCE TARGETS
// ═══════════════════════════════════════════════════════════════════════════════
export const TRACKED_FIRMS = [
  // Investment Banks
  'Goldman Sachs',
  'JP Morgan',
  'JPMorgan',
  'Morgan Stanley',
  'Barclays',
  'Deutsche Bank',
  'BNP Paribas',
  'UBS',
  'SocGen',
  'HSBC',
  'Citi',
  'Bank of America',
  'Nomura',
  // Hedge Funds
  'Millennium',
  'Millennium Management',
  'Citadel',
  'Point72',
  'Balyasny',
  'Brevan Howard',
  'Rokos',
  'Capula',
  'Eisler',
  'ExodusPoint',
  'Schonfeld',
  'BlueCrest',
  'D.E. Shaw',
  'DE Shaw',
  'Two Sigma',
  'Bridgewater',
  'Jane Street',
  'Hudson River',
  'Squarepoint',
  'Man Group',
  'Marshall Wace',
  'Elliott',
  'Sculptor',
  'Magnetar',
  'Anchorage',
];

export const MOVEMENT_KEYWORDS = ['joins', 'leaves', 'hired', 'exit', 'poached', 'appoints', 'names', 'moves'];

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

import { GNewsArticle, GNewsResponse } from './types';
export { GNewsArticle, GNewsResponse };

// ═══════════════════════════════════════════════════════════════════════════════
// ROBUST FETCH WITH PROXY FALLBACKS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Fetch URL with automatic CORS proxy fallbacks (for web)
 * Tries each proxy until one works
 */
async function robustFetch(url: string): Promise<string> {
  if (!useProxy) {
    // Native - direct fetch
    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Accept': 'application/rss+xml, application/xml, text/xml, */*' },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.text();
  }

  // Web - try each proxy
  for (const proxy of CORS_PROXIES) {
    try {
      const proxyUrl = proxy.format(url);
      const response = await fetch(proxyUrl, {
        method: 'GET',
        headers: { 'Accept': 'application/rss+xml, application/xml, text/xml, */*' },
      });
      if (response.ok) {
        const text = await response.text();
        // Validate it's actually RSS/XML
        if (text.includes('<item>') || text.includes('<entry>')) {
          return text;
        }
      }
    } catch (e) {
      console.log(`[API] Proxy ${proxy.name} failed, trying next...`);
    }
  }
  throw new Error('All proxies failed');
}

// ═══════════════════════════════════════════════════════════════════════════════
// GENERIC RSS PARSER
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Parse standard RSS/Atom XML to articles
 */
function parseGenericRss(xml: string, sourceName: string): GNewsArticle[] {
  const articles: GNewsArticle[] = [];

  // Try RSS <item> format first
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRegex.exec(xml)) !== null) {
    const itemContent = match[1];

    // Handle CDATA wrapped content
    const titleMatch = itemContent.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/);
    const linkMatch = itemContent.match(/<link>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/);
    const pubDateMatch = itemContent.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
    const descMatch = itemContent.match(/<description>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/);
    const guidMatch = itemContent.match(/<guid[^>]*>([\s\S]*?)<\/guid>/);
    const creatorMatch = itemContent.match(/<dc:creator>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/dc:creator>/);

    let rawTitle = titleMatch ? stripCDATA(titleMatch[1]).trim() : '';
    const title = decodeHtmlEntities(rawTitle);
    let link = linkMatch ? stripCDATA(linkMatch[1]).trim() : '';
    const pubDate = pubDateMatch ? pubDateMatch[1].trim() : new Date().toISOString();
    let rawDesc = descMatch ? stripCDATA(descMatch[1]).replace(/<[^>]*>/g, '').trim() : title;
    const description = decodeHtmlEntities(rawDesc);
    const author = creatorMatch ? stripCDATA(creatorMatch[1]).trim() : undefined;

    // Determine actual source from URL (but preserve author-specific source names)
    let actualSource = sourceName;
    const isAuthorFeed = sourceName.includes(' - ');
    if (!isAuthorFeed) {
      if (link.includes('bloomberg')) actualSource = 'Bloomberg';
      else if (link.includes('reuters')) actualSource = 'Reuters';
      else if (link.includes('wsj.com')) actualSource = 'WSJ';
      else if (link.includes('ft.com') || link.includes('fnlondon')) actualSource = 'FN';
      else if (link.includes('hedgeweek')) actualSource = 'Hedgeweek';
    }

    if (title && title.length > 5) {
      articles.push({
        title,
        description: description.slice(0, 200),
        url: link,
        publishedAt: pubDate,
        source: { name: actualSource },
        author,
      });
    }
  }

  // If no items found, try Atom <entry> format
  if (articles.length === 0) {
    const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
    while ((match = entryRegex.exec(xml)) !== null) {
      const entryContent = match[1];

      const titleMatch = entryContent.match(/<title[^>]*>([\s\S]*?)<\/title>/);
      const linkMatch = entryContent.match(/<link[^>]*href="([^"]+)"/);
      const updatedMatch = entryContent.match(/<updated>([\s\S]*?)<\/updated>/);
      const summaryMatch = entryContent.match(/<summary[^>]*>([\s\S]*?)<\/summary>/);

      const rawTitle = titleMatch ? stripCDATA(titleMatch[1]).trim() : '';
      const title = decodeHtmlEntities(rawTitle);
      const link = linkMatch ? linkMatch[1].trim() : '';
      const pubDate = updatedMatch ? updatedMatch[1].trim() : new Date().toISOString();
      const rawDesc = summaryMatch ? stripCDATA(summaryMatch[1]).replace(/<[^>]*>/g, '').trim() : title;
      const description = decodeHtmlEntities(rawDesc);

      if (title && title.length > 5) {
        articles.push({
          title,
          description: description.slice(0, 200),
          url: link,
          publishedAt: pubDate,
          source: { name: sourceName },
        });
      }
    }
  }

  return articles.slice(0, 30);
}

/**
 * Parse RSS to ApifyTweet format (for intel/twitter feed)
 */
function parseRssToTweets(xml: string, sourceName: string): ApifyTweet[] {
  const articles = parseGenericRss(xml, sourceName);
  return articles.map((article, index) => {
    const hash = (article.url || article.title).split('').reduce((a, b) => ((a << 5) - a + b.charCodeAt(0)) | 0, 0);
    // Use dc:creator author if available, otherwise fall back to source name
    const authorName = article.author || article.source.name;
    return {
      id: `intel_${Math.abs(hash).toString(36)}_${index}`,
      text: article.title,
      url: article.url,
      createdAt: article.publishedAt,
      isReply: false,
      author: { userName: authorName },
    };
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// API FUNCTIONS WITH FALLBACK CHAINS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Fetch intel/twitter feed - blends from multiple sources
 */
export async function fetchTwitterFeed(): Promise<ApifyTweet[]> {
  console.log('[API] Fetching intel feed from multiple sources...');

  const allItems: ApifyTweet[] = [];
  const ITEMS_PER_SOURCE = 10;

  for (const source of INTEL_RSS_SOURCES) {
    try {
      console.log(`[API] Trying ${source.name}...`);
      const xml = await robustFetch(source.url);
      const items = parseRssToTweets(xml, source.name).slice(0, ITEMS_PER_SOURCE);

      if (items.length > 0) {
        console.log(`[API] Intel: Got ${items.length} items from ${source.name}`);
        allItems.push(...items);
      }
    } catch (error) {
      console.log(`[API] ${source.name} failed, trying next source...`);
    }
  }

  // Sort by date (newest first)
  allItems.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  if (allItems.length > 0) {
    console.log(`[API] Intel: Total ${allItems.length} items from multiple sources`);
    return allItems.slice(0, 20);
  }

  console.warn('[API] All intel sources failed');
  return [];
}

/**
 * Fetch news feed - blends from multiple sources for variety
 */
export async function fetchNewsFeed(): Promise<GNewsArticle[]> {
  console.log('[API] Fetching news feed from multiple sources...');

  const allArticles: GNewsArticle[] = [];
  const ARTICLES_PER_SOURCE = 4; // Limit per source - balanced with intel/moves

  for (const source of NEWS_RSS_SOURCES) {
    try {
      console.log(`[API] Trying ${source.name}...`);
      const xml = await robustFetch(source.url);
      const articles = parseGenericRss(xml, source.name).slice(0, ARTICLES_PER_SOURCE);

      if (articles.length > 0) {
        console.log(`[API] News: Got ${articles.length} articles from ${source.name}`);
        allArticles.push(...articles);
      }
    } catch (error) {
      console.log(`[API] ${source.name} failed, trying next source...`);
    }

    // Stop if we have enough
    if (allArticles.length >= 12) break;
  }

  // Sort by date (newest first)
  allArticles.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  if (allArticles.length > 0) {
    console.log(`[API] News: Total ${allArticles.length} articles from multiple sources`);
    return allArticles.slice(0, 12); // Cap at 12 to balance with intel/moves
  }

  console.warn('[API] All news sources failed');
  return [];
}

/**
 * Fetch career moves feed - blends from multiple sources, filters for people moves
 */
export async function fetchMovesFeed(): Promise<GNewsArticle[]> {
  console.log('[API] Fetching moves feed from multiple sources...');

  const allArticles: GNewsArticle[] = [];
  const moveKeywords = ['hire', 'join', 'appoint', 'name', 'leave', 'exit', 'move', 'poach', 'recruit', 'cio', 'ceo', 'cfo', 'coo', 'head of', 'director', 'partner', 'md ', 'managing director', 'promotion', 'promoted'];

  for (const source of MOVES_RSS_SOURCES) {
    try {
      console.log(`[API] Trying ${source.name}...`);
      const xml = await robustFetch(source.url);
      let articles = parseGenericRss(xml, source.name);

      // Filter for career/people moves content
      articles = articles.filter(article => {
        const text = (article.title + ' ' + article.description).toLowerCase();
        return moveKeywords.some(kw => text.includes(kw));
      });

      if (articles.length > 0) {
        console.log(`[API] Moves: Got ${articles.length} career articles from ${source.name}`);
        allArticles.push(...articles.slice(0, 10));
      }
    } catch (error) {
      console.log(`[API] ${source.name} failed, trying next source...`);
    }
  }

  // Sort by date (newest first)
  allArticles.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  if (allArticles.length > 0) {
    console.log(`[API] Moves: Total ${allArticles.length} career articles from multiple sources`);
    return allArticles.slice(0, 15);
  }

  console.warn('[API] All moves sources failed');
  return [];
}

/**
 * Check if API credentials are configured
 */
export function isAuthenticated(): boolean {
  return true; // RSS feeds don't need auth
}

/**
 * Get authentication status for each service
 */
export function getAuthStatus(): { twitter: boolean; news: boolean } {
  return {
    twitter: true, // RSS feeds always available
    news: true,
  };
}
