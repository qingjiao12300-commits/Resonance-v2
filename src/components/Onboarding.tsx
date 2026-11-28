import React, { useState } from 'react';
import { PenLine, Users, Clock, X } from 'lucide-react';

const STEPS = [
  { Icon: PenLine, title: '写一句此刻的心情', body: '不用长篇大论。一句真实的话，就是今晚的频率。' },
  { Icon: Users, title: '遇见同频的人', body: 'AI 棱镜会把心情转译成意象卡片——先看见「凉透的水」，点开才知道那是谁的心事。共振度越高，越是同频。' },
  { Icon: Clock, title: '听见过去的回响', body: '写得越多，过去的你越常回来。几天后再次同频，还会触发金色的「宿命重逢」。' },
];
export const Onboarding: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [i, setI] = useState(0);
  const S = STEPS[i];
  return (
    <div className="fixed inset-0 z-[60] bg-[#f7f2e9]/80 backdrop-blur-md flex items-center justify-center p-6">
      <div className="w-full max-w-sm glass rounded-[32px] p-8 float-in relative">
        <button onClick={onDone} className="absolute top-4 right-4 text-stone-400 hover:text-stone-700" aria-label="跳过引导"><X size={18} /></button>
        <p className="font-serif text-xl text-stone-800 mb-1">Resonance <span className="text-[#a97e1f] text-sm">Re: 重逢</span></p>
        <p className="text-xs text-stone-500 mb-8">在喧嚣的互联网，找回失落的频率</p>
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-full bg-[#f5c86b]/25 border border-[#d9a441]/40 flex items-center justify-center mb-5"><S.Icon size={24} className="text-[#a97e1f]" /></div>
          <h3 className="text-base font-medium text-stone-800 mb-2">{S.title}</h3>
          <p className="text-sm text-stone-500 leading-relaxed min-h-[63px]">{S.body}</p>
        </div>
        <div className="flex justify-center gap-1.5 my-6">{STEPS.map((_, d) => <span key={d} className={`w-1.5 h-1.5 rounded-full ${d === i ? 'bg-[#d9a441]' : 'bg-stone-900/10'}`} />)}</div>
        <button onClick={() => (i < STEPS.length - 1 ? setI(i + 1) : onDone())} className="press w-full py-3 rounded-full bg-[#f0bd55] text-[#4a3505] font-semibold text-sm shadow-[0_10px_24px_rgba(217,164,65,0.35)]">
          {i < STEPS.length - 1 ? '下一步' : '开始记录'}
        </button>
      </div>
    </div>
  );
};
