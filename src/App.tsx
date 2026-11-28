import React, { useState } from 'react';
import { NowPage } from './components/NowPage';
import { ResonancePage } from './components/ResonancePage';
import { EchoPage } from './components/EchoPage';
import { PenLine, Users, Clock } from 'lucide-react';
import { Onboarding } from './components/Onboarding';

type TabType = 'now' | 'resonance' | 'echo';
const TABS: { key: TabType; label: string; Icon: typeof PenLine }[] = [
  { key: 'now', label: '此刻', Icon: PenLine },
  { key: 'resonance', label: '共振', Icon: Users },
  { key: 'echo', label: '回响', Icon: Clock },
];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('now');
  const [showOnboarding, setShowOnboarding] = useState(() => { try { return localStorage.getItem('resonance-onboarded') !== 'true'; } catch { return false; } });
  const doneOnboarding = () => { try { localStorage.setItem('resonance-onboarded', 'true'); } catch { /* noop */ } setShowOnboarding(false); };
  return (
    <div className="h-screen text-stone-800 font-sans flex flex-col overflow-hidden relative">
      {showOnboarding && <Onboarding onDone={doneOnboarding} />}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
        <div className="ambient-orb w-72 h-72 bg-[#ffd9a8]/50 -top-20 -left-24" />
        <div className="ambient-orb w-64 h-64 bg-[#cfe4d6]/50 top-1/3 -right-28" />
        <div className="ambient-orb w-80 h-80 bg-[#f6e3c2]/55 -bottom-32 left-1/4" />
      </div>
      <main className="flex-1 max-w-lg mx-auto w-full overflow-hidden relative pb-24">
        <div className="h-full">
          {activeTab === 'now' && <NowPage />}
          {activeTab === 'resonance' && <ResonancePage />}
          {activeTab === 'echo' && <EchoPage />}
        </div>
      </main>
      <nav className="absolute left-1/2 -translate-x-1/2 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 glass-nav rounded-full px-2.5 py-1.5 w-max max-w-[92vw]">
        <div className="flex items-center gap-1">
          {TABS.map(({ key, label, Icon }) => (
            <button key={key} onClick={() => setActiveTab(key)} aria-label={label}
              className={`press flex flex-col items-center gap-0.5 px-5 py-1.5 rounded-full ${activeTab === key ? 'text-[#a97e1f] bg-[#f5c86b]/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]' : 'text-stone-400 hover:text-stone-700'}`}>
              <Icon size={21} />
              <span className="text-[10px] tracking-[0.2em] whitespace-nowrap">{label}</span>
              {activeTab === key && <span className="w-1 h-1 rounded-full bg-[#d9a441]" />}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
};
export default App;
