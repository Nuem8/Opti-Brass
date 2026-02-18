/**
 * Scan route: POST /api/scan with { url: "https://example.com" }
 * Crawls site, extracts content, runs AI analysis, returns results.
 */

const express = require('express');
const router = express.Router();
const { crawlWebsite } = require('../src/crawler');
const { extractContent } = require('../src/extractor');
const { analyzePage } = require('../src/analyzer');
const { URL } = require('url');

function isValidUrl(str) {
  try {
    const u = new URL(str);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * GET /api/status
 * Returns whether OpenAI is configured (API key present). No key is exposed.
 */
router.get('/status', (req, res) => {
  const key = process.env.OPENAI_API_KEY;
  const openaiConfigured = !!(key && typeof key === 'string' && key.trim() !== '');
  res.json({ openaiConfigured });
});

/**
 * POST /api/scan
 * Body: { url: "https://example.com" }
 */
router.post('/scan', async (req, res) => {
  let url = req.body?.url || req.query?.url;
  if (!url) {
    return res.status(400).json({ error: 'Missing url. Send { "url": "https://example.com" }' });
  }
  url = url.trim();
  if (!url.startsWith('http')) url = 'https://' + url;
  if (!isValidUrl(url)) {
    return res.status(400).json({ error: 'Invalid URL' });
  }

  try {
    console.log('[Opti-Brass] Scan started:', url);
    const pages = await crawlWebsite(url);
    console.log('[Opti-Brass] Crawl done. Pages to analyze:', pages.length);
    const results = [];

    for (const { url: pageUrl, html } of pages) {
      console.log('[Opti-Brass] Extracting and analyzing:', pageUrl);
      const extracted = extractContent(html, pageUrl);
      const analyzed = await analyzePage(extracted);
      results.push(analyzed);
    }

    console.log('[Opti-Brass] Scan completed. Total pages:', results.length);
    res.json({
      success: true,
      scannedUrl: url,
      pageCount: results.length,
      pages: results,
    });
  } catch (err) {
    console.error('Scan error:', err.message);
    res.status(500).json({
      error: 'Scan failed',
      message: err.message || 'Unknown error',
    });
  }
});

module.exports = router;
