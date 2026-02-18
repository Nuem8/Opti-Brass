/**
 * AI analysis of extracted content: value proposition, CTA strength, messaging, length, trust signals.
 */

const OpenAI = require('openai');

const ANALYSIS_PROMPT = `You are an expert conversion and copywriting advisor for small businesses. Analyze the following page content and respond in JSON only, no markdown, with this exact structure:

{
  "valuePropositionClear": boolean,
  "valuePropositionNotes": "string",
  "ctaStrong": boolean,
  "ctaNotes": "string",
  "messagingGeneric": boolean,
  "messagingNotes": "string",
  "contentLengthOk": boolean,
  "contentLengthNotes": "string",
  "trustSignalsPresent": boolean,
  "trustSignalsNotes": "string",
  "rewriteSuggestions": ["suggestion1", "suggestion2"],
  "seoOpportunities": ["opportunity1", "opportunity2"],
  "conversionTips": ["tip1", "tip2"]
}

Page URL: {{url}}
Meta title: {{metaTitle}}
Meta description: {{metaDescription}}
Headline: {{headline}}
Subheadline: {{subheadline}}
CTA text: {{ctaText}}
Page copy (excerpt): {{pageCopy}}

Return only valid JSON.`;

/**
 * Build prompt with content placeholders.
 */
function buildPrompt(data) {
  return ANALYSIS_PROMPT.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    const v = data[key];
    if (key === 'ctaText' && typeof data.cta === 'object') return data.cta?.text ?? '';
    return typeof v === 'string' ? v : JSON.stringify(v ?? '');
  });
}

/**
 * Run OpenAI analysis and return parsed JSON. Falls back to mock if no API key.
 */
async function analyzeWithAI(extracted) {
  const apiKey = process.env.OPENAI_API_KEY;
  const ctaText = typeof extracted.cta === 'object' ? extracted.cta?.text : extracted.cta;

  if (!apiKey || apiKey.trim() === '') {
    console.log('[Opti-Brass] OpenAI: not configured (no OPENAI_API_KEY). Using mock analysis.');
    console.log('[Opti-Brass] Mock analysis for:', extracted.url);
    return getMockAnalysis(extracted);
  }

  console.log('[Opti-Brass] OpenAI: running (API key present).');
  console.log('[Opti-Brass] Analyzing URL:', extracted.url);

  const openai = new OpenAI({ apiKey });
  const prompt = buildPrompt({
    url: extracted.url,
    metaTitle: extracted.metaTitle,
    metaDescription: extracted.metaDescription,
    headline: extracted.headline,
    subheadline: extracted.subheadline,
    ctaText,
    pageCopy: (extracted.pageCopy || '').slice(0, 3000),
  });

  console.log('[Opti-Brass] OpenAI request: model=gpt-4o-mini, prompt length=', prompt.length);

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
  });

  const raw = completion.choices[0]?.message?.content?.trim() || '{}';
  const rawPreview = raw.length > 500 ? raw.slice(0, 500) + '...' : raw;
  console.log('[Opti-Brass] OpenAI raw response length:', raw.length);
  console.log('[Opti-Brass] OpenAI raw response (preview):', rawPreview);

  try {
    const parsed = JSON.parse(raw.replace(/^```json?\s*|\s*```$/g, ''));
    console.log('[Opti-Brass] OpenAI parsed OK:', {
      valuePropositionClear: parsed.valuePropositionClear,
      ctaStrong: parsed.ctaStrong,
      rewriteSuggestionsCount: parsed.rewriteSuggestions?.length ?? 0,
      seoOpportunitiesCount: parsed.seoOpportunities?.length ?? 0,
      conversionTipsCount: parsed.conversionTips?.length ?? 0,
    });
    return parsed;
  } catch (err) {
    console.warn('[Opti-Brass] OpenAI JSON parse failed, falling back to mock. Error:', err.message);
    return getMockAnalysis(extracted);
  }
}

/**
 * Mock analysis when OpenAI is not configured.
 */
function getMockAnalysis(extracted) {
  console.log('[Opti-Brass] Mock analysis result for:', extracted.url);
  const hasHeadline = !!extracted.headline?.trim();
  const hasMeta = !!extracted.metaTitle?.trim() && !!extracted.metaDescription?.trim();
  const copyLen = (extracted.pageCopy || '').length;

  return {
    valuePropositionClear: hasHeadline && copyLen > 100,
    valuePropositionNotes: hasHeadline
      ? 'Headline present; consider making benefit to customer more explicit.'
      : 'Add a clear headline that states the main benefit.',
    ctaStrong: !!(extracted.cta?.text || '').trim(),
    ctaNotes: (extracted.cta?.text || '').trim()
      ? 'CTA is present; try using action verbs and urgency.'
      : 'No clear CTA detected. Add a visible call-to-action button or link.',
    messagingGeneric: copyLen < 200,
    messagingNotes:
      copyLen < 200
        ? 'Content is short; add specific benefits and differentiators.'
        : 'Consider replacing generic phrases with concrete outcomes.',
    contentLengthOk: copyLen >= 150 && copyLen <= 2500,
    contentLengthNotes:
      copyLen < 150
        ? 'Page is very short; add more substance for SEO and trust.'
        : copyLen > 2500
          ? 'Content is long; consider subheadings and scannable blocks.'
          : 'Length is in a good range.',
    trustSignalsPresent: /guarantee|review|testimonial|trust|award|years/i.test(extracted.pageCopy || ''),
    trustSignalsNotes: 'Consider adding testimonials, guarantees, or credentials.',
    rewriteSuggestions: [
      'Lead with the main benefit in the first sentence.',
      'Include a clear subheadline that supports the headline.',
    ],
    seoOpportunities: [
      'Ensure meta title is under 60 characters and includes a primary keyword.',
      'Meta description should be 150–160 characters with a clear CTA.',
    ],
    conversionTips: [
      'Place the primary CTA above the fold.',
      'Use one primary CTA per section to reduce confusion.',
    ],
  };
}

/**
 * Analyze one page's extracted content.
 */
async function analyzePage(extracted) {
  const analysis = await analyzeWithAI(extracted);
  return {
    url: extracted.url,
    extracted: {
      headline: extracted.headline,
      subheadline: extracted.subheadline,
      cta: extracted.cta,
      metaTitle: extracted.metaTitle,
      metaDescription: extracted.metaDescription,
      pageCopyLength: (extracted.pageCopy || '').length,
    },
    analysis,
  };
}

module.exports = { analyzePage, analyzeWithAI, getMockAnalysis };
