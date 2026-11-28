import React, { useState } from 'react';
import { useDiaryStore } from '../store/useDiaryStore';
import { Send, MessageCircle, Lock, Users, User } from 'lucide-react';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { AIChatModal } from './AIChatModal';
import { AiSettingsModal } from './AiSettingsModal';
import { todayPrompt, computeStreak } from '../lib/engine';
import { aiStatusLabel, prism } from '../lib/ai/client';
import { Sparkles, Settings2, Flame, BookMarked } from 'lucide-react';

export const NowPage: React.FC = () => {
  const [content, setContent] = useState('');
  const [isAIChatOpen, setIsAIChatOpen] = useState(false);
  const [isPrivateMode, setIsPrivateMode] = useState(false);
  const entries = useDiaryStore((state) => state.entries);
  const addEntry = useDiaryStore((state) => state.addEntry);
  const collectedImagery = useDiaryStore((state) => state.collectedImagery);
  const [isAiSettingsOpen, setIsAiSettingsOpen] = useState(false);
  const [prismResult, setPrismResult] = useState<{ scene: string; imagery: string } | null>(null);
  const [prismState, setPrismState] = useState<'idle' | 'loading' | 'failed'>('idle');
  const [lastSubmitted, setLastSubmitted] = useState('');
  const streak = computeStreak(entries.map((e) => e.date));
  const runPrism = (text: string) => {
    // 仅在 AI 已连接（代理/BYOK）时调用；本地模式不假装转译，匹配卡本身即本地引擎结果
    if (aiStatusLabel() === '本地引擎') return;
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

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Mode Toggle Header */}
      <div className="px-6 pt-6 pb-4 shrink-0">
        {/* Tagline */}
        <div className="flex items-center justify-between mb-3">
          <p className="font-serif text-lg tracking-wide text-stone-800">Resonance <span className="text-[#a97e1f] text-sm">Re: 重逢</span></p>
          <button type="button" onClick={() => setIsAiSettingsOpen(true)} className="flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-full border border-stone-900/10 text-stone-500 hover:border-[#d9a441]/60" aria-label="AI 连接设置">
            <Settings2 size={12} /> {aiStatusLabel()}
          </button>
        </div>
        <p className="text-center text-stone-500 text-sm mb-4 transition-all duration-500">
          {isPrivateMode ? '让秘密永远回响在心底' : '感受共振，听见回响'}
        </p>
        {/* 今夜频率：每日提示 + 连续记录 */}
        <div className="mb-4 glass glass-gold rounded-[24px] px-4 py-3 flex items-start gap-3">
          <Sparkles size={16} className="text-[#c99327] shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-[10px] tracking-[0.25em] text-[#a97e1f] mb-1">今夜频率</p>
            <p className="text-sm text-stone-700 font-serif">{todayPrompt()}</p>
          </div>
          {streak > 0 && <span className="flex items-center gap-1 text-[11px] text-orange-500 shrink-0"><Flame size={12} /> 连续 {streak} 天</span>}
        </div>
        
        {/* Toggle Switch */}
        <div className="flex justify-center">
          <div className="relative bg-stone-900/[0.06] border border-white/60 shadow-[inset_0_1px_3px_rgba(93,74,47,0.08)] rounded-full p-1 flex items-center w-[100px] h-[40px]">
            {/* Sliding Background */}
            <div 
              className={`absolute w-[44px] h-[32px] bg-[#f5c86b] rounded-full shadow-sm transition-all duration-300 ease-out ${
                isPrivateMode ? 'translate-x-[50px]' : 'translate-x-0'
              }`}
            />
            
            {/* Left Button - Social Mode */}
            <button
              onClick={() => setIsPrivateMode(false)}
              className={`relative z-10 w-[44px] h-[32px] flex items-center justify-center rounded-full transition-colors duration-300 ${
                !isPrivateMode ? 'text-[#4a3505]' : 'text-stone-400'
              }`}
            >
              <Users size={18} />
            </button>
            
            {/* Right Button - Private Mode */}
            <button
              onClick={() => setIsPrivateMode(true)}
              className={`relative z-10 w-[44px] h-[32px] flex items-center justify-center rounded-full transition-colors duration-300 ${
                isPrivateMode ? 'text-[#4a3505]' : 'text-stone-400'
              }`}
            >
              <User size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Centered Input Area */}
      <div className="flex-1 flex flex-col justify-center px-6 pb-4 shrink-0">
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
              placeholder="此刻，你在想什么..." maxLength={500}
              className="w-full min-h-[100px] resize-none bg-transparent border-none focus:ring-0 text-stone-800 placeholder-stone-400 text-lg leading-relaxed font-serif"
            />
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-stone-900/[0.07]">
              <div className="flex items-center gap-1">
                {/* AI Chat Button - Icon Only */}
                <button
                  type="button"
                  onClick={() => setIsAIChatOpen(true)}
                  className="p-2.5 text-stone-400 hover:text-[#a97e1f] transition-colors rounded-full hover:bg-stone-900/5"
                  aria-label="与AI对话"
                >
                  <MessageCircle size={20} />
                </button>
              </div>
              
              <span className="text-[10px] text-stone-400 mr-1">{content.length}/500</span>
              {/* Submit Button - Icon Only */}
              <button
                type="submit"
                disabled={!content.trim()}
                className="p-2.5 bg-[#f0bd55] text-[#4a3505] rounded-full hover:bg-[#f5c86b] disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                aria-label="记录"
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Today's Entries */}
      <div className="overflow-y-auto px-6 pb-6 flex-1">
        {entries.length > 0 && (
          <div className="space-y-3">
            {entries.map((entry) => (
              <div 
                key={entry.id} 
                className="p-4 glass rounded-[24px] float-in"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-stone-800 leading-relaxed whitespace-pre-wrap flex-1">
                    {entry.content}
                  </p>
                  {entry.isPrivate && (
                    <Lock size={14} className="text-stone-400 shrink-0 mt-1" />
                  )}
                </div>
                {entry.type === 'ai_chat' && (
                  <div className="flex items-center gap-1.5 text-[#a97e1f] text-xs mt-2">
                    <MessageCircle size={12} />
                    <span>AI对话</span>
                  </div>
                )}
                <p className="text-stone-400 text-xs mt-2">
                  {format(entry.timestamp, 'HH:mm', { locale: zhCN })}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {prismState === 'loading' && (
        <div className="px-6 pb-4 shrink-0"><p className="text-xs text-stone-500 animate-pulse">AI 棱镜正在转译你的心情…</p></div>
      )}
      {prismState === 'failed' && (
        <div className="px-6 pb-4 shrink-0">
          <div className="rounded-2xl border border-stone-900/10 bg-white/60 p-3.5 flex items-center justify-between gap-3 float-in">
            <p className="text-xs text-stone-500">AI 调用失败，已用本地引擎完成匹配。</p>
            <button type="button" onClick={() => runPrism(lastSubmitted)} className="text-xs text-[#a97e1f] shrink-0 underline underline-offset-4">重试转译</button>
          </div>
        </div>
      )}
      {prismResult && (
        <div className="px-6 pb-4 shrink-0">
          <div className="glass glass-gold rounded-[24px] p-4 float-in">
            <p className="text-[10px] tracking-[0.25em] text-[#a97e1f] mb-2">AI 棱镜 · {prismResult.imagery}</p>
            <p className="text-sm text-stone-700 leading-relaxed font-serif">{prismResult.scene}</p>
          </div>
        </div>
      )}
      {collectedImagery.length > 0 && (
        <div className="px-6 pb-6 shrink-0">
          <p className="flex items-center gap-1.5 text-[11px] tracking-[0.2em] text-stone-500 mb-2"><BookMarked size={12} /> 收藏的意象 · 意象册</p>
          <div className="flex flex-wrap gap-2">
            {collectedImagery.map((tag) => (
              <span key={tag} className="text-xs px-3 py-1.5 rounded-full border border-[#d9a441]/50 text-[#a97e1f] bg-[#f5c86b]/15 font-serif">{tag}</span>
            ))}
          </div>
        </div>
      )}
      {/* AI Chat Modal */}
      {isAIChatOpen && <AIChatModal onClose={() => setIsAIChatOpen(false)} isPrivateMode={isPrivateMode} />}
      {isAiSettingsOpen && <AiSettingsModal onClose={() => setIsAiSettingsOpen(false)} />}
    </div>
  );
};
