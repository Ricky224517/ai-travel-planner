import {randomUUID} from 'node:crypto';
import {checkRules,guideRules} from '../lib/rules.js';
const libraryKey='travel:personal:library:v1';
async function redis(command) {
  const url=process.env.UPSTASH_REDIS_REST_URL, token=process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw Error('共用行程庫尚未設定 Redis。');
  const response=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify(command)});
  const data=await response.json();
  if (!response.ok || data.error) throw Error('共用行程庫暫時無法使用。');
  return data.result;
}
function cleanTrip(t) {
  if (!t || typeof t.dest!=='string' || !Number.isInteger(t.days) || t.days<1 || t.days>14 ||
      !Array.isArray(t.daysData) || t.daysData.length!==t.days ||
      !t.daysData.every(d=>Array.isArray(d) && d.length<=40)) throw Error('行程格式無效。');
  return {dest:t.dest.slice(0,100),days:t.days,style:String(t.style||'').slice(0,100),
    budget:Math.max(0,Number(t.budget)||0),mode:String(t.mode||'shared'),note:'',
    daysData:t.daysData.map((day,i)=>day.map((s,j)=>({
      id:'s-'+i+'-'+j,title:String(s.title||'').slice(0,200),time:String(s.time||'').slice(0,10),
      type:s.type==='food'?'food':'spot',desc:String(s.desc||'').slice(0,1000),
      real:!!s.real,generic:!!s.generic,
      ...(typeof s.mapUrl==='string' && /^https:\/\//i.test(s.mapUrl)?{mapUrl:s.mapUrl}:{})
    })))};
}
async function generateAI(s) {
  if (!process.env.OPENAI_API_KEY) return {available:false};
  if (!s || typeof s.dest!=='string' || !Number.isInteger(s.days) || s.days<1 || s.days>14)
    throw Error('規劃條件無效。');
  const stop={type:'object',additionalProperties:false,properties:{time:{type:'string'},
    type:{type:'string',enum:['food','spot']},title:{type:'string'},desc:{type:'string'}},
    required:['time','type','title','desc']};
  const schema={type:'object',additionalProperties:false,properties:{daysData:{type:'array',
    items:{type:'array',items:stop}}},required:['daysData']};
  const response=await fetch('https://api.openai.com/v1/responses',{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.OPENAI_API_KEY},
    signal:AbortSignal.timeout(45000),
    body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4.1-mini',
      instructions:'你是旅遊規劃助理。用繁體中文依條件規劃每天合理的餐飲與景點，避免重複。每天約六個節點，時間使用 HH:mm。地點與營業資訊須由旅客確認。',
      input:JSON.stringify({dest:s.dest.slice(0,100),days:s.days,style:String(s.style||'').slice(0,100),
        budget:Number(s.budget)||0,wishes:String(s.wishesRaw||'').slice(0,2000)}),
      text:{format:{type:'json_schema',name:'travel_plan',strict:true,schema}}})
  });
  if (!response.ok) throw Error('AI 服務暫時無法使用。');
  const result=await response.json();
  const text=(result.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('');
  const parsed=JSON.parse(text);
  if (!Array.isArray(parsed.daysData) || parsed.daysData.length!==s.days ||
      !parsed.daysData.every(d=>Array.isArray(d)&&d.length>0&&d.length<=20)) throw Error('AI 行程格式無效。');
  return {available:true,daysData:parsed.daysData.map((day,i)=>day.map((x,j)=>({
    id:'ai-'+i+'-'+j,time:x.time,type:x.type,title:x.title,
    desc:x.desc+'｜地點與營業時間請自行確認。',generic:true
  })))};
}
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if (req.method!=='POST') return res.status(405).json({error:'請使用 POST。'});
  try {
    const route=req.query?.route || new URL(req.url,'http://localhost').pathname.split('/').pop(), body=typeof req.body==='string'?JSON.parse(req.body):(req.body||{});
    if (route==='ai-status') return res.status(200).json({configured:!!process.env.OPENAI_API_KEY});
    if (route==='rules-status') return res.status(200).json({configured:!!process.env.GEMINI_API_KEY});
    if (route==='rules-check') return res.status(200).json(await checkRules(body));
    if (route==='rules-guide') return res.status(200).json(await guideRules(body));
    if (route==='generate-ai') return res.status(200).json(await generateAI(body.settings));
    if (route==='library-list' || route==='library-get') {
      const rows=(await redis(['LRANGE',libraryKey,0,199])||[]).map(x=>typeof x==='string'?JSON.parse(x):x);
      if (route==='library-get') {
        const item=rows.find(x=>x.id===body.id);
        if (!item) throw Error('找不到此行程。');
        return res.status(200).json({trip:item.trip});
      }
      return res.status(200).json({items:rows.map(({id,title,dest,days,author})=>({id,title,dest,days,author}))});
    }
    if (route==='library-publish') {
      const trip=cleanTrip(body.trip), title=String(body.title||'').trim().slice(0,80);
      if (!title) throw Error('請填寫行程標題。');
      const item={id:randomUUID(),title,dest:trip.dest,days:trip.days,author:'匿名',
        created:new Date().toISOString(),trip};
      await redis(['LPUSH',libraryKey,JSON.stringify(item)]);
      await redis(['LTRIM',libraryKey,0,199]);
      return res.status(200).json({id:item.id});
    }
    return res.status(404).json({error:'找不到功能。'});
  } catch (e) {
    const googleMessage=/^(Google 拒絕 API 金鑰，請確認 Vercel 的 GEMINI_API_KEY。|Google 拒絕存取，請確認 Gemini 專案的使用資格與計費狀態。|Google 找不到指定模型，請確認 GEMINI_MODEL 設定。|Google 查詢額度已用完或請求過多，請稍後確認額度。|Google 查詢失敗（HTTP \d{3}），請稍後重試。|連線 Google 逾時或失敗，請稍後重試。)$/.test(e.message);
    return res.status(400).json({error:googleMessage || e.message==='共用行程庫尚未設定 Redis。' ? e.message :
      (['行程格式無效。','請填寫行程標題。','找不到此行程。','規劃條件無效。','AI 服務暫時無法使用。',
        '尚未設定 Google Gemini API 金鑰。','Google 查詢暫時無法使用。','請輸入目的地。','請輸入檢查項目。',
        '查詢結果格式無效。','清單格式無效。'].includes(e.message)?e.message:'服務暫時無法使用。')});
  }
};
