import React, { useMemo, useState } from 'react';

type TabKey =
  | 'home'
  | 'planner'
  | 'map'
  | 'collab'
  | 'vote'
  | 'budget'
  | 'expenses'
  | 'rules'
  | 'events'
  | 'public'
  | 'trips'
  | 'settings';

interface StopItem {
  id: string;
  time: string;
  place: string;
  category: string;
  rating: number;
  costTwd: number;
  note: string;
}

interface DayPlan {
  day: number;
  title: string;
  items: StopItem[];
}

export interface GeneratedTripResponse {
  score: number;
  summary: string;
  days: DayPlan[];
}

export async function generateTripWithApi(params: {
  destination: string;
  days: number;
  style: string;
  minRating: number;
}): Promise<GeneratedTripResponse> {
  const res = await fetch('/api/generate-trip', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `API 錯誤 (${res.status})`);
  }
  return data as GeneratedTripResponse;
}

const TABS: { key: TabKey; label: string }[] = [
  { key: 'home', label: '首頁' },
  { key: 'planner', label: 'AI 行程規劃' },
  { key: 'map', label: '行程地圖' },
  { key: 'collab', label: '好友協作' },
  { key: 'vote', label: '景點投票' },
  { key: 'budget', label: 'AI 預算分析' },
  { key: 'expenses', label: '共同記帳' },
  { key: 'rules', label: '旅遊規範' },
  { key: 'events', label: '當地活動' },
  { key: 'public', label: '公開行程' },
  { key: 'trips', label: '我的旅程' },
  { key: 'settings', label: '個人設定' },
];

