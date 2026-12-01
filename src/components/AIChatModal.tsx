import React, { useState, useRef, useEffect } from 'react';
import { useDiaryStore } from '../store/useDiaryStore';
import { X, Send, MessageCircle, Archive } from 'lucide-react';

interface Message {
  role: 'user' | 'ai';
  content: string;
}

// 回复写得像真人随手打的：短、平实，不端着，不当心理咨询师
const generateAIResponse = (userMessage: string, conversationLength: number): string => {
  const lowerMsg = userMessage.toLowerCase();

  if (lowerMsg.includes('编程') || lowerMsg.includes('代码') || lowerMsg.includes('开发')) {
    const responses = [
      '写代码啊。最近在弄什么？',
      '哦，这个我半懂不懂。你弄的那个，难吗？',
      '今天 bug 多不多？'
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }

  if (lowerMsg.includes('累') || lowerMsg.includes('压力') || lowerMsg.includes('焦虑') || lowerMsg.includes('烦')) {
    const responses = [
      '听着就累。今天先别想太多了吧。',
      '嗯，这种累不是睡一觉就能好的那种。',
      '辛苦了。想接着吐槽就继续，我在。'
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }

  if (lowerMsg.includes('开心') || lowerMsg.includes('高兴') || lowerMsg.includes('快乐') || lowerMsg.includes('棒')) {
    const responses = [
      '那挺好。因为啥？',
      '哈哈，行，今天这天没白过。',
      '不错不错，这种时候就得多记着点。'
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }

  if (lowerMsg.includes('书') || lowerMsg.includes('读') || lowerMsg.includes('看')) {
    const responses = [
      '在看什么？好看吗，先说结论。',
      '我最近老是看两页就困。你那本能坚持看完不？',
      '看到哪儿了？'
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }

  if (lowerMsg.includes('工作') || lowerMsg.includes('上班') || lowerMsg.includes('公司')) {
    const responses = [
      '上班就这样，天天有新状况。今天又出什么事了？',
      '哦，那后来呢？',
      '听起来又是那种说不出口的憋屈。'
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }

  const hour = new Date().getHours();
  if (lowerMsg.includes('早') || (hour < 12 && conversationLength === 0)) {
    return '早。这么早就醒了？';
  }
  if (lowerMsg.includes('晚') || (hour >= 18 && conversationLength === 0)) {
    return '还没睡啊。今天怎么样？';
  }

  if (conversationLength > 4) {
    const summaryPrompts = [
      '聊得差不多了，要不把刚才这些存成一条记录？',
      '要存下来吗？下面有个按钮，点一下就行。',
      '先聊到这儿？存下来以后还能翻。'
    ];
    return summaryPrompts[Math.floor(Math.random() * summaryPrompts.length)];
  }

  const generalResponses = [
    '在听。你继续。',
    '嗯，然后呢？',
    '哦，这样啊。',
    '这事儿我还真不知道说什么。你自己怎么想的？',
    '行，记下了。还有别的吗？'
  ];
  return generalResponses[Math.floor(Math.random() * generalResponses.length)];
};

// Simple summary generator
const generateSummary = (messages: Message[]): string => {
  const userMessages = messages.filter(m => m.role === 'user').map(m => m.content);
  if (userMessages.length === 0) return '';

  if (userMessages.length === 1) return userMessages[0];

  const lastTwo = userMessages.slice(-2).join('。');
  return `刚才聊的：${lastTwo}`;
};

interface AIChatModalProps {
  onClose: () => void;
  isPrivateMode?: boolean;
}

export const AIChatModal: React.FC<AIChatModalProps> = ({ onClose }) => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'ai', content: '在呢。想说什么就说什么，不用组织语言。聊完可以存成一条记录。' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const addEntry = useDiaryStore((state) => state.addEntry);
  const isPrivateMode = useDiaryStore((state) => state.entries.some(e => e.isPrivate));

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);

    setIsTyping(true);

    setTimeout(() => {
      const aiResponse = generateAIResponse(userMsg, messages.length);
      setMessages(prev => [...prev, { role: 'ai', content: aiResponse }]);
      setIsTyping(false);
    }, 1000 + Math.random() * 1000);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleArchive = () => {
    const summary = generateSummary(messages);
    if (!summary) return;

    addEntry({
      content: summary,
      type: 'ai_chat',
      isPrivate: isPrivateMode,
      metadata: {
        chatHistory: messages,
      }
    });
    onClose();
  };

  const userMessageCount = messages.filter(m => m.role === 'user').length;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white/90 backdrop-blur-2xl w-full max-w-lg sm:rounded-[2.5rem] rounded-t-[2.5rem] flex flex-col h-[85vh] sm:h-[650px] sm:mx-4 shadow-2xl border border-white/20 overflow-hidden animate-in slide-in-from-bottom-10 duration-500">
        {/* Header */}
        <div className="p-6 border-b border-neutral-100/50 flex items-center justify-between shrink-0 bg-white/50">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-stone-900/[0.06] rounded-2xl flex items-center justify-center shadow-sm">
              <MessageCircle size={24} className="text-stone-500" />
            </div>
            <div>
              <h3 className="font-semibold text-neutral-800 text-lg">随便聊聊</h3>
              <p className="text-xs text-neutral-400 font-medium">聊完可以存成一条记录</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2.5 text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 rounded-full transition-all"
          >
            <X size={24} />
          </button>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 bg-neutral-50/30">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
              <div className={`max-w-[85%] p-4 rounded-2xl shadow-sm ${
                msg.role === 'user'
                  ? 'bg-neutral-900 text-white rounded-br-none'
                  : 'bg-white text-neutral-700 border border-neutral-100 rounded-bl-none'
              }`}>
                <p className="text-[15px] leading-relaxed">{msg.content}</p>
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {isTyping && (
            <div className="flex justify-start animate-in fade-in duration-300">
              <div className="bg-white text-neutral-400 p-4 rounded-2xl rounded-bl-none shadow-sm border border-neutral-100">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-neutral-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-neutral-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-neutral-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-6 border-t border-neutral-100/50 bg-white shrink-0 safe-area-pb">
          {userMessageCount > 0 && (
            <button
              onClick={handleArchive}
              className="w-full mb-4 flex items-center justify-center gap-2 py-3.5 text-white bg-stone-800 hover:bg-stone-700 rounded-2xl transition-all text-sm font-semibold shadow-lg transform active:scale-[0.98]"
            >
              <Archive size={18} />
              <span>存成一条记录</span>
            </button>
          )}

          <div className="flex items-end gap-3">
            <div className="flex-1 relative">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="想说什么就说什么…"
                rows={1}
                className="w-full resize-none bg-neutral-100/80 rounded-2xl px-5 py-4 text-[15px] text-neutral-800 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-stone-300 transition-all max-h-32"
                style={{ minHeight: '56px' }}
              />
            </div>
            <button
              onClick={handleSend}
              disabled={!input.trim() || isTyping}
              className={`p-4 rounded-2xl transition-all shrink-0 shadow-md ${
                input.trim() && !isTyping
                  ? 'bg-neutral-900 text-white hover:bg-neutral-800 active:scale-95'
                  : 'bg-neutral-100 text-neutral-300 cursor-not-allowed'
              }`}
            >
              <Send size={22} />
            </button>
          </div>
          <p className="text-[10px] text-neutral-300 text-center mt-4 tracking-widest uppercase">
            这些话只存在这台设备上
          </p>
        </div>
      </div>
    </div>
  );
};
