// ============================================================
// Resonance 本地引擎（升级版）
// 纯关键词命中 → 加权评分：关键词权重 + 否定处理 + 情绪强度
// + 意象亲和。无 AI 连接时作为默认引擎，有 AI 时作为兜底。
// 设计说明见 docs/AI-MATCHING.md
// ============================================================
import type { Category, DiaryEcho } from './mockData';

export type EmotionCategory = 'VOID' | 'BURNOUT' | 'SPARK' | 'CRUSH' | 'MAZE' | 'MIRROR';

export interface EmotionAnalysis {
  category: EmotionCategory;
  /** 0..1，最高分类别分数经 softmax 归一化后的置信度 */
  confidence: number;
  /** 每个类别的原始加权分 */
  scores: Record<EmotionCategory, number>;
  /** 0..1 情绪强度 */
  intensity: number;
  /** 命中的意象词（原文中出现的） */
  imagery: string[];
  /** 命中的关键词（用于解释） */
  matchedKeywords: string[];
  /** 是否出现否定式表达（如"不开心"） */
  hasNegation: boolean;
}

// 关键词权重：核心词 3，强信号 2，一般 1
const KEYWORD_WEIGHTS: Record<EmotionCategory, Record<string, number>> = {
  VOID: { 孤独: 3, 空虚: 3, 睡不着: 3, 失眠: 3, 难过: 3, 一个人: 2, 深夜: 2, 凌晨: 2, 哭: 2, 没人: 2, 失望: 2, 想家: 2, 伤心: 2, 发呆: 1, 晚安: 1, 安静: 1, 空荡: 2, 打烊: 1 },
  BURNOUT: { 加班: 3, 累: 2, 掏空: 3, 通宵: 3, 不想上班: 3, 老板: 2, ddl: 2, 催: 2, 烦: 2, 作业: 1, 考试: 1, 无语: 2, 撑: 1, 改方案: 2, 方案: 1, 会议: 1, 开会: 1 },
  SPARK: { 开心: 3, 快乐: 3, 治愈: 3, 哈哈: 2, 阳光: 2, 晚霞: 2, 好吃: 2, 笑: 1, 舒服: 2, 爽: 2, 放假: 2, 周末: 1, 猫: 1, 关东煮: 1, 热气: 1 },
  CRUSH: { 心动: 3, 暗恋: 3, 喜欢: 2, 想你: 3, 前任: 3, 分手: 3, 思念: 3, 表白: 3, 偷偷笑: 2, 冰美式: 1, 他: 1, 她: 1, 爱: 1 },
  MAZE: { 迷茫: 3, 未来: 2, 焦虑: 3, 意义: 2, 选择: 2, 怎么办: 3, 找工作: 2, 毕业: 1, 压力: 2, 活着: 1, 钱: 1, 房子: 1 },
  MIRROR: { 突然觉得: 1, 发呆: 1, 路上: 1, 窗: 1, 雨: 1, 地铁: 1, 便利店: 1, 回家: 1, 今天: 0.5 },
};

const NEGATIONS = ['不', '没', '别', '无', '非', '未'];
const INTENSITY_WORDS: Record<string, number> = {
  整夜: 0.25, 一整: 0.15, 喘不过气: 0.3, 崩溃: 0.3, 特别: 0.1, 太: 0.08, 很: 0.05, 哭: 0.15, 完全: 0.15, 彻底: 0.15, 疯狂: 0.2,
};

/** 意象词库：词 → 意象标签（用于亲和计算与解释） */
export const IMAGERY_LEXICON: Record<string, string> = {
  末班车: '末班车', 地铁: '空荡的地铁', 便利店: '便利店的灯', 关东煮: '便利店关东煮', 雨: '雨夜', 下雨: '雨夜',
  冰美式: '桌角的冰美式', 月亮: '月亮', 晚霞: '晚霞', 猫: '凌晨的猫', 海: '海边', 雪: '初雪',
  路灯: '路灯', 天台: '天台的风', 耳机: '耳机里的歌', 被子: '晒过的被子', 热可可: '热可可', 窗: '结雾的窗',
};

const CATEGORIES = Object.keys(KEYWORD_WEIGHTS) as EmotionCategory[];

function isNegated(text: string, idx: number): boolean {
  const before = text.slice(Math.max(0, idx - 2), idx);
  return NEGATIONS.some((n) => before.endsWith(n) || before.includes(n + '是'));
}

