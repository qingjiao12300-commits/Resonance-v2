import React, { useState } from 'react';
import { X, KeyRound, Server, ShieldCheck } from 'lucide-react';
import { loadAiSettings, saveAiSettings, aiMode } from '../lib/ai/client';
import { useDiaryStore } from '../store/useDiaryStore';

/** 设置：增强模式（代理或自带 Key）。平时藏在这里，主界面不露任何状态徽章。 */
export const AiSettingsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [s, setS] = useState(loadAiSettings());
  const save = () => { saveAiSettings(s); onClose(); };
  const mode = aiMode(s);
  const modeText = mode === 'proxy' ? '已连上（走代理）' : mode === 'byok' ? '已连上（用你自己的 Key）' : '没连，用的是基础匹配';
  return (
    <div className="fixed inset-0 z-50 bg-[#4a4033]/35 backdrop-blur-sm flex items-end sm:items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-md glass rounded-[32px] p-6 float-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-lg font-medium text-stone-800">设置</h3>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-700 p-1" aria-label="关闭"><X size={20} /></button>
        </div>

        <p className="text-sm font-medium text-stone-700 mt-4 mb-1.5">增强模式</p>
        <p className="text-xs text-stone-500 leading-relaxed mb-2">连上之后，你写的东西会被改写成一小段场景，找人的时候也更准一点。不连也能用，就是按关键词来配，没那么灵。</p>
        <p className="text-xs text-stone-500 mb-5">现在的状态：<span className="text-stone-800">{modeText}</span></p>

        <label className="flex items-center gap-2 text-sm text-stone-600 mb-2"><Server size={15} className="text-stone-400" /> 代理地址（有的话填这个，一般不用管）</label>
        <input value={s.proxyUrl} onChange={(e) => setS({ ...s, proxyUrl: e.target.value })} placeholder="https://your-worker.example.com"
          className="w-full bg-white/70 border border-stone-900/10 rounded-xl px-3 py-2.5 text-sm text-stone-800 placeholder-stone-400 mb-5" />
        <label className="flex items-center gap-2 text-sm text-stone-600 mb-2"><KeyRound size={15} className="text-stone-400" /> 你自己的 Gemini Key</label>
        <input type="password" value={s.byokKey} onChange={(e) => setS({ ...s, byokKey: e.target.value })} placeholder="粘贴你的 Gemini Key"
          className="w-full bg-white/70 border border-stone-900/10 rounded-xl px-3 py-2.5 text-sm text-stone-800 placeholder-stone-400" />
        <p className="flex gap-1.5 text-[11px] text-neutral-500 mt-2 leading-relaxed"><ShieldCheck size={13} className="shrink-0 mt-0.5" /> Key 只存在这台设备的浏览器里，不会传到别的地方。别在别人的手机或电脑上填。</p>

        <button onClick={() => { if (window.confirm('确定要删掉全部记录吗？写过的、收藏的和这里的设置都会没，删了就找不回来了。')) { useDiaryStore.getState().clearAllData(); saveAiSettings({ proxyUrl: '', byokKey: '' }); window.location.reload(); } }}
          className="mt-6 w-full py-2.5 rounded-xl border border-red-500/30 text-red-500 text-sm">删掉我的全部记录</button>
        <a href="https://github.com/qingjiao12300-commits/Resonance-v2/issues" target="_blank" rel="noreferrer" className="block text-center mt-3 text-xs text-stone-500 underline underline-offset-4">用着有问题？去这里说一声</a>
        <div className="flex gap-3 mt-4">
          <button onClick={() => { saveAiSettings({ proxyUrl: '', byokKey: '' }); onClose(); }} className="px-4 py-2.5 rounded-xl border border-stone-900/10 text-sm text-stone-500">清空这两项</button>
          <button onClick={save} className="flex-1 py-2.5 rounded-xl bg-stone-800 text-white text-sm font-semibold">保存</button>
        </div>
      </div>
    </div>
  );
};
