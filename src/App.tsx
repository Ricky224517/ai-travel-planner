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

interface TripTemplate {
  id: string;
  destination: string;
  daysLabel: string;
  style: string;
  baseScore: number;
  fixedScore: number;
  days: DayPlan[];
  history: string[];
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

const INITIAL_TEMPLATES: TripTemplate[] = [
  {
    id: 'hokkaido-3d',
    destination: '日本 北海道',
    daysLabel: '3 天 2 夜',
    style: '美食、文化',
    baseScore: 84,
    fixedScore: 91,
    history: [
      '已套用 AI 自動修復（84 → 91 分）',
      '初始行程已建立（品質評分 84/100，可切換即時地圖或手動微調）',
    ],
    days: [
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
            note: '海膽鮭魚卵丼飯早餐，建議避開 11 點排隊尖峰。',
          },
          {
            id: 'hk-1-2',
            time: '13:30',
            place: '北海道廳舊本廳舍 & 大通公園',
            category: '文化',
            rating: 4.6,
            costTwd: 0,
            note: '紅磚建築拍照與散步，步行可銜接時計台。',
          },
          {
            id: 'hk-1-3',
            time: '18:30',
            place: '薄野成吉思汗烤肉 & 狸小路商店街',
            category: '美食',
            rating: 4.7,
            costTwd: 1400,
            note: '晚餐後逛狸小路採買伴手禮與藥妝。',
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
            note: 'LeTAO 雙層起司蛋糕與北一硝子館參觀。',
          },
          {
            id: 'hk-2-2',
            time: '15:30',
            place: '天狗山展望台',
            category: '景點',
            rating: 4.7,
            costTwd: 420,
            note: '搭乘纜車看港灣日落，注意山上風大保暖。',
          },
          {
            id: 'hk-2-3',
            time: '19:00',
            place: '小樽壽司通',
            category: '美食',
            rating: 4.8,
            costTwd: 1650,
            note: '建議提前確認當日營業時段再搭 JR 回札幌。',
          },
        ],
      },
      {
        day: 3,
        title: '白色戀人公園・新千歲機場採買返台',
        items: [
          {
            id: 'hk-3-1',
            time: '09:30',
            place: '白色戀人公園',
            category: '文化',
            rating: 4.5,
            costTwd: 480,
            note: '歐風庭園拍照，停留約 1.5 小時較順路。',
          },
          {
            id: 'hk-3-2',
            time: '13:30',
            place: '新千歲機場國內線美食街',
            category: '美食',
            rating: 4.8,
            costTwd: 850,
            note: '拉麵道場與 Royce 生巧克力最後補貨。',
          },
        ],
      },
    ],
  },
  {
    id: 'tokyo-4d',
    destination: '日本 東京',
    daysLabel: '4 天 3 夜',
    style: '美食、購物',
    baseScore: 86,
    fixedScore: 93,
    history: ['已最佳化山手線動線，減少跨區折返。'],
    days: [
      {
        day: 1,
        title: '淺草寺・晴空塔與下町風味',
        items: [
          {
            id: 'tk-1-1',
            time: '10:00',
            place: '淺草寺 & 仲見世通',
            category: '文化',
            rating: 4.7,
            costTwd: 500,
            note: '體驗人形燒與抹茶點心。',
          },
          {
            id: 'tk-1-2',
            time: '16:30',
            place: '東京晴空塔',
            category: '景點',
            rating: 4.6,
            costTwd: 780,
            note: '建議預約黃昏時段票券。',
          },
        ],
      },
      {
        day: 2,
        title: '築地・銀座與新宿夜景',
        items: [
          {
            id: 'tk-2-1',
            time: '09:00',
            place: '築地場外市場',
            category: '美食',
            rating: 4.5,
            costTwd: 900,
            note: '玉子燒、海鮮串與咖啡外帶。',
          },
          {
            id: 'tk-2-2',
            time: '19:30',
            place: '新宿思出橫丁 / 歌舞伎町',
            category: '美食',
            rating: 4.4,
            costTwd: 1100,
            note: '留意座位空間與現金備用。',
          },
        ],
      },
    ],
  },
  {
    id: 'taichung-2d',
    destination: '台灣 台中',
    daysLabel: '2 天 1 夜',
    style: '美食、藝文',
    baseScore: 85,
    fixedScore: 92,
    history: ['已依市區與海線順路排序，避開尖峰塞車時段。'],
    days: [
      {
        day: 1,
        title: '舊城區歷史散步・審計與夜市',
        items: [
          {
            id: 'tc-1-1',
            time: '10:30',
            place: '台中州廳 & 第二市場',
            category: '美食',
            rating: 4.5,
            costTwd: 320,
            note: '滷肉飯、紅茶與傳統甜品。',
          },
          {
            id: 'tc-1-2',
            time: '15:00',
            place: '審計新村 & 勤美綠園道',
            category: '藝文',
            rating: 4.4,
            costTwd: 450,
            note: '市集逛逛與下午茶休息。',
          },
          {
            id: 'tc-1-3',
            time: '19:30',
            place: '逢甲夜市',
            category: '美食',
            rating: 4.3,
            costTwd: 550,
            note: '分散點餐避免排隊過久。',
          },
        ],
      },
      {
        day: 2,
        title: '台中國家歌劇院・高美夕陽',
        items: [
          {
            id: 'tc-2-1',
            time: '10:30',
            place: '台中國家歌劇院',
            category: '文化',
            rating: 4.7,
            costTwd: 200,
            note: '建築導覽與頂樓空中花園。',
          },
          {
            id: 'tc-2-2',
            time: '16:30',
            place: '高美濕地',
            category: '景點',
            rating: 4.6,
            costTwd: 150,
            note: '出發前先查當日潮汐與木棧道開放時間。',
          },
        ],
      },
    ],
  },
];

