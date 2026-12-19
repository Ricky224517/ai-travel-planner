import React, { useMemo, useState } from 'react';

type PageKey =
  | 'home' | 'planner' | 'map' | 'collab' | 'voting' | 'budget'
  | 'expenses' | 'regulations' | 'events' | 'explore' | 'trips' | 'settings';

const NAV_ITEMS: { key: PageKey; label: string }[] = [
  { key: 'home', label: '首頁' },
  { key: 'planner', label: 'AI 行程規劃' },
  { key: 'map', label: '行程地圖' },
  { key: 'collab', label: '好友協作' },
  { key: 'voting', label: '景點投票' },
  { key: 'budget', label: 'AI 預算分析' },
  { key: 'expenses', label: '共同記帳' },
  { key: 'regulations', label: '旅遊規範' },
  { key: 'events', label: '當地活動' },
  { key: 'explore', label: '公開行程' },
  { key: 'trips', label: '我的旅程' },
  { key: 'settings', label: '個人設定' },
];

export default function AITravelPlannerApp() {
  const [page, setPage] = useState<PageKey>('home');
  const [testMode, setTestMode] = useState(true);
  const [nlPrompt, setNlPrompt] = useState('我想去東京 5 天 4 夜，喜歡美食與文化，預算每人 45000 TWD');
  const [destination, setDestination] = useState('日本 東京');
  const [duration, setDuration] = useState('5 天 4 夜');
  const [style] = useState('美食、文化');
  const [minRating, setMinRating] = useState('4.3');
  const [toast, setToast] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatLog, setChatLog] = useState([
    { role: 'assistant', text: '測試模式已啟用：我可以幫你查目前旅程空檔、預覽修復 Diff，但不會捏造即時評分或營業時間。' },
  ]);

  const [recoveryPending, setRecoveryPending] = useState(true);
  const [appliedLog, setAppliedLog] = useState<string[]>([
    '初始行程已建立（品質評分 84/100 · 待確認即時地圖資料）',
  ]);

  const score = useMemo(() => (recoveryPending ? 84 : 91), [recoveryPending]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleParseNL = () => {
    const daysMatch = nlPrompt.match(/(\d+\s*天\s*\d+\s*夜)/);
    if (daysMatch) setDuration(daysMatch[1]);
    if (nlPrompt.includes('東京')) setDestination('日本 東京');
    if (nlPrompt.includes('大阪')) setDestination('日本 大阪');
    notify('已從自然語言解析並填入需求欄位（可手動修改）');
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const q = chatInput.trim();
    setChatLog((prev) => [
      ...prev,
      { role: 'user', text: q },
      {
        role: 'assistant',
        text: `針對「${destination}（${duration}）」：目前品質評分 ${score} 分。若要修改正式行程，請在「AI 行程規劃」確認 Diff 後再套用。`,
      },
    ]);
    setChatInput('');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-sky-100">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-sky-600 text-white font-bold grid place-items-center">AT</div>
            <div>
              <div className="font-semibold leading-tight">AI Travel Planner</div>
              <div className="text-xs text-sky-700">
                {testMode ? '測試模式（未串接即時 API）' : '正式連線模式'}
              </div>
            </div>
          </div>
          <nav className="flex flex-wrap gap-1.5">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                onClick={() => setPage(item.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  page === item.key
                    ? 'bg-sky-600 text-white'
                    : 'bg-sky-50 text-sky-900 hover:bg-sky-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {toast && (
        <div className="fixed top-16 right-4 z-40 rounded-xl bg-emerald-600 text-white px-4 py-2.5 text-sm shadow-lg">
          {toast}
        </div>
      )}

      <main className="max-w-7xl w-full mx-auto px-4 py-6 space-y-6 flex-1">
        {page === 'home' && (
          <section className="rounded-2xl bg-white border border-sky-100 p-6 shadow-sm space-y-4">
            <h1 className="text-2xl font-bold text-slate-900">智慧旅遊需求輸入</h1>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={nlPrompt}
                onChange={(e) => setNlPrompt(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                placeholder="用自然語言描述目的地、天數、風格與預算..."
              />
              <button
                onClick={handleParseNL}
                className="rounded-xl bg-sky-600 text-white px-4 py-2.5 text-sm font-medium hover:bg-sky-700"
              >
                AI 解析填入
              </button>
            </div>
            <div className="grid md:grid-cols-3 gap-4 text-sm">
              <label className="space-y-1">
                <span className="text-slate-600">目的地（可自行輸入多城市）</span>
                <input value={destination} onChange={(e) => setDestination(e.target.value)} className="w-full rounded-xl border px-3 py-2" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600">旅遊天數</span>
                <input value={duration} onChange={(e) => setDuration(e.target.value)} className="w-full rounded-xl border px-3 py-2" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600">最低評分門檻</span>
                <select value={minRating} onChange={(e) => setMinRating(e.target.value)} className="w-full rounded-xl border px-3 py-2 bg-white">
                  <option value="none">不限評分</option>
                  <option value="4.0">4.0 星以上</option>
                  <option value="4.3">4.3 星以上</option>
                  <option value="4.5">4.5 星以上</option>
                  <option value="4.7">4.7 星以上</option>
                </select>
              </label>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {['3 天 2 夜', '5 天 4 夜', '7 天 6 夜', '10 天 9 夜'].map((preset) => (
                <button key={preset} onClick={() => setDuration(preset)} className="px-3 py-1 rounded-full bg-slate-100 hover:bg-sky-100">
                  {preset}
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setPage('planner');
                  notify('已生成草稿行程（測試模式）');
                }}
                className="rounded-xl bg-emerald-600 text-white px-5 py-2.5 text-sm font-medium hover:bg-emerald-700"
              >
                生成每日行程並評分
              </button>
            </div>
          </section>
        )}

        {page !== 'home' && (
          <section className="rounded-2xl bg-white border border-sky-100 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold">{NAV_ITEMS.find((n) => n.key === page)?.label}</h1>
                <p className="text-sm text-slate-500">
                  目的地：{destination} · 天數：{duration} · 風格：{style} · 評分門檻：{minRating}
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-sky-600">{score} / 100</div>
                <div className="text-xs text-slate-400">AI 行程品質評分</div>
              </div>
            </div>

            {page === 'planner' && recoveryPending && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3">
                <div className="font-semibold text-emerald-900 text-sm">
                  AI 自動修復建議：偵測到午後降雨機率偏高，建議將戶外景點替換為室內展館（需確認後套用）
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setRecoveryPending(false);
                      setAppliedLog((p) => ['已套用 AI 自動修復（84 → 91 分）', ...p]);
                      notify('已更新行程並重新計算品質評分');
                    }}
                    className="rounded-lg bg-emerald-600 text-white px-3.5 py-1.5 text-xs font-medium"
                  >
                    接受 AI 修改
                  </button>
                  <button
                    onClick={() => {
                      setRecoveryPending(false);
                      notify('已保留原始行程');
                    }}
                    className="rounded-lg border bg-white px-3.5 py-1.5 text-xs"
                  >
                    保留原始行程
                  </button>
                </div>
              </div>
            )}

            {page === 'settings' && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={testMode} onChange={(e) => setTestMode(e.target.checked)} />
                啟用 API 測試模式（未設定伺服器端金鑰時不偽造即時資料）
              </label>
            )}

            <div className="rounded-xl bg-slate-50 p-4 text-xs text-slate-600 space-y-1">
              <div className="font-semibold text-slate-800">修改歷史紀錄</div>
              {appliedLog.map((entry, idx) => (
                <div key={idx}>• {entry}</div>
              ))}
            </div>
          </section>
        )}
      </main>

      <button
        onClick={() => setChatOpen((o) => !o)}
        className="fixed bottom-5 right-5 z-30 rounded-full bg-sky-600 text-white px-4 py-3 text-sm font-medium shadow-lg hover:bg-sky-700"
      >
        {chatOpen ? '關閉 AI 助手' : 'AI 旅遊助手'}
      </button>

      {chatOpen && (
        <div className="fixed bottom-20 right-5 z-30 w-80 sm:w-96 rounded-2xl bg-white border border-sky-200 shadow-2xl overflow-hidden">
          <div className="bg-sky-600 text-white px-4 py-3 text-sm font-semibold">AI 旅遊即時助手</div>
          <div className="max-h-64 overflow-y-auto p-3 space-y-2 text-xs">
            {chatLog.map((m, i) => (
              <div key={i} className={`rounded-xl p-2.5 ${m.role === 'user' ? 'bg-sky-50 ml-6' : 'bg-slate-100 mr-6'}`}>
                {m.text}
              </div>
            ))}
          </div>
          <form onSubmit={handleSendChat} className="flex border-t p-2 gap-1.5">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="問問下一個景點、預算或空檔..."
              className="flex-1 rounded-lg border px-2.5 py-1.5 text-xs"
            />
            <button className="rounded-lg bg-sky-600 text-white px-3 py-1.5 text-xs">送出</button>
          </form>
        </div>
      )}
    </div>
  );
}