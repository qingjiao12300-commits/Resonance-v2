// Resonance AI 代理 · Cloudflare Worker
// 部署：wrangler deploy server/worker.ts --name resonance-ai-proxy
// 密钥：wrangler secret put GEMINI_API_KEY   （只存在服务端环境，永不进前端/仓库）
// 前端配置：VITE_AI_PROXY_URL=https://<your-worker> 或在 App 设置里填代理地址
const GEN_MODEL = 'gemini-3.5-flash-lite';
const DECISION_MODEL = 'gemini-decision-1';
const MAX_LEN = 500;
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

async function generate(key: string, prompt: string): Promise<string> {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEN_MODEL}:generateContent?key=${key}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });
  if (!r.ok) throw new Error(`generate ${r.status}`);
  const d: any = await r.json();
  return d?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || '';
}
function parseJson(text: string) { const m = text.match(/\{[\s\S]*\}/); try { return m ? JSON.parse(m[0]) : null; } catch { return null; } }

export default {
  async fetch(req: Request, env: { GEMINI_API_KEY: string }): Promise<Response> {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
    const key = env.GEMINI_API_KEY;
    if (!key) return json({ error: 'GEMINI_API_KEY not configured on server' }, 500);
    const url = new URL(req.url);
    let body: any; try { body = await req.json(); } catch { return json({ error: 'bad json' }, 400); }
    try {
      if (url.pathname === '/api/prism') {
        const content = String(body.content || '').slice(0, MAX_LEN);
        const out = await generate(key, `你是一位克制的中文叙事转译者。把日记转译成电影感第一人称场景（60-90字），再给一个意象词（2-6字）。只输出JSON：{"scene":"...","imagery":"..."}。日记：${content}`);
        return json(parseJson(out) || { scene: content, imagery: '此刻' });
      }
      if (url.pathname === '/api/match') {
        const input = String(body.content || '').slice(0, MAX_LEN);
        const r = await fetch('https://generativelanguage.googleapis.com/v1beta/decisions', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({ model: DECISION_MODEL, input, questions: {
            dominant_emotion: { type: 'choice', instructions: 'Pick the dominant emotion category of this diary entry.', criteria: { VOID: 'loneliness/emptiness', BURNOUT: 'work exhaustion', SPARK: 'joy/warmth', CRUSH: 'romantic longing', MAZE: 'future confusion', MIRROR: 'calm reflection' } },
            intensity_band: { type: 'choice', instructions: 'Pick the emotional intensity band.', criteria: { LOW: 'flat or mild', MEDIUM: 'clear feeling', HIGH: 'strong or overwhelming' } },
            needs_comfort: { type: 'noul', instructions: 'Does the writer seem to need comfort or companionship right now?' },
          } }),
        });
        if (!r.ok) throw new Error(`decisions ${r.status}`);
        const d: any = await r.json();
        const a = d.answers || {};
        return json({ category: a.dominant_emotion?.choice, confidence: a.dominant_emotion?.confidence, intensity: a.intensity_band?.choice === 'HIGH' ? 0.9 : a.intensity_band?.choice === 'LOW' ? 0.25 : 0.55, needsComfort: a.needs_comfort?.noul, source: 'gemini-decision-1' });
      }
      if (url.pathname === '/api/echo') {
        const out = await generate(key, `判断两句中文日记的情感回响程度（同一种心情/意象越接近分越高），只输出JSON：{"score":0到1之间的小数}。今天：${String(body.today || '').slice(0, MAX_LEN)} 过去：${String(body.past || '').slice(0, MAX_LEN)}`);
        return json(parseJson(out) || { score: 0 });
      }
      return json({ error: 'not found' }, 404);
    } catch (e: any) { return json({ error: String(e?.message || e) }, 502); }
  },
};
