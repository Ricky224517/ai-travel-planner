interface TripRequestBody {
  destination?: string;
  days?: number;
  style?: string;
  minRating?: number;
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: '尚未在 Vercel 設定 OPENAI_API_KEY' });
  }

  const body: TripRequestBody =
    typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

  const destination = String(body.destination || '日本 北海道').trim();
  const days = Math.max(1, Math.min(7, Number(body.days) || 3));
  const style = String(body.style || '美食、文化').trim();
  const minRating = Number(body.minRating) || 4.3;

  const schema = {
    type: 'object',
    additionalProperties: false,
    properties: {
      score: { type: 'number' },
      summary: { type: 'string' },
      days: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          properties: {
            day: { type: 'number' },
            title: { type: 'string' },
            items: {
              type: 'array',
              items: {
                type: 'object',
                additionalProperties: false,
                properties: {
                  time: { type: 'string' },
                  place: { type: 'string' },
                  category: { type: 'string' },
                  rating: { type: 'number' },
                  costTwd: { type: 'number' },
                  note: { type: 'string' },
                },
                required: ['time', 'place', 'category', 'rating', 'costTwd', 'note'],
              },
            },
          },
          required: ['day', 'title', 'items'],
        },
      },
    },
    required: ['score', 'summary', 'days'],
  };

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        input: [
          {
            role: 'system',
            content:
              '你是專業旅遊規劃師。請用繁體中文規劃真實存在、路線順暢的每日行程，估算台幣花費，並給出 0-100 的品質評分與簡短摘要。',
          },
          {
            role: 'user',
            content: `目的地：${destination}；天數：${days} 天；風格：${style}；最低評分門檻：${minRating}。`,
          },
        ],
        text: {
          format: {
            type: 'json_schema',
            name: 'trip_plan',
            strict: true,
            schema,
          },
        },
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || 'OpenAI API 呼叫失敗',
      });
    }

    const outputText =
      data.output_text ||
      data.output
        ?.flatMap((block: any) => block.content || [])
        .find((part: any) => part.type === 'output_text')?.text;

    if (!outputText) {
      return res.status(502).json({ error: '模型未回傳結構化行程內容' });
    }

    return res.status(200).json(JSON.parse(outputText));
  } catch (err) {
    return res.status(500).json({ error: '伺服器呼叫 API 時發生錯誤', detail: String(err) });
  }
}