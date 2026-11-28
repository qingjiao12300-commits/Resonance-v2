import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { analyzeEmotion, scoreCard, explainResonance, NEGATIVE, type EmotionAnalysis } from '../lib/engine';
import { ALL_ENTRIES } from '../lib/mockData';
import { DiaryEntry, EchoMatch, ResonanceMatch } from '../types/diary';
import { 
  USER_K_ENTRIES, 
  EMOTION_POOLS,
  DiaryEcho,
  Category
} from '../lib/mockData';

interface DiaryState {
  entries: DiaryEntry[];
  echoMatches: EchoMatch[];
  resonanceMatches: ResonanceMatch[];
  resonanceFeed: ResonanceMatch[];
  echoFeed: EchoMatch[]; // Dynamic echo feed based on input
  collectedImagery: string[]; // 收藏的意象（意象册）
  emotionHistory: { date: string; category: string }[]; // 用于宿命重逢判定
  hasMetFateUser: boolean;
  lastAnalysis: EmotionAnalysis | null;
  addEntry: (entry: Omit<DiaryEntry, 'id' | 'timestamp' | 'date'>) => void;
  findMatches: (entryId: string, content: string) => void;
  toggleCollect: (tag: string) => void;
  clearAllData: () => void;
}

// ============================================================
// ECHO MOCK DATA: "Past Self" Diary Entries
// These simulate entries the user wrote in the past
// ============================================================

const MOCK_PAST_ENTRIES: DiaryEntry[] = [
  // 工作/压力相关
  { id: 'past-work-1', content: '今天加班到很晚，感觉身体被掏空了。但想想信用卡账单，只能继续撑着。', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 180, date: '2025-07-20' },
  { id: 'past-work-2', content: '老板又改需求了，第四次了。我笑着说没问题，心里已经在默念滚出地球。', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 90, date: '2025-10-18' },
  { id: 'past-work-3', content: '开会的时候走神了，在想如果中彩票就辞职。清醒过来发现老板在看我。', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 45, date: '2025-12-03' },
  
  // 孤独/情绪低落
  { id: 'past-lonely-1', content: '周末一个人在家待了两天，只有外卖小哥问我"您好"。我回复得特别认真。', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 120, date: '2025-09-19' },
  { id: 'past-lonely-2', content: '翻了一晚上朋友圈，发现大家都在过自己的生活。关掉手机，发呆到天亮。', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 60, date: '2025-11-18' },
  { id: 'past-lonely-3', content: '今天生日，没告诉任何人。买了一块小蛋糕，对着蜡烛许愿，然后一个人吃完了。', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 200, date: '2025-07-01' },
  
  // 开心/治愈时刻
  { id: 'past-happy-1', content: '路边摊的煎饼果子太好吃了！老板还多给了我一个蛋。今天运气不错。', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 30, date: '2025-12-17' },
  { id: 'past-happy-2', content: '下班路上看到超美的晚霞，站在天桥上拍了好多照片。这种时刻，活着真好。', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 75, date: '2025-11-03' },
  { id: 'past-happy-3', content: '今天猫主动跳到我腿上睡觉了，一动不敢动看了两集剧。被需要的感觉真好。', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 15, date: '2026-01-02' },
  
  // 迷茫/思考
  { id: 'past-maze-1', content: '不知道自己到底想要什么。工资够花，工作不喜欢，感情空白。就这样吗？', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 150, date: '2025-08-20' },
  { id: 'past-maze-2', content: '同龄人都结婚了，我还在纠结要不要换工作。时间过得太快，我跟不上。', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 100, date: '2025-10-09' },
  { id: 'past-maze-3', content: '刷到一个视频说"30岁前要想清楚自己要什么"，我都快30了还是一团浆糊。', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 40, date: '2025-12-08' },
  
  // 感情相关
  { id: 'past-crush-1', content: '他今天多看了我一眼，我愣是分析了一整天。下班路上还在傻笑。', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 220, date: '2025-06-11' },
  { id: 'past-crush-2', content: '删掉了前任的所有聊天记录，留下的只有那个还没送出去的礼物。算了，扔了吧。', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 130, date: '2025-09-09' },
  { id: 'past-crush-3', content: '朋友问我"你还喜欢他吗"，我说"早就忘了"。但回家路上，还是绕到了我们以前常去的那条街。', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 50, date: '2025-11-28' },
  
  // 天气/日常
  { id: 'past-weather-1', content: '下雨了，没带伞。站在屋檐下发呆，看着雨滴落在水洼里，画出一圈一圈的涟漪。', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 85, date: '2025-10-24' },
  { id: 'past-weather-2', content: '今天阳光很好，把被子拿出去晒了。收回来的时候闻到了太阳的味道，心情突然好了起来。', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 25, date: '2025-12-23' },
  { id: 'past-weather-3', content: '冷得受不了，但不想开暖气。裹着毯子窝在沙发上，喝了三杯热可可。', type: 'text', timestamp: Date.now() - 1000 * 60 * 60 * 24 * 10, date: '2026-01-07' },
];

// Echo summaries: AI-processed reflections on past entries
const ECHO_SUMMARIES: Record<string, string> = {
  'past-work-1': '那时候你也在硬撑着',
  'past-work-2': '面对不合理的要求，你选择了隐忍',
  'past-work-3': '开会时走神的自己，其实在渴望逃离',
  'past-lonely-1': '那个只有外卖小哥打招呼的周末',
  'past-lonely-2': '刷完朋友圈后的那种空虚感',
  'past-lonely-3': '一个人过生日的勇气',
  'past-happy-1': '被一个小善意温暖到的瞬间',
  'past-happy-2': '那天的晚霞，和那个愿意停下来看的你',
  'past-happy-3': '被一只猫选中的幸福',
  'past-maze-1': '那时也在问自己：就这样吗',
  'past-maze-2': '和时间赛跑的焦虑',
  'past-maze-3': '对"想清楚"这件事的恐惧',
  'past-crush-1': '那时候的你，为一个眼神开心一整天',
  'past-crush-2': '决定放下的那个夜晚',
  'past-crush-3': '说着"忘了"却走到老地方的自己',
  'past-weather-1': '雨天屋檐下的发呆',
  'past-weather-2': '太阳味道带来的好心情',
  'past-weather-3': '冬天裹着毯子的小确幸',
};

// Keyword mapping for Echo matching
const ECHO_KEYWORDS: Record<string, string[]> = {
  'past-work-1': ['累', '加班', '撑', '身体', '钱', '账单', '掏空'],
  'past-work-2': ['老板', '需求', '改', '领导', '无语', '烦'],
  'past-work-3': ['开会', '走神', '辞职', '摸鱼', '不想上班'],
  'past-lonely-1': ['周末', '一个人', '在家', '外卖', '孤独'],
  'past-lonely-2': ['朋友圈', '发呆', '空虚', '夜', '深夜', '睡不着'],
  'past-lonely-3': ['生日', '没人', '一个人', '蛋糕'],
  'past-happy-1': ['好吃', '吃', '美食', '运气', '开心'],
  'past-happy-2': ['晚霞', '下班', '天气', '拍照', '活着', '好看'],
  'past-happy-3': ['猫', '治愈', '温暖', '舒服', '幸福'],
  'past-maze-1': ['不知道', '想要', '迷茫', '工作', '感情'],
  'past-maze-2': ['结婚', '同龄人', '时间', '换工作', '焦虑'],
  'past-maze-3': ['30', '想清楚', '未来', '计划', '怎么办'],
  'past-crush-1': ['喜欢', '他', '她', '暗恋', '心动', '傻笑'],
  'past-crush-2': ['前任', '删掉', '忘记', '放下', '分手'],
  'past-crush-3': ['忘了', '还是', '爱', '思念', '想你'],
  'past-weather-1': ['雨', '下雨', '没带伞', '湿', '发呆'],
  'past-weather-2': ['阳光', '太阳', '晴天', '好天气', '被子'],
  'past-weather-3': ['冷', '冬天', '暖', '热可可', '毯子'],
};

const toResonanceMatch = (echo: DiaryEcho, originalEntryId: string, isComplementary: boolean): ResonanceMatch => ({
  id: echo.id,
  originalEntryId,
  visualTag: echo.visualTag,
  processedContent: echo.processedContent,
  moodColor: echo.moodColor,
  timestamp: '',
  isReencounter: echo.isReencounter,
  isComplementary,
});

const shuffleArray = <T>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// Energy Complementarity Logic
const checkComplementary = (userCat: Category, cardCat: Category): boolean => {
  if (cardCat === 'SCRIPT') return true; // Demo script is always complementary
  
  // Negative states complemented by positive/reflective states
  const negativeStates: Category[] = ['VOID', 'BURNOUT', 'MAZE'];
  const positiveStates: Category[] = ['SPARK', 'MIRROR', 'GROWTH', 'DAILY', 'SOCIAL'];
  
  if (negativeStates.includes(userCat) && positiveStates.includes(cardCat)) return true;
  
  // Positive states complemented by deep reflection or shared vulnerability
  if (userCat === 'SPARK' && (cardCat === 'VOID' || cardCat === 'BURNOUT')) return true;
  
  return false;
};

// Find matching echo entries: 引擎评分（同类别 + 意象重叠 + 关键词 + 时间）
const findMatchingEchoes = (content: string, entryId: string, analysis: EmotionAnalysis, ownPast: DiaryEntry[]): EchoMatch[] => {
  const pool: DiaryEntry[] = [...ownPast, ...MOCK_PAST_ENTRIES];
  const scored = pool.map((entry) => {
    const past = analyzeEmotion(entry.content);
    let score = 0;
    if (past.category === analysis.category) score += 0.42;
    const sharedImagery = analysis.imagery.filter((w) => entry.content.includes(w));
    score += Math.min(0.3, sharedImagery.length * 0.15);
    const kw = ECHO_KEYWORDS[entry.id] || past.matchedKeywords;
    const hits = kw.filter((k) => content.includes(k)).length;
    score += Math.min(0.28, hits * 0.09);
    const ageDays = Math.max(0, (Date.now() - entry.timestamp) / 86400000);
    score += Math.max(0, 0.08 - ageDays * 0.0004); // 越久远的回响略降权，但不消失
    const reason = sharedImagery.length > 0
      ? `因为你们都提到了「${sharedImagery[0]}」`
      : past.category === analysis.category
        ? '和今天同一种心情'
        : '频率轻轻碰了一下';
    return { entry, score, reason };
  }).filter((s) => s.score > 0.12).sort((a, b) => b.score - a.score);

  const top = scored.slice(0, 4);
  const chosen = top.length > 0 ? top : shuffleArray(pool).slice(0, 3).map((entry) => ({ entry, score: 0.1, reason: '随机回响' }));
  return chosen.map(({ entry, score, reason }) => {
    const isPastHappy = entry.id.includes('happy') || entry.id.includes('weather-2');
    return {
      originalEntryId: entryId,
      matchedEntry: entry,
      summary: ECHO_SUMMARIES[entry.id] || '曾经的你也有过类似的心情',
      reason,
      score: Math.round(score * 100) / 100,
      isComplementary: NEGATIVE.includes(analysis.category) && isPastHappy,
    };
  });
};

const INITIAL_FEED: ResonanceMatch[] = shuffleArray(EMOTION_POOLS.MIRROR).slice(0, 4).map(e => toResonanceMatch(e, 'init', false));
const INITIAL_ECHO_FEED: EchoMatch[] = shuffleArray(MOCK_PAST_ENTRIES).slice(0, 3).map(entry => ({
  originalEntryId: 'init',
  matchedEntry: entry,
  summary: ECHO_SUMMARIES[entry.id] || '曾经的你也有过类似的想法',
  reason: '初始回响',
  isComplementary: false,
}));

export const useDiaryStore = create<DiaryState>()(persist((set, get) => ({
  entries: [],
  echoMatches: [],
  resonanceMatches: [],
  resonanceFeed: INITIAL_FEED,
  echoFeed: INITIAL_ECHO_FEED,
  collectedImagery: [],
  emotionHistory: [],
  hasMetFateUser: typeof localStorage !== 'undefined' && localStorage.getItem('hasMetFateUser') === 'true',
  lastAnalysis: null,

  clearAllData: () => {
    set({ entries: [], echoMatches: [], resonanceMatches: [], resonanceFeed: INITIAL_FEED, echoFeed: INITIAL_ECHO_FEED, collectedImagery: [], emotionHistory: [], hasMetFateUser: false, lastAnalysis: null });
    try { localStorage.removeItem('resonance-diary-v2'); localStorage.removeItem('hasMetFateUser'); localStorage.removeItem('resonance-onboarded'); } catch { /* noop */ }
  },

  toggleCollect: (tag) => set((state) => ({
    collectedImagery: state.collectedImagery.includes(tag)
      ? state.collectedImagery.filter((t) => t !== tag)
      : [tag, ...state.collectedImagery].slice(0, 60),
  })),

  addEntry: (entryData) => {
    const now = new Date();
    const newEntry: DiaryEntry = {
      ...entryData,
      id: Math.random().toString(36).substring(7),
      timestamp: Date.now(),
      date: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
    };
    set((state) => ({ entries: [newEntry, ...state.entries] }));
    get().findMatches(newEntry.id, newEntry.content);
  },

  findMatches: (entryId, content) => {
    const analysis = analyzeEmotion(content);
    const userCategory = analysis.category;
    const state = get();
    const today = new Date().toISOString().split('T')[0];

    // ---- 宿命重逢（评分触发）：此前某一天出现过同类别且置信度足够的心情，今天再次出现
    const pastSame = state.emotionHistory.some((h) => h.date !== today && h.category === userCategory);
    const fateFromScorer = pastSame && analysis.confidence >= 0.34;

    // ---- SCRIPT 保证首跑体验（原有脚本弧保留）
    const isTiredMatch = USER_K_ENTRIES.entryA.triggers.some(t => content.includes(t));
    const isRainMatch = USER_K_ENTRIES.entryB.triggers.some(t => content.includes(t));

    // ---- 全库排序（168 张卡按引擎分排序，不再首命中/随机）
    const ranked = ALL_ENTRIES
      .filter((c) => c.category !== 'SCRIPT')
      .map((card) => ({ card, s: scoreCard(analysis, card) }))
      .sort((a, b) => b.s.score - a.s.score);
    const mirror = ranked.filter((r) => r.s.sameCategory).slice(0, 2);
    const complementary = ranked.filter((r) => r.s.complementary && !mirror.includes(r)).slice(0, 3);
    let picked = [...mirror, ...complementary];
    if (picked.length < 5) picked = [...picked, ...ranked.filter((r) => !picked.includes(r)).slice(0, 5 - picked.length)];

    let newFeed: ResonanceMatch[] = picked.map(({ card, s }) => ({
      ...toResonanceMatch(card, entryId, s.complementary),
      resonancePercent: s.percent,
      reason: explainResonance(analysis, card, s),
      category: card.category,
    }));

    if (isRainMatch && state.hasMetFateUser) {
      const golden = { ...toResonanceMatch(USER_K_ENTRIES.entryB, entryId, true), resonancePercent: 99, reason: '几天前你们在同一个频率上，今天又遇见了', category: 'SCRIPT' };
      newFeed = [golden, ...newFeed.slice(0, 4)];
    } else if (isTiredMatch && !state.hasMetFateUser) {
      const a = { ...toResonanceMatch(USER_K_ENTRIES.entryA, entryId, true), resonancePercent: 96, reason: explainResonance(analysis, USER_K_ENTRIES.entryA, scoreCard(analysis, USER_K_ENTRIES.entryA)), category: 'SCRIPT' };
      newFeed = [newFeed[0], a, ...newFeed.slice(1, 4)].filter(Boolean) as ResonanceMatch[];
      set({ hasMetFateUser: true });
      try { localStorage.setItem('hasMetFateUser', 'true'); } catch { /* noop */ }
    } else if (fateFromScorer && newFeed.length > 0) {
      // 评分触发的宿命重逢：把最高分同频卡点亮为金色重逢
      newFeed = newFeed.map((m, i) => i === 0 ? { ...m, isReencounter: true, reason: '几天前你也是这种心情——这是你们的第二次同频' } : m);
    }

    const ownPast = state.entries.filter((e) => e.id !== entryId);
    const newEchoFeed = findMatchingEchoes(content, entryId, analysis, ownPast);

    set((s2) => ({
      echoMatches: [...newEchoFeed, ...s2.echoMatches],
      resonanceMatches: [...newFeed, ...s2.resonanceMatches],
      resonanceFeed: newFeed,
      echoFeed: newEchoFeed,
      lastAnalysis: analysis,
      emotionHistory: [...s2.emotionHistory.filter((h) => !(h.date === today && h.category === userCategory)), { date: today, category: userCategory }].slice(-90),
    }));
  },
}), {
  name: 'resonance-diary-v2',
  partialize: (s) => ({
    entries: s.entries, collectedImagery: s.collectedImagery, emotionHistory: s.emotionHistory,
    hasMetFateUser: s.hasMetFateUser, resonanceFeed: s.resonanceFeed, echoFeed: s.echoFeed,
    resonanceMatches: s.resonanceMatches, echoMatches: s.echoMatches,
  }) as DiaryState,
}));

export { MOCK_PAST_ENTRIES, ECHO_SUMMARIES };