function buildFallbackDays(destination: string, daysCount: number, style: string): DayPlan[] {
  const safeDays = Math.max(1, Math.min(7, daysCount));
  return Array.from({ length: safeDays }, (_, idx) => {
    const dayNum = idx + 1;
    return {
      day: dayNum,
      title: `${destination} 第 ${dayNum} 天・${style || '精選'}探索`,
      items: [
        {
          id: `${dayNum}-1`,
          time: '09:30',
          place: `${destination} 舊城區 / 代表地標`,
          category: '文化',
          rating: 4.5,
          costTwd: 500,
          note: '建議上午抵達，光線與人潮較適中。',
        },
        {
          id: `${dayNum}-2`,
          time: '12:30',
          place: `${destination} 在地人氣餐廳`,
          category: '美食',
          rating: 4.6,
          costTwd: 800,
          note: '可依同行人數調整份量與預算。',
        },
        {
          id: `${dayNum}-3`,
          time: '16:00',
          place: `${destination} 景觀步道或市集`,
          category: '景點',
          rating: 4.5,
          costTwd: 400,
          note: '預留彈性時間衔接晚餐與交通。',
        },
      ],
    };
  });
}

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('planner');
  const [destination, setDestination] = useState('日本 北海道');
  const [daysCount, setDaysCount] = useState(3);
  const [style, setStyle] = useState('美食、文化');
  const [minRating, setMinRating] = useState(4.3);
  const [promptInput, setPromptInput] = useState('想去日本北海道 3 天 2 夜，吃海鮮跟逛文化景點');

  const [score, setScore] = useState(91);
  const [days, setDays] = useState<DayPlan[]>(INITIAL_TEMPLATES[0].days);
  const [history, setHistory] = useState<string[]>(INITIAL_TEMPLATES[0].history);

  const [newStopDay, setNewStopDay] = useState(1);
  const [newStopTime, setNewStopTime] = useState('15:00');
  const [newStopPlace, setNewStopPlace] = useState('');
  const [newStopCost, setNewStopCost] = useState(600);

  const [expenses, setExpenses] = useState([
    { id: 'e1', title: '札幌海鮮丼午餐', payer: 'Ricky', amount: 950 },
    { id: 'e2', title: '天狗山纜車票', payer: '同行旅伴', amount: 420 },
  ]);

  const totalCost = useMemo(
    () => days.reduce((sum, d) => sum + d.items.reduce((s, item) => s + item.costTwd, 0), 0),
    [days]
  );

  const applyTemplateOrGenerate = (targetDest: string, targetDays: number, targetStyle: string) => {
    const matched = INITIAL_TEMPLATES.find(
      (t) =>
        targetDest.includes(t.destination.replace(/^(日本|台灣)\s*/, '')) ||
        t.destination.includes(targetDest)
    );

    if (matched) {
      setDestination(matched.destination);
      setDaysCount(matched.days.length);
      setStyle(targetStyle || matched.style);
      setDays(matched.days);
      setScore(matched.fixedScore);
      setHistory(matched.history);
    } else {
      const generated = buildFallbackDays(targetDest || '台北', targetDays, targetStyle);
      setDays(generated);
      setScore(88);
      setHistory([
        `已為「${targetDest}」產生 ${generated.length} 天可編輯行程（離線智慧範本）。`,
      ]);
    }
    setActiveTab('planner');
  };

  const handleParsePrompt = () => {
    const dayMatch = promptInput.match(/(\d+)\s*天/);
    const parsedDays = dayMatch ? Number(dayMatch[1]) : daysCount;
    let parsedDest = destination;
    if (promptInput.includes('東京')) parsedDest = '日本 東京';
    else if (promptInput.includes('台中')) parsedDest = '台灣 台中';
    else if (promptInput.includes('北海道')) parsedDest = '日本 北海道';

    setDestination(parsedDest);
    setDaysCount(parsedDays);
    applyTemplateOrGenerate(parsedDest, parsedDays, style);
  };

  const handleAutoFix = () => {
    setDays((prev) =>
      prev.map((d) => ({
        ...d,
        items: [...d.items].sort((a, b) => a.time.localeCompare(b.time)),
      }))
    );
    setScore((prev) => Math.min(98, prev + 3));
    setHistory((prev) => [
      `已依出發時間重新排序並檢查停留動線（目前評分 ${Math.min(98, score + 3)} / 100）。`,
      ...prev,
    ]);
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
    setHistory((prev) => [`已於第 ${newStopDay} 天新增「${item.place}」。`, ...prev]);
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
                <p className="text-xs text-sky-700">測試模式（內建可編輯行程引擎，免 API Key）</p>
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
        {activeTab === 'home' && (
          <section className="rounded-2xl border border-sky-100 bg-white p-6 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900">一句話生成可編輯行程</h2>
            <p className="mt-1 text-sm text-slate-600">
              輸入目的地、天數或風格，會直接載入對應的每日行程卡片。
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
                placeholder="例如：想去日本北海道 3 天 2 夜"
              />
              <button
                onClick={handleParsePrompt}
                className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
              >
                AI 解析並生成行程
              </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {INITIAL_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  onClick={() => applyTemplateOrGenerate(tpl.destination, tpl.days.length, tpl.style)}
                  className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-medium text-sky-800 hover:bg-sky-100"
                >
                  載入 {tpl.destination}（{tpl.daysLabel}）
                </button>
              ))}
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
                    目的地：{destination} · 天數：{daysCount} 天 {Math.max(0, daysCount - 1)} 夜 ·
                    風格：{style} · 評分門檻：{minRating}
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
                <div className="flex items-end gap-2">
                  <button
                    onClick={() => applyTemplateOrGenerate(destination, daysCount, style)}
                    className="flex-1 rounded-xl bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-700"
                  >
                    重新生成
                  </button>
                  <button
                    onClick={handleAutoFix}
                    className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-sm font-semibold text-sky-800 hover:bg-sky-100"
                  >
                    自動修復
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
                placeholder="預估花費 (TWD)"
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
                      小計 NT${' '}
                      {day.items.reduce((s, item) => s + item.costTwd, 0).toLocaleString()}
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

        {activeTab === 'expenses' && (
          <section className="rounded-2xl border border-sky-100 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">共同記帳</h2>
            <ul className="mt-4 divide-y divide-slate-100">
              {expenses.map((ex) => (
                <li key={ex.id} className="flex justify-between py-2.5 text-sm">
                  <span>
                    {ex.title}（付款：{ex.payer}）
                  </span>
                  <span className="font-semibold">NT$ {ex.amount.toLocaleString()}</span>
                </li>
              ))}
            </ul>
            <button
              onClick={() =>
                setExpenses((prev) => [
                  ...prev,
                  { id: String(Date.now()), title: '超商宵夜補記', payer: 'Ricky', amount: 220 },
                ])
              }
              className="mt-4 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white"
            >
              + 新增一筆記帳
            </button>
          </section>
        )}

        {!['home', 'planner', 'expenses'].includes(activeTab) && (
          <section className="rounded-2xl border border-sky-100 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">
              {TABS.find((t) => t.key === activeTab)?.label}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              目前連動行程：{destination}（共 {days.length} 天、{days.reduce((s, d) => s + d.items.length, 0)} 個景點，預估 NT$ {totalCost.toLocaleString()}）。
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