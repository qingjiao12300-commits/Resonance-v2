import React, { useState } from 'react';
import { PenLine, Users, Clock, X } from 'lucide-react';

const STEPS = [
  { Icon: PenLine, title: '先写一句', body: '不用凑字数，也不用写得好。就是你现在真实的想法，一句就行，写错字也没关系。' },
  { Icon: Users, title: '看看谁和你一样', body: '你写的会被换成一个小画面，配一个意象词，比如「凉透的水」。别人先看到那个词，点开才看到你写了什么。感觉像的人，会排在前面。' },
  { Icon: Clock, title: '过几天再回来看看', body: '写得多了，以前写的会自己冒出来。要是哪天又写到同一种心情，会碰到一张金色的卡，那个挺难得的。' },
];
export const Onboarding: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [i, setI] = useState(0);
  const S = STEPS[i];
  return (
    <div className="fixed inset-0 z-[60] bg-[#f7f2e9]/80 backdrop-blur-md flex items-center justify-center p-6">
      <div className="w-full max-w-sm glass rounded-[32px] p-8 float-in relative">
        <button onClick={onDone} className="absolute top-4 right-4 text-stone-400 hover:text-stone-700" aria-label="跳过"><X size={18} /></button>
        <p className="font-serif text-xl text-stone-800 mb-1">Resonance <span className="text-[#a97e1f] text-sm">Re: 重逢</span></p>
        <p className="text-xs text-stone-500 mb-8">一个写心情的地方。不用注册，写了就存这台设备上。</p>
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-full bg-stone-900/[0.05] border border-stone-900/10 flex items-center justify-center mb-5"><S.Icon size={24} className="text-stone-600" /></div>
          <h3 className="text-base font-medium text-stone-800 mb-2">{S.title}</h3>
          <p className="text-sm text-stone-500 leading-relaxed min-h-[63px]">{S.body}</p>
        </div>
        <div className="flex justify-center gap-1.5 my-6">{STEPS.map((_, d) => <span key={d} className={`w-1.5 h-1.5 rounded-full ${d === i ? 'bg-stone-700' : 'bg-stone-900/10'}`} />)}</div>
        <button onClick={() => (i < STEPS.length - 1 ? setI(i + 1) : onDone())} className="press w-full py-3 rounded-full bg-[#f0bd55] text-[#4a3505] font-semibold text-sm shadow-[0_10px_24px_rgba(217,164,65,0.30)]">
          {i < STEPS.length - 1 ? '下一步' : '开始写'}
        </button>
      </div>
    </div>
  );
};
