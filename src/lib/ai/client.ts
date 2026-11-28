// ============================================================
// AI 服务层：Prism（叙事转译） / Match（同频评分） / Echo（回响评分）
// 传输优先级：
//   1. 服务端代理 VITE_AI_PROXY_URL 或设置里填的代理地址（推荐，key 在服务端）
//   2. BYOK：访客自带 Gemini key，仅存 localStorage，直连 Google API
//   3. 都没有 → 返回 null，调用方回落本地引擎（engine.ts）
// 真实 key 永远不进代码仓库；本文件只读 import.meta.env 的代理地址。
// ============================================================
import { analyzeEmotion, type EmotionAnalysis } from '../engine';

export type AiMode = 'proxy' | 'byok' | 'local';
export interface AiSettings { proxyUrl: string; byokKey: string; }
const SETTINGS_KEY = 'resonance-ai-settings';
const ENV_PROXY = ((import.meta as any).env?.VITE_AI_PROXY_URL as string) || '';

export function loadAiSettings(): AiSettings {
  try { return { proxyUrl: ENV_PROXY, byokKey: '', ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') }; }
  catch { return { proxyUrl: ENV_PROXY, byokKey: '' }; }
}
export function saveAiSettings(s: AiSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ proxyUrl: s.proxyUrl, byokKey: s.byokKey }));
}
export function aiMode(s = loadAiSettings()): AiMode {
  if (s.proxyUrl) return 'proxy';
  if (s.byokKey) return 'byok';
  return 'local';
}
export function aiStatusLabel(s = loadAiSettings()): string {
  const m = aiMode(s);
  return m === 'proxy' ? 'AI 已连接 · 代理' : m === 'byok' ? 'AI 已连接 · 自带 Key' : '本地引擎';
}

const GEN_MODEL = 'gemini-3.5-flash-lite';
const MAX_LEN = 500;

async function proxyPost(path: string, body: unknown, proxyUrl: string): Promise<any> {
  const res = await fetch(`${proxyUrl.replace(/\/$/, '')}${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`proxy ${res.status}`);
  return res.json();
}

async function byokGenerate(prompt: string, key: string): Promise<string> {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEN_MODEL}:generateContent?key=${encodeURIComponent(key)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });
  if (!res.ok) throw new Error(`gemini ${res.status}`);
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || '';
}

function parseJson<T>(text: string): T | null {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]) as T; } catch { return null; }
}

export interface PrismResult { scene: string; imagery: string; }

/** (a) Prism：把一句原始心情转译成电影感第一人称场景 + 意象词 */
export async function prism(content: string): Promise<PrismResult | null> {
  const input = content.slice(0, MAX_LEN);
  const s = loadAiSettings();
  try {
    if (aiMode(s) === 'proxy') return await proxyPost('/api/prism', { content: input }, s.proxyUrl);
    if (aiMode(s) === 'byok') {
      const out = await byokGenerate(`你是一位克制的中文叙事转译者。把日记转译成电影感第一人称场景（60-90字），再给一个意象词（2-6字）。只输出JSON：{"scene":"...","imagery":"..."}。日记：${input}`, s.byokKey);
      return parseJson<PrismResult>(out);
    }
  } catch { return null; }
  return null;
}

export interface MatchResult extends EmotionAnalysis { source: 'ai' | 'local'; }

/** (b) Match：情绪分类 + 强度 + 同频判断。AI 不可用时回落本地引擎并标注 source。 */
export async function matchScore(content: string): Promise<MatchResult> {
  const local = analyzeEmotion(content);
  const s = loadAiSettings();
  try {
    if (aiMode(s) === 'proxy') {
      const r = await proxyPost('/api/match', { content: content.slice(0, MAX_LEN) }, s.proxyUrl);
      if (r && r.category) return { ...local, category: r.category, confidence: r.confidence ?? local.confidence, intensity: r.intensity ?? local.intensity, imagery: r.imagery ?? local.imagery, source: 'ai' };
    } else if (aiMode(s) === 'byok') {
      const out = await byokGenerate(`判断这句中文日记的主导情绪类别（VOID孤独/BURNOUT疲惫/SPARK开心/CRUSH心动/MAZE迷茫/MIRROR平静）、强度0-1、意象词数组。只输出JSON：{"category":"VOID","intensity":0.5,"imagery":["末班车"]}。日记：${content.slice(0, MAX_LEN)}`, s.byokKey);
      const r = parseJson<any>(out);
      if (r?.category) return { ...local, category: r.category, intensity: r.intensity ?? local.intensity, imagery: r.imagery ?? local.imagery, source: 'ai' };
    }
  } catch { /* fall through to local */ }
  return { ...local, source: 'local' };
}

/** (c) Echo：对一条往日记录与今天心情的回响分（0..1）。本地回落用引擎近似。 */
export async function echoScore(today: string, past: string): Promise<number> {
  const a = analyzeEmotion(today); const b = analyzeEmotion(past);
  let local = 0;
  if (a.category === b.category) local += 0.5;
  const shared = a.imagery.filter((w) => past.includes(w));
  local += Math.min(0.3, shared.length * 0.15);
  const sharedKw = a.matchedKeywords.filter((k) => past.includes(k));
  local += Math.min(0.2, sharedKw.length * 0.07);
  const s = loadAiSettings();
  try {
    if (aiMode(s) === 'proxy') {
      const r = await proxyPost('/api/echo', { today: today.slice(0, MAX_LEN), past: past.slice(0, MAX_LEN) }, s.proxyUrl);
      if (typeof r?.score === 'number') return r.score;
    }
  } catch { /* local */ }
  return Math.min(1, local);
}
