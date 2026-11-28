export type EntryType = 'text' | 'photo' | 'ai_chat' | 'friend_chat';

export interface DiaryEntry {
  id: string;
  content: string;
  type: EntryType;
  timestamp: number;
  date: string; // YYYY-MM-DD
  isPrivate?: boolean; // Private mode entries
  metadata?: {
    imageUrl?: string;
    chatHistory?: { role: 'user' | 'ai' | 'friend'; content: string }[];
    friendName?: string;
  };
}

export interface EchoMatch {
  originalEntryId: string;
  matchedEntry: DiaryEntry;
  summary: string; // Reflective summary shown on card
  reason: string;
  isComplementary?: boolean; // 新增：是否能量互补
  score?: number; // 回响分 0..1
}

export interface ResonanceMatch {
  id: string;
  originalEntryId: string;
  visualTag: string;
  processedContent: string;
  moodColor: string;
  timestamp: string;
  isReencounter?: boolean;
  isComplementary?: boolean; // 新增：是否能量互补
  resonancePercent?: number; // 共振度 0-99（本地引擎或 AI 评分）
  reason?: string; // 为什么同频（一句解释）
  category?: string;
}
