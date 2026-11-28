import React, { useState } from 'react';
import { X, KeyRound, Server, ShieldCheck } from 'lucide-react';
import { loadAiSettings, saveAiSettings, aiStatusLabel } from '../lib/ai/client';
import { useDiaryStore } from '../store/useDiaryStore';

/** AI 设置：代理地址（推荐）或自带 Gemini Key（仅存本机 localStorage，永不上传到本项目服务器） */
export const AiSettingsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [s, setS] = useState(loadAiSettings());
  const save = () => { saveAiSettings(s); onClose(); };
  return (
    <div className="fixed inset-0 z-50 bg-[#4a4033]/35 backdrop-blur-sm flex items-end sm:items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-md glass rounded-[32px] p-6 float-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-lg font-medium text-stone-800">AI 连接</h3>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-700 p-1" aria-label="关闭"><X size={20} /></button>
        </div>
        <p className="text-xs text-stone-500 mb-5">当前状态：<span className="text-[#a97e1f]">{aiStatusLabel(s)}</span>。不连接时使用本地引擎，功能完整但转译为预置叙事。</p>
        <label className="flex items-center gap-2 text-sm text-stone-600 mb-2"><Server size={15} className="text-[#a97e1f]" /> 服务端代理地址（推荐）</label>
        <input value={s.proxyUrl} onChange={(e) => setS({ ...s, proxyUrl: e.target.value })} placeholder="https://your-worker.example.com"
          className="w-full bg-white/70 border border-stone-900/10 rounded-xl px-3 py-2.5 text-sm text-stone-800 placeholder-stone-400 mb-5" />
        <label className="flex items-center gap-2 text-sm text-stone-600 mb-2"><KeyRound size={15} className="text-[#a97e1f]" /> 自带 Gemini API Key（BYOK）</label>
        <input type="password" value={s.byokKey} onChange={(e) => setS({ ...s, byokKey: e.target.value })} placeholder="粘贴你自己的 Gemini API Key"
          className="w-full bg-white/70 border border-stone-900/10 rounded-xl px-3 py-2.5 text-sm text-stone-800 placeholder-stone-400" />
        <p className="flex gap-1.5 text-[11px] text-neutral-500 mt-2 leading-relaxed"><ShieldCheck size={13} className="shrink-0 mt-0.5" /> Key 只保存在这台设备的浏览器 localStorage 里，直连 Google API，不经过任何第三方服务器。不要在公共设备上使用。</p>
        <button onClick={() => { if (window.confirm('确定要清除全部本地数据吗？日记、收藏和设置都会删除，无法恢复。')) { useDiaryStore.getState().clearAllData(); saveAiSettings({ proxyUrl: '', byokKey: '' }); window.location.reload(); } }}
          className="mt-6 w-full py-2.5 rounded-xl border border-red-500/30 text-red-500 text-sm">清除我的全部本地数据</button>
        <a href="https://github.com/qingjiao12300-commits/Resonance-v2/issues" target="_blank" rel="noreferrer" className="block text-center mt-3 text-xs text-stone-500 underline underline-offset-4">遇到问题？去 GitHub 提反馈</a>
        <div className="flex gap-3 mt-4">
          <button onClick={() => { saveAiSettings({ proxyUrl: '', byokKey: '' }); onClose(); }} className="px-4 py-2.5 rounded-xl border border-stone-900/10 text-sm text-stone-500">清除</button>
          <button onClick={save} className="flex-1 py-2.5 rounded-xl bg-gold text-night-900 text-sm font-semibold">保存</button>
        </div>
      </div>
    </div>
  );
};
