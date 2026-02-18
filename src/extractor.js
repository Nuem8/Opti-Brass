/**
 * Extract headline, subheadline, CTA, page copy, meta title, meta description from HTML.
 */

const cheerio = require('cheerio');

/**
 * Get meta tag content by name or property.
 */
function getMeta($, nameOrProperty) {
  const el =
    $(`meta[name="${nameOrProperty}"]`).first() ||
    $(`meta[property="${nameOrProperty}"]`).first();
  return (el.attr('content') || '').trim();
}

/**
 * Heuristic: first meaningful h1 as headline.
 */
function getHeadline($) {
  const h1 = $('h1').first();
  return (h1.text() || '').trim().replace(/\s+/g, ' ');
}

/**
 * Heuristic: first h2 or first paragraph after h1 as subheadline.
 */
function getSubheadline($) {
  let sub = $('h2').first().text().trim();
  if (sub) return sub.replace(/\s+/g, ' ');
  const h1 = $('h1').first();
  sub = h1.next('p').text().trim() || h1.next().text().trim();
  return sub.replace(/\s+/g, ' ');
}

/**
 * Heuristic: primary CTA = first button/link with CTA-like text or class.
 */
function getCta($) {
  const selectors = [
    'a[class*="button"], a[class*="btn"], a[class*="cta"]',
    'button',
    'a[href*="signup"], a[href*="register"], a[href*="buy"], a[href*="order"]',
    'main a, [role="main"] a',
  ];
  for (const sel of selectors) {
    const el = $(sel).first();
    const text = (el.text() || '').trim().replace(/\s+/g, ' ');
    if (text && text.length < 80) return { text, selector: sel };
  }
  const firstLink = $('main a, [role="main"] a, .content a').first();
  const text = (firstLink.text() || '').trim().replace(/\s+/g, ' ');
  return { text: text || 'None detected', selector: 'fallback' };
}

/**
 * Main content: text from main/content area or body, trimmed and length-limited.
 */
function getPageCopy($, maxLength = 4000) {
  let text = '';
  const main =
    $('main').first() ||
    $('[role="main"]').first() ||
    $('article').first() ||
    $('.content').first() ||
    $('body');
  text = main.text() || '';
  text = text.replace(/\s+/g, ' ').trim();
  if (text.length > maxLength) text = text.slice(0, maxLength) + '…';
  return text;
}

/**
 * Extract all content fields from HTML for one page.
 * @param {string} html
 * @param {string} url - Page URL (for context)
 * @returns {object}
 */
function extractContent(html, url) {
  const $ = cheerio.load(html);

  return {
    url,
    headline: getHeadline($),
    subheadline: getSubheadline($),
    cta: getCta($),
    pageCopy: getPageCopy($),
    metaTitle: getMeta($, 'title') || $('title').first().text().trim().replace(/\s+/g, ' '),
    metaDescription: getMeta($, 'description'),
  };
}

module.exports = { extractContent, getHeadline, getSubheadline, getCta, getPageCopy, getMeta };
