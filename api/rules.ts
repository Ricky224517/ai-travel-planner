import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey =
    process.env.google ||
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'Missing google API key' });
  }

  const {
    country = '日本',
    days = 5,
    nationality = '台灣',
    type = '一般旅客',
    date = '',
  } = req.body || {};

  const prompt = [
    `目的地：${country}`,
    `護照／國籍：${nationality}`,
    `旅客類型：${type}`,
    `停留天數：${days} 天`,
    date ? `出發日期：${date}` : '',
    '請用繁體中文條列精簡的入出境規定、海關申報、動植物檢疫、藥物與行動電源攜帶提醒。',
  ]
    .filter(Boolean)
    .join('；');

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    const data = await response.json();
    const text =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';

    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || 'Google API request failed',
      });
    }

    return res.status(200).json({
      text,
      content: text,
      rules: text,
    });
  } catch {
    return res.status(500).json({ error: 'Failed to reach Google API' });
  }
}