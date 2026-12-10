// Quantro — Vercel Serverless Function: AI Writing Assistant
// Keeps API keys strictly server-side (supports Anthropic Claude, Google Gemini, or OpenAI).

const MAX_PROMPT_LENGTH = 500;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 15;
const ipHits = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const entry = ipHits.get(ip) || { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + RATE_LIMIT_WINDOW_MS;
  }
  entry.count += 1;
  ipHits.set(ip, entry);
  return entry.count > RATE_LIMIT_MAX;
}

const SYSTEM_PROMPTS = {
  contact:
    'Sen Quantro Teknofest/TÜBİTAK yarışma platformunun yardımcı asistanısın. Kullanıcının kısa açıklamasından bir iletişim formu mesajı yaz. Sadece mesaj metnini döndür — başlık, selamlama veya açıklama ekleme. Türkçe, profesyonel, 3-4 cümle. Maksimum 300 karakter.',
  ilan:
    'Sen Quantro Teknofest/TÜBİTAK yarışma platformunun yardımcı asistanısın. Kullanıcının kısa açıklamasından bir ilan metni oluştur. Sadece ilan açıklama paragrafını döndür — başlık veya selamlama ekleme. Türkçe, profesyonel ve ikna edici, 3-5 cümle. Maksimum 350 karakter.',
};

async function callAnthropic(system, prompt, apiKey) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 400,
      system,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic HTTP ${res.status}`);
  const data = await res.json();
  return (data.content || []).map((b) => b.text || '').join('').trim();
}

async function callGemini(system, prompt, apiKey) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 400, temperature: 0.7 },
    }),
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim() || '';
}

async function callOpenAI(system, prompt, apiKey) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      max_tokens: 400,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: prompt },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || '';
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Sadece POST isteği desteklenir.' });
  }

  const clientIp =
    (req.headers['x-forwarded-for'] || '').toString().split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    'unknown';

  if (isRateLimited(clientIp)) {
    return res.status(429).json({ error: 'Çok fazla istek gönderildi. Lütfen 1 dakika sonra tekrar deneyin.' });
  }

  const { mode = 'contact', prompt } = req.body || {};
  if (typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: 'Geçerli bir açıklama metni girilmelidir.' });
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    return res.status(400).json({ error: `Açıklama en fazla ${MAX_PROMPT_LENGTH} karakter olabilir.` });
  }

  const system = SYSTEM_PROMPTS[mode] || SYSTEM_PROMPTS.contact;

  try {
    let text = '';
    if (process.env.ANTHROPIC_API_KEY) {
      text = await callAnthropic(system, prompt.trim(), process.env.ANTHROPIC_API_KEY);
    } else if (process.env.GEMINI_API_KEY) {
      text = await callGemini(system, prompt.trim(), process.env.GEMINI_API_KEY);
    } else if (process.env.OPENAI_API_KEY) {
      text = await callOpenAI(system, prompt.trim(), process.env.OPENAI_API_KEY);
    } else {
      return res.status(503).json({
        error: 'AI servisi henüz yapılandırılmadı (ANTHROPIC_API_KEY, GEMINI_API_KEY veya OPENAI_API_KEY gerekli).',
      });
    }

    if (!text) {
      return res.status(502).json({ error: 'AI servisinden boş yanıt döndü.' });
    }
    return res.status(200).json({ text });
  } catch (err) {
    console.error('[ai-assist]', err.message);
    return res.status(502).json({ error: 'AI servisine ulaşılamadı. Lütfen manuel devam edin.' });
  }
}
