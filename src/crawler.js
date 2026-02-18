/**
 * Website crawler: fetches homepage + discovers and fetches top 5 internal pages.
 */

const axios = require('axios');
const cheerio = require('cheerio');
const { URL } = require('url');

const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (compatible; OptiBrass/1.0; +https://github.com/opti-brass)';

/**
 * Normalize URL to absolute form relative to base.
 * @param {string} href - Link href
 * @param {string} baseUrl - Base URL of the page
 * @returns {string|null} Absolute URL or null if invalid/external
 */
function normalizeUrl(href, baseUrl) {
  if (!href || typeof href !== 'string') return null;
  href = href.trim().split('#')[0];
  if (!href) return null;
  try {
    const base = new URL(baseUrl);
    const resolved = new URL(href, base);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return null;
    if (resolved.hostname !== new URL(baseUrl).hostname) return null;
    return resolved.href;
  } catch {
    return null;
  }
}

/**
 * Fetch HTML for a URL.
 * @param {string} url
 * @returns {Promise<{ url: string, html: string }>}
 */
async function fetchPage(url) {
  const { data } = await axios.get(url, {
    timeout: 15000,
    maxRedirects: 5,
    headers: { 'User-Agent': DEFAULT_USER_AGENT },
    responseType: 'text',
    validateStatus: (status) => status >= 200 && status < 400,
  });
  return { url, html: data };
}

/**
 * Extract internal same-origin links from HTML.
 * @param {string} html
 * @param {string} pageUrl
 * @returns {string[]} Unique absolute URLs
 */
function getInternalLinks(html, pageUrl) {
  const $ = cheerio.load(html);
  const base = new URL(pageUrl);
  const seen = new Set();
  const links = [];

  $('a[href]').each((_, el) => {
    const href = $(el).attr('href');
    const absolute = normalizeUrl(href, pageUrl);
    if (absolute && !seen.has(absolute)) {
      seen.add(absolute);
      links.push(absolute);
    }
  });

  return links;
}

/**
 * Crawl website: homepage + up to 5 additional pages (by link order).
 * @param {string} websiteUrl - Full URL of the homepage (e.g. https://example.com)
 * @returns {Promise<Array<{ url: string, html: string }>>}
 */
async function crawlWebsite(websiteUrl) {
  const base = new URL(websiteUrl);
  const origin = base.origin;
  const pages = [];

  const first = await fetchPage(origin);
  pages.push(first);

  const links = getInternalLinks(first.html, first.url);
  const toFetch = links.slice(0, 5);
  const fetchedUrls = new Set([first.url]);

  for (const link of toFetch) {
    if (fetchedUrls.has(link)) continue;
    try {
      const page = await fetchPage(link);
      pages.push(page);
      fetchedUrls.add(link);
    } catch (err) {
      // Skip failed pages
    }
  }

  return pages;
}

module.exports = { crawlWebsite, fetchPage, getInternalLinks, normalizeUrl };
