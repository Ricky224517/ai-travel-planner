const allowedLevels=['ok','warn','bad','unknown'];
function parseObject(text) {
  const start=text.indexOf('{'), end=text.lastIndexOf('}');
  if (start<0 || end<=start) throw Error('查詢結果格式無效。');
  return JSON.parse(text.slice(start,end+1));
}
async function grounded(prompt) {
  if (!process.env.GEMINI_API_KEY) throw Error('尚未設定 Google Gemini API 金鑰。');
  const model=process.env.GEMINI_MODEL || 'gemini-helium';
  let response;
  try {
    response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',{
      method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':process.env.GEMINI_API_KEY},
      signal:AbortSignal.timeout(45000),
      body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt}]}],
        tools:[{google_search:{}}],generationConfig:{maxOutputTokens:8192}})
    });
  } catch { throw Error('連線 Google 逾時或失敗，請稍後重試。'); }
  const data=await response.json().catch(()=>({}));
  if (!response.ok) {
    const detail=JSON.stringify(data.error||'');
    if (/API_KEY_INVALID|API key not valid|invalid API key/i.test(detail))
      throw Error('Google 拒絕 API 金鑰，請確認 Vercel 的 GEMINI_API_KEY。');
    if (response.status===401 || response.status===403)
      throw Error('Google 拒絕存取，請確認 Gemini 專案的使用資格與計費狀態。');
    if (response.status===404)
      throw Error('Google 找不到指定模型，請確認 GEMINI_MODEL 設定。');
    if (response.status===429)
      throw Error('Google 查詢額度已用完或請求過多，請稍後確認額度。');
    throw Error('Google 查詢失敗（HTTP '+response.status+'），請稍後重試。');
  }
  const candidate=data.candidates?.[0];
  const text=(candidate?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('');
  const metadata=candidate?.groundingMetadata||{};
  const sources=(metadata.groundingChunks||[]).map(c=>c.web).filter(w=>
    w && typeof w.uri==='string' && /^https:\/\//i.test(w.uri)
  ).map(w=>({uri:w.uri,title:String(w.title||w.uri)}));
  return {json:parseObject(text),sources,widget:metadata.searchEntryPoint?.renderedContent||''};
}
function profile(p) {
  if (!p || typeof p.dest!=='string' || !p.dest.trim()) throw Error('請輸入目的地。');
  return {dest:p.dest.slice(0,100),nationality:String(p.nationality||'').slice(0,80),
    traveler:String(p.traveler||'').slice(0,80),days:Math.max(1,Math.min(14,Number(p.days)||1)),
    origin:String(p.origin||'').slice(0,150),travelDate:String(p.travelDate||'').slice(0,20)};
}
const common='使用繁體中文。必須使用 Google 搜尋，優先查目的地政府、海關、檢疫、移民及航空公司官方公告。區分入境攜帶、航空運輸與當地活動。依國籍、出發地、轉機地、數量與用途判斷；缺資料或官方依據不足時明確寫需查證。不得捏造法規、日期、金額或來源。對違禁品或非法行為只提供避免與遵守規定的提醒。';
async function checkRules(body) {
  const p=profile(body.profile), mode=body.mode==='activity'?'activity':'carry';
  const items=Array.isArray(body.items)?body.items.slice(0,12).map(x=>String(x).slice(0,150)):[];
  if (!items.length) throw Error('請輸入檢查項目。');
  const prompt=common+'\n旅客資料：'+JSON.stringify(p)+'\n檢查類型：'+
    (mode==='carry'?'攜帶物品入境及航空限制':'在當地進行活動的合法性與限制')+
    '\n項目：'+JSON.stringify(items)+'\n逐項搜尋相關官方資訊。輸出純 JSON {"items":[{"name":"原始項目","level":"ok|warn|bad|unknown","reason":"簡述限制、適用條件與需查證事項"}]}。ok 僅用於有明確依據且條件符合，warn 為有條件限制，bad 為禁止或重大風險，unknown 為資料不足。順序與輸入一致。';
  const result=await grounded(prompt);
  const out=items.map((name,i)=>{
    const r=result.json.items?.[i]||{};
    let level=allowedLevels.includes(r.level)?r.level:'unknown';
    if (!result.sources.length && level==='ok') level='unknown';
    if (/^(非法)?毒品$|^(攜帶|吸食|販售|販運)(非法)?毒品$/.test(name.replace(/\s/g,''))) {
      level='bad';
      return {name,level,reason:'非法毒品涉及嚴重法律風險，請勿攜帶或從事非法行為。管制藥品另依官方規定確認。'};
    }
    return {name,level,reason:String(r.reason||'官方依據不足，請向主管機關確認。').slice(0,1500)};
  });
  return {items:out,sources:result.sources,widget:result.widget,grounded:result.sources.length>0};
}
async function guideRules(body) {
  const p=profile(body.profile);
  const prompt=common+'\n旅客資料：'+JSON.stringify(p)+
    '\n產生詳細出發清單，特別涵蓋入境文件、海關申報與現金、食品與動植物檢疫、藥品及處方、菸酒與免稅品、電子產品與行李、當地活動及禮儀、交通與緊急聯絡。列出可能需要攜帶的文件、哪些物品應避免攜帶、哪些須申報，以及適用條件。涉及門檻時只有官方來源明確且適用才列數字，並註明條件；無法確認就要求向官方查詢。依旅客類型調整。輸出純 JSON {"summary":"重點","sections":[{"title":"分類","priority":"must|should|nice","items":["可勾選的具體行動"]}]}，每類 3 至 6 項。';
  const result=await grounded(prompt);
  if (!Array.isArray(result.json.sections) || !result.json.sections.length) throw Error('清單格式無效。');
  const sections=result.json.sections.slice(0,10).map(s=>({
    title:String(s.title||'注意事項').slice(0,100),priority:['must','should','nice'].includes(s.priority)?s.priority:'should',
    items:(Array.isArray(s.items)?s.items:[]).slice(0,10).map(x=>({text:String(x).slice(0,1500)}))
  })).filter(s=>s.items.length);
  if (!sections.length) throw Error('清單格式無效。');
  return {guide:{summary:String(result.json.summary||''),sections},sources:result.sources,
    widget:result.widget,grounded:result.sources.length>0};
}
export {checkRules,guideRules};