const INITIAL_DAYS: DayPlan[] = [
  {
    day: 1,
    title: '札幌市區・海鮮市場與舊道廳散策',
    items: [
      {
        id: 'hk-1-1',
        time: '09:30',
        place: '札幌二條市場',
        category: '美食',
        rating: 4.5,
        costTwd: 950,
        note: '海膽鮭魚卵丼飯早餐，建議避開尖峰排隊。',
      },
      {
        id: 'hk-1-2',
        time: '13:30',
        place: '北海道廳舊本廳舍 & 大通公園',
        category: '文化',
        rating: 4.6,
        costTwd: 0,
        note: '紅磚建築拍照與散步。',
      },
      {
        id: 'hk-1-3',
        time: '18:30',
        place: '薄野成吉思汗烤肉 & 狸小路商店街',
        category: '美食',
        rating: 4.7,
        costTwd: 1400,
        note: '晚餐後逛狸小路採買。',
      },
    ],
  },
  {
    day: 2,
    title: '小樽運河・玻璃工藝與甜點巡禮',
    items: [
      {
        id: 'hk-2-1',
        time: '10:00',
        place: '小樽運河 & 堺町通商店街',
        category: '文化',
        rating: 4.6,
        costTwd: 600,
        note: '甜點與玻璃工坊參觀。',
      },
      {
        id: 'hk-2-2',
        time: '15:30',
        place: '天狗山展望台',
        category: '景點',
        rating: 4.7,
        costTwd: 420,
        note: '搭乘纜車看港灣日落，注意保暖。',
      },
    ],
  },
  {
    day: 3,
    title: '白色戀人公園・新千歲機場返台',
    items: [
      {
        id: 'hk-3-1',
        time: '09:30',
        place: '白色戀人公園',
        category: '文化',
        rating: 4.5,
        costTwd: 480,
        note: '停留約 1.5 小時後前往機場。',
      },
      {
        id: 'hk-3-2',
        time: '13:30',
        place: '新千歲機場美食街',
        category: '美食',
        rating: 4.8,
        costTwd: 850,
        note: '拉麵與伴手禮最後補貨。',
      },
    ],
  },
];

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('planner');
  const [destination, setDestination] = useState('日本 北海道');
  const [daysCount, setDaysCount] = useState(3);
  const [style, setStyle] = useState('美食、文化');
  const [minRating, setMinRating] = useState(4.3);
  const [promptInput, setPromptInput] = useState('想去日本北海道 3 天 2 夜，吃海鮮跟逛文化景點');

  const [score, setScore] = useState(91);
  const [days, setDays] = useState<DayPlan[]>(INITIAL_DAYS);
  const [history, setHistory] = useState<string[]>([
    '已載入初始範例行程，按「AI 重新生成」可呼叫 /api/generate-trip 產生真實行程。',
  ]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [apiError, setApiError] = useState('');

  const [newStopDay, setNewStopDay] = useState(1);
  const [newStopTime, setNewStopTime] = useState('15:00');
  const [newStopPlace, setNewStopPlace] = useState('');
  const [newStopCost, setNewStopCost] = useState(600);

  const totalCost = useMemo(
    () => days.reduce((sum, d) => sum + d.items.reduce((s, item) => s + item.costTwd, 0), 0),
    [days]
  );

  const handleGenerateLiveTrip = async (
    overrideDest = destination,
    overrideDays = daysCount,
    overrideStyle = style
  ) => {
    setIsGenerating(true);
    setApiError('');
    try {
      const plan = await generateTripWithApi({
        destination: overrideDest,
        days: overrideDays,
        style: overrideStyle,
        minRating,
      });

      const normalizedDays: DayPlan[] = (plan.days || []).map((d, dIdx) => ({
        day: d.day || dIdx + 1,
        title: d.title || `${overrideDest} 第 ${dIdx + 1} 天`,
        items: (d.items || []).map((item, iIdx) => ({
          id: `ai-${d.day || dIdx + 1}-${iIdx}-${Date.now()}`,
          time: item.time || '10:00',
          place: item.place || '景點',
          category: item.category || '景點',
          rating: Number(item.rating) || minRating,
          costTwd: Number(item.costTwd) || 0,
          note: item.note || '',
        })),
      }));

      setDays(normalizedDays);
      setScore(Math.round(Number(plan.score) || 90));
      setHistory((prev) => [`AI 生成完成：${plan.summary || overrideDest}`, ...prev]);
      setActiveTab('planner');
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'AI 生成失敗');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleParsePrompt = () => {
    const dayMatch = promptInput.match(/(\d+)\s*天/);
    const parsedDays = dayMatch ? Math.max(1, Math.min(7, Number(dayMatch[1]))) : daysCount;
    const cleanedDest = promptInput
      .replace(/想去|幫我排|規劃|\d+\s*天\s*\d*\s*夜?/g, '')
      .trim() || destination;

    setDestination(cleanedDest);
    setDaysCount(parsedDays);
    void handleGenerateLiveTrip(cleanedDest, parsedDays, style);
  };

  const handleAddStop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStopPlace.trim()) return;
    const item: StopItem = {
      id: `custom-${Date.now()}`,
      time: newStopTime || '15:00',
      place: newStopPlace.trim(),
      category: '自訂',
      rating: Math.max(minRating, 4.5),
      costTwd: Number(newStopCost) || 0,
      note: '手動新增景點',
    };
    setDays((prev) =>
      prev.map((d) =>
        d.day === Number(newStopDay)
          ? { ...d, items: [...d.items, item].sort((a, b) => a.time.localeCompare(b.time)) }
          : d
      )
    );
    setNewStopPlace('');
  };

  const handleRemoveStop = (dayNumber: number, itemId: string) => {
    setDays((prev) =>
      prev.map((d) =>
        d.day === dayNumber ? { ...d, items: d.items.filter((i) => i.id !== itemId) } : d
      )
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-sky-100 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 font-bold text-white">
                AT
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900">AI Travel Planner</h1>
                <p className="text-xs text-sky-700">已接 /api/generate-trip（需於 Vercel 設定 OPENAI_API_KEY）</p>
              </div>
            </div>
            <div className="rounded-full bg-sky-50 px-3 py-1 text-xs font-medium text-sky-800">
              預估總花費：NT$ {totalCost.toLocaleString()}
            </div>
          </div>

          <nav className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  activeTab === tab.key
                    ? 'bg-sky-600 text-white'
                    : 'bg-sky-50 text-slate-700 hover:bg-sky-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {apiError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            API 呼叫失敗：{apiError}
          </div>
        )}

        {activeTab === 'home' && (
          <section className="rounded-2xl border border-sky-100 bg-white p-6 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900">一句話生成 AI 行程</h2>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
              />
              <button
                onClick={handleParsePrompt}
                disabled={isGenerating}
                className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
              >
                {isGenerating ? 'AI 生成中...' : 'AI 解析並生成'}
              </button>
            </div>
          </section>
        )}

        {activeTab === 'planner' && (
          <>
            <section className="rounded-2xl border border-sky-100 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-bold text-slate-900">AI 行程規劃</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    目的地：{destination} · 天數：{daysCount} 天 · 風格：{style} · 評分門檻：{minRating}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-extrabold text-sky-600">{score} / 100</div>
                  <div className="text-xs text-slate-500">AI 行程品質評分</div>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-4">
                <label className="text-xs text-slate-600">
                  目的地
                  <input
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="text-xs text-slate-600">
                  天數
                  <input
                    type="number"
                    min={1}
                    max={7}
                    value={daysCount}
                    onChange={(e) => setDaysCount(Number(e.target.value) || 1)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="text-xs text-slate-600">
                  旅遊風格
                  <input
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <div className="flex items-end">
                  <button
                    onClick={() => void handleGenerateLiveTrip()}
                    disabled={isGenerating}
                    className="w-full rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                  >
                    {isGenerating ? 'AI 生成中...' : 'AI 重新生成'}
                  </button>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
                <div className="font-semibold text-slate-900">修改歷史紀錄</div>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {history.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
            </section>

            <form
              onSubmit={handleAddStop}
              className="grid gap-3 rounded-2xl border border-sky-100 bg-white p-4 shadow-sm sm:grid-cols-5"
            >
              <select
                value={newStopDay}
                onChange={(e) => setNewStopDay(Number(e.target.value))}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {days.map((d) => (
                  <option key={d.day} value={d.day}>
                    第 {d.day} 天
                  </option>
                ))}
              </select>
              <input
                type="time"
                value={newStopTime}
                onChange={(e) => setNewStopTime(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                value={newStopPlace}
                onChange={(e) => setNewStopPlace(e.target.value)}
                placeholder="新增景點或餐廳名稱"
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="number"
                value={newStopCost}
                onChange={(e) => setNewStopCost(Number(e.target.value))}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                + 加入行程
              </button>
            </form>

            <section className="space-y-4">
              {days.map((day) => (
                <div
                  key={day.day}
                  className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="text-lg font-bold text-slate-900">
                      Day {day.day}・{day.title}
                    </h3>
                    <span className="text-xs font-medium text-sky-700">
                      小計 NT$ {day.items.reduce((s, item) => s + item.costTwd, 0).toLocaleString()}
                    </span>
                  </div>

                  <div className="mt-3 divide-y divide-slate-100">
                    {day.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-start justify-between gap-3 py-3"
                      >
                        <div className="flex items-start gap-3">
                          <span className="rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700">
                            {item.time}
                          </span>
                          <div>
                            <div className="font-semibold text-slate-900">
                              {item.place}{' '}
                              <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
                                {item.category} · ★{item.rating}
                              </span>
                            </div>
                            <p className="mt-0.5 text-sm text-slate-600">{item.note}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium text-slate-700">
                            NT$ {item.costTwd.toLocaleString()}
                          </span>
                          <button
                            onClick={() => handleRemoveStop(day.day, item.id)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:bg-rose-50 hover:text-rose-700"
                          >
                            移除
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          </>
        )}

        {activeTab !== 'home' && activeTab !== 'planner' && (
          <section className="rounded-2xl border border-sky-100 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">
              {TABS.find((t) => t.key === activeTab)?.label}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              目前連動行程：{destination}（共 {days.length} 天，預估 NT$ {totalCost.toLocaleString()}）。
            </p>
            <label className="mt-4 block text-xs text-slate-600">
              最低評分門檻：{minRating}
              <input
                type="range"
                min={3.5}
                max={4.9}
                step={0.1}
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                className="mt-1 block w-64"
              />
            </label>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;