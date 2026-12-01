import React, { useState } from 'react';
import { useDiaryStore } from '../store/useDiaryStore';
import { Send, MessageCircle, Lock, Users, User, Settings2, Flame, Moon, X } from 'lucide-react';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { AIChatModal } from './AIChatModal';
import { AiSettingsModal } from './AiSettingsModal';
import { todayPrompt, computeStreak } from '../lib/engine';
import { aiMode, prism } from '../lib/ai/client';
import type { DiaryEntry } from '../types/diary';

// 空状态下的意象小片：点一下把开头填进输入框，省得对着空白发呆
const STARTER_CHIPS: { tag: string; starter: string }[] = [
  { tag: '末班车', starter: '赶上了末班车，车厢里没几个人。' },
  { tag: '便利店的灯', starter: '刚路过便利店，灯还亮着，进去逛了一圈。' },
  { tag: '凉透的水', starter: '桌上那杯水又凉透了，一口没喝。' },
];

export const NowPage: React.FC = () => {
  const [content, setContent] = useState('');
  const [isAIChatOpen, setIsAIChatOpen] = useState(false);
  const [isPrivateMode, setIsPrivateMode] = useState(false);
  const entries = useDiaryStore((state) => state.entries);
  const addEntry = useDiaryStore((state) => state.addEntry);
  const collectedImagery = useDiaryStore((state) => state.collectedImagery);
  const [isAiSettingsOpen, setIsAiSettingsOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<DiaryEntry | null>(null);
  const [prismResult, setPrismResult] = useState<{ scene: string; imagery: string } | null>(null);
  const [prismState, setPrismState] = useState<'idle' | 'loading' | 'failed'>('idle');
  const [lastSubmitted, setLastSubmitted] = useState('');
  const streak = computeStreak(entries.map((e) => e.date));
  const runPrism = (text: string) => {
    // 只有连了增强模式才真的调用改写；没连就不假装，匹配照常走基础办法
    if (aiMode() === 'local') return;
    setPrismState('loading');
    prism(text).then((r) => { if (r) { setPrismResult(r); setPrismState('idle'); } else setPrismState('failed'); }).catch(() => setPrismState('failed'));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    addEntry({
      content,
      type: 'text',
      isPrivate: isPrivateMode,
    });
    const submitted = content;
    setContent('');
    setPrismResult(null);
    setLastSubmitted(submitted);
    runPrism(submitted);
  };

  const gotoTab = (tab: 'resonance' | 'echo') => {
    setSelectedEntry(null);
    window.dispatchEvent(new CustomEvent('resonance:goto-tab', { detail: tab }));
  };

  return (
    <div className="h-full overflow-y-auto">
      {/* Header：标题 + 一个不起眼的设置入口（模式状态只在设置里说） */}
      <div className="px-6 pt-6 pb-4">
        <div className="flex items-center justify-between mb-4">
          <p className="font-serif text-lg tracking-wide text-stone-800">Resonance <span className="text-[#a97e1f] text-sm">Re: 重逢</span></p>
          <button type="button" onClick={() => setIsAiSettingsOpen(true)} className="p-2 text-stone-400 hover:text-stone-600 transition-colors" aria-label="设置">
            <Settings2 size={17} />
          </button>
        </div>

        {/* 今夜频率：月亮图标 + 大白话问题，普通玻璃，不用金色 */}
        <div className="mb-4 glass rounded-[24px] px-4 py-3 flex items-start gap-3">
          <Moon size={16} className="text-stone-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-[10px] tracking-[0.25em] text-stone-400 mb-1">今夜频率</p>
            <p className="text-[15px] text-stone-700 leading-relaxed">{todayPrompt()}</p>
          </div>
          {streak > 0 && <span className="flex items-center gap-1 text-[11px] text-stone-500 shrink-0 mt-0.5"><Flame size={12} className="text-orange-400" /> 连写 {streak} 天</span>}
        </div>

        {/* 社交 / 私密开关：带文字，第一次用也看得懂 */}
        <div className="flex flex-col items-center">
          <div className="relative bg-stone-900/[0.06] border border-white/60 shadow-[inset_0_1px_3px_rgba(93,74,47,0.08)] rounded-full p-1 flex items-center w-[176px] h-[40px]">
            <div
              className={`absolute w-[84px] h-[32px] bg-white rounded-full shadow-sm transition-all duration-300 ease-out ${
                isPrivateMode ? 'translate-x-[84px]' : 'translate-x-0'
              }`}
            />
            <button
              onClick={() => setIsPrivateMode(false)}
              className={`relative z-10 w-[84px] h-[32px] flex items-center justify-center gap-1.5 rounded-full text-xs transition-colors duration-300 ${
                !isPrivateMode ? 'text-stone-800 font-medium' : 'text-stone-400'
              }`}
            >
              <Users size={14} /> 社交
            </button>
            <button
              onClick={() => setIsPrivateMode(true)}
              className={`relative z-10 w-[84px] h-[32px] flex items-center justify-center gap-1.5 rounded-full text-xs transition-colors duration-300 ${
                isPrivateMode ? 'text-stone-800 font-medium' : 'text-stone-400'
              }`}
            >
              <User size={14} /> 私密
            </button>
          </div>
          <p className="text-[11px] text-stone-400 mt-2">
            {isPrivateMode ? '私密：这条只有你自己能看到' : '社交：写完会去「共振」里找感觉像的人'}
          </p>
        </div>
      </div>

      {/* 写字的地方 */}
      <div className="px-6">
        <form onSubmit={handleSubmit} className="w-full">
          <div className="glass rounded-[28px] p-4">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e as any);
                }
              }}
              placeholder="现在在想什么？随便写，写错字也没事。" maxLength={500}
              className="w-full min-h-[100px] resize-none bg-transparent border-none focus:ring-0 text-stone-800 placeholder-stone-400 text-lg leading-relaxed font-serif"
            />
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-stone-900/[0.07]">
              <button
                type="button"
                onClick={() => setIsAIChatOpen(true)}
                className="p-2.5 text-stone-400 hover:text-stone-600 transition-colors rounded-full hover:bg-stone-900/5"
                aria-label="随便聊聊"
              >
                <MessageCircle size={20} />
              </button>

              <div className="flex items-center gap-2">
                {content.length > 450 && (
                  <span className="text-[11px] text-stone-400">还能写 {500 - content.length} 字</span>
                )}
                <button
                  type="submit"
                  disabled={!content.trim()}
                  className="p-2.5 bg-[#f0bd55] text-[#4a3505] rounded-full hover:bg-[#f5c86b] disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                  aria-label="记下来"
                >
                  <Send size={18} />
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* 改写结果 / 状态：只在连了增强模式时出现，用大白话说 */}
      {prismState === 'loading' && (
        <div className="px-6 mt-4"><p className="text-xs text-stone-500 animate-pulse">稍等一下，正在帮你换一种说法…</p></div>
      )}
      {prismState === 'failed' && (
        <div className="px-6 mt-4">
          <div className="rounded-2xl border border-stone-900/10 bg-white/60 p-3.5 flex items-center justify-between gap-3 float-in">
            <p className="text-xs text-stone-500">刚才没连上。别担心，已经先帮你配好了，去「共振」就能看。</p>
            <button type="button" onClick={() => runPrism(lastSubmitted)} className="text-xs text-stone-700 shrink-0 underline underline-offset-4">再试一次</button>
          </div>
        </div>
      )}
      {prismResult && (
        <div className="px-6 mt-4">
          <div className="glass rounded-[24px] p-4 float-in">
            <p className="font-serif text-base text-stone-800 mb-1.5">{prismResult.imagery}</p>
            <p className="text-sm text-stone-600 leading-relaxed font-serif">{prismResult.scene}</p>
          </div>
        </div>
      )}

      {/* 最近写的 / 空状态：把下半屏填上，不留空 */}
      <div className="px-6 mt-6 pb-6">
        {entries.length > 0 ? (
          <>
            <p className="text-[11px] tracking-[0.2em] text-stone-400 mb-2.5">最近写的</p>
            <div className="space-y-3">
              {entries.map((entry) => (
                <button
                  type="button"
                  key={entry.id}
                  onClick={() => setSelectedEntry(entry)}
                  className="w-full text-left p-4 glass rounded-[24px] float-in press"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-stone-800 leading-relaxed whitespace-pre-wrap flex-1 line-clamp-3">
                      {entry.content}
                    </p>
                    {entry.isPrivate && (
                      <Lock size={14} className="text-stone-400 shrink-0 mt-1" />
                    )}
                  </div>
                  {entry.type === 'ai_chat' && (
                    <div className="flex items-center gap-1.5 text-stone-400 text-xs mt-2">
                      <MessageCircle size={12} />
                      <span>聊出来的</span>
                    </div>
                  )}
                  <p className="text-stone-400 text-xs mt-2">
                    {format(entry.timestamp, 'M月d日 HH:mm', { locale: zhCN })}
                  </p>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="rounded-[24px] border border-dashed border-stone-900/15 bg-white/40 p-4">
            <p className="text-sm text-stone-500 leading-relaxed">写第一条吧，不用想太多，写完去「共振」看看谁和你一样。</p>
            <p className="text-xs text-stone-400 mt-3 mb-2">不知道写什么？点一个开头：</p>
            <div className="flex flex-wrap gap-2">
              {STARTER_CHIPS.map((chip) => (
                <button
                  type="button"
                  key={chip.tag}
                  onClick={() => setContent(chip.starter)}
                  className="text-xs px-3 py-1.5 rounded-full border border-stone-900/10 bg-white/60 text-stone-600 press"
                >
                  {chip.tag}
                </button>
              ))}
            </div>
          </div>
        )}

        {collectedImagery.length > 0 && (
          <div className="mt-6">
            <p className="text-[11px] tracking-[0.2em] text-stone-400 mb-2">收起来的意象</p>
            <div className="flex flex-wrap gap-2">
              {collectedImagery.map((tag) => (
                <span key={tag} className="text-xs px-3 py-1.5 rounded-full border border-stone-900/10 text-stone-600 bg-white/50 font-serif">{tag}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 记录详情：点最近写的打开 */}
      {selectedEntry && (
        <div className="fixed inset-0 z-50 bg-[#4a4033]/35 backdrop-blur-sm flex items-end sm:items-center justify-center p-4" onClick={() => setSelectedEntry(null)}>
          <div className="w-full max-w-md glass rounded-[32px] p-6 float-in" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-stone-400">{format(selectedEntry.timestamp, 'yyyy年M月d日 HH:mm', { locale: zhCN })}{selectedEntry.isPrivate ? ' · 只有你能看' : ''}</p>
              <button onClick={() => setSelectedEntry(null)} className="text-stone-400 hover:text-stone-700 p-1" aria-label="关闭"><X size={18} /></button>
            </div>
            <p className="text-stone-800 leading-loose whitespace-pre-wrap font-serif">{selectedEntry.content}</p>
            <button onClick={() => gotoTab('resonance')} className="press mt-5 w-full py-3 rounded-full bg-stone-800 text-white text-sm font-medium">
              去「共振」看看
            </button>
          </div>
        </div>
      )}

      {isAIChatOpen && <AIChatModal onClose={() => setIsAIChatOpen(false)} />}
      {isAiSettingsOpen && <AiSettingsModal onClose={() => setIsAiSettingsOpen(false)} />}
    </div>
  );
};