export function analyzeEmotion(raw: string): EmotionAnalysis {
  const text = raw.toLowerCase();
  const scores = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<EmotionCategory, number>;
  const matched: string[] = [];
  let hasNegation = false;

  for (const cat of CATEGORIES) {
    for (const [kw, weight] of Object.entries(KEYWORD_WEIGHTS[cat])) {
      let from = 0;
      for (;;) {
        const idx = text.indexOf(kw.toLowerCase(), from);
        if (idx === -1) break;
        if (isNegated(text, idx)) {
          hasNegation = true;
          scores[cat] -= weight * 0.9; // 否定：反向计分，如"不开心"不再算 SPARK
          // 否定积极情绪时，轻微加到 VOID
          if (cat === 'SPARK') scores.VOID += weight * 0.5;
        } else {
          scores[cat] += weight;
          if (!matched.includes(kw)) matched.push(kw);
        }
        from = idx + kw.length;
      }
    }
  }

  // softmax 置信度
  const max = Math.max(...CATEGORIES.map((c) => scores[c]));
  const exps = CATEGORIES.map((c) => Math.exp(scores[c] - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  let category: EmotionCategory = 'MIRROR';
  let confidence = 0;
  CATEGORIES.forEach((c, i) => {
    const p = exps[i] / sum;
    if (scores[c] === max && p > confidence) { category = c; confidence = p; }
  });
  if (max <= 0) { category = 'MIRROR'; confidence = 0.34; }

  let intensity = 0.25 + Math.min(0.45, max * 0.06);
  for (const [w, v] of Object.entries(INTENSITY_WORDS)) if (text.includes(w)) intensity += v;
  intensity = Math.max(0.05, Math.min(1, intensity));

  const imagery = Object.keys(IMAGERY_LEXICON).filter((w) => text.includes(w));
  return { category, confidence, scores, intensity, imagery, matchedKeywords: matched, hasNegation };
}

// 负面类别与互补（正向）类别
export const NEGATIVE: EmotionCategory[] = ['VOID', 'BURNOUT', 'MAZE'];
const COMPLEMENT: Partial<Record<string, string[]>> = {
  VOID: ['SPARK', 'MIRROR', 'GROWTH', 'DAILY', 'SOCIAL'],
  BURNOUT: ['SPARK', 'MIRROR', 'GROWTH', 'DAILY'],
  MAZE: ['MIRROR', 'GROWTH', 'SPARK'],
  SPARK: ['MIRROR', 'VOID'],
  CRUSH: ['MIRROR', 'SPARK'],
  MIRROR: ['SPARK', 'DAILY'],
};

export interface CardScore { score: number; percent: number; sharedImagery: string[]; sameCategory: boolean; complementary: boolean; }

/** 给一张预置卡片打分：类别同频 + 触发词重叠 + 意象亲和 + 强度接近 */
export function scoreCard(analysis: EmotionAnalysis, card: DiaryEcho): CardScore {
  const cardCat = card.category as string;
  const sameCategory = cardCat === analysis.category;
  const complementary = (COMPLEMENT[analysis.category] || []).includes(cardCat);
  let score = 0;
  if (sameCategory) score += 46;
  else if (complementary) score += 26;

  const text = ''; // triggers 是卡片的触发词
  void text;
  let triggerHits = 0;
  for (const t of card.triggers || []) {
    if (analysis.matchedKeywords.some((k) => k.includes(t) || t.includes(k))) triggerHits++;
  }
  score += Math.min(24, triggerHits * 8);

  const sharedImagery = analysis.imagery.filter((w) => card.visualTag.includes(IMAGERY_LEXICON[w].slice(0, 2)) || card.processedContent.includes(w) || card.visualTag.includes(w));
  score += Math.min(18, sharedImagery.length * 9);

  // 卡片文本若含用户关键词，视为语义接近
  const contentHits = analysis.matchedKeywords.filter((k) => card.processedContent.includes(k)).length;
  score += Math.min(12, contentHits * 4);

  const percent = Math.max(31, Math.min(99, Math.round(score + analysis.confidence * 8)));
  return { score, percent, sharedImagery, sameCategory, complementary };
}

export function explainResonance(analysis: EmotionAnalysis, card: DiaryEcho, s: CardScore): string {
  if (s.sharedImagery.length > 0) return `因为你们都提到了「${s.sharedImagery[0]}」`;
  if (s.sameCategory) {
    const label: Record<EmotionCategory, string> = { VOID: '同一种深夜的空', BURNOUT: '同一种被掏空的累', SPARK: '同一种藏不住的开心', CRUSH: '同一种小心翼翼的心动', MAZE: '同一种站在路口的迷茫', MIRROR: '同一种平静的日常' };
    return label[analysis.category];
  }
  if (s.complementary) return '心情不太一样，但可能刚好能陪你一会儿';
  return '有点像，又说不上来哪儿像';
}

/** 今夜频率：按日期确定性轮换的每日提示（大白话，带具体钩子，不抒情） */
export const DAILY_PROMPTS = [
  '今天有没有哪一瞬间，你想找个人说一句，但最后没说？',
  '晚饭吃的什么？一个人吃的，还是有人陪？',
  '今天出门，路上有没有什么跟平时不一样的？',
  '今天谁让你有点不爽？说出来，不用说得好听。',
  '下班路上，你脑子里一直在转的那件事是什么？',
  '今天有没有一小会儿，你觉得还挺好的？哪一会儿？',
  '手机相册里今天最新那张照片，是什么？',
];
export function todayPrompt(date = new Date()): string {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return DAILY_PROMPTS[day % DAILY_PROMPTS.length];
}

/** 连续记录天数（按本地日期，含今天或昨天起算） */
export function computeStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const set = new Set(dates);
  const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  let cursor = new Date();
  if (!set.has(fmt(cursor))) { cursor.setDate(cursor.getDate() - 1); if (!set.has(fmt(cursor))) return 0; }
  let streak = 0;
  while (set.has(fmt(cursor))) { streak++; cursor.setDate(cursor.getDate() - 1); }
  return streak;
}
