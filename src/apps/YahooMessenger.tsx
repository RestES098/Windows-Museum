import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useRealismStore } from '../components/realismStore';

interface Buddy {
  id: string;
  name: string;
  status: 'online' | 'busy';
  statusText: string;
  replies: string[];
}

const BUDDIES: Buddy[] = [
  {
    id: 'ali',
    name: 'Ali_98',
    status: 'online',
    statusText: 'Listening to Winamp 2.91',
    replies: [
      'haha brb mom needs the phone line! :)',
      'did u try pressing BUZZ??? lol :D',
      'a/s/l? jk, still playing Minesweeper in Win 98 ;)',
      'hold on my 56k modem just dropped 1 packet >:)',
    ],
  },
  {
    id: 'nostalgia',
    name: 'Nostalgia_Bot',
    status: 'online',
    statusText: 'Running D:\\setup.exe',
    replies: [
      'Welcome back to 2003! Try typing "bsod" in Command Prompt :P',
      'Remember waiting 40 minutes for 1 MP3 on dial-up? B-)',
      'Your Time-Travel files carry all the way to Windows 11! :D',
    ],
  },
  {
    id: 'thesis',
    name: 'Thesis_Procrastinator',
    status: 'online',
    statusText: 'Writing thesis... maybe',
    replies: [
      'Wait... why am I defragging C:\\ instead of studying? :D',
      'Send me a BUZZ if I fall asleep! ;)',
      'Ctrl+S every 5 seconds, trust me :)',
    ],
  },
  {
    id: 'wizard',
    name: 'Windows_Wizard',
    status: 'busy',
    statusText: 'Busy — Compiling Kernel',
    replies: [
      'Press DEL during boot to hack the BIOS! B-)',
      'Try shaking a Windows 7 window back and forth :)',
    ],
  },
];

const SMILEYS: { code: string; face: string }[] = [
  { code: ':)', face: ':)' },
  { code: ':D', face: ':D' },
  { code: ';)', face: ';)' },
  { code: 'B-)', face: 'B-)' },
  { code: ':P', face: ':P' },
  { code: '>:)', face: '>:)' },
];

interface ChatMsg {
  id: string;
  sender: string;
  text: string;
  isBuzz?: boolean;
  isMe?: boolean;
}

const BUZZ_CSS = `
@keyframes ym-shake {
  0%, 100% { transform: translate(0, 0); }
  15% { transform: translate(-8px, 4px); }
  30% { transform: translate(8px, -5px); }
  45% { transform: translate(-7px, -4px); }
  60% { transform: translate(7px, 5px); }
  75% { transform: translate(-5px, 2px); }
}
.ym-shake { animation: ym-shake 0.38s linear; }
`;

export const YahooMessenger: React.FC = () => {
  const unlockAchievement = useRealismStore((s) => s.unlockAchievement);
  const [selectedBuddyId, setSelectedBuddyId] = useState<string>('ali');
  const [draft, setDraft] = useState('');
  const [shaking, setShaking] = useState(false);
  const [typingBuddy, setTypingBuddy] = useState(false);
  const [chats, setChats] = useState<Record<string, ChatMsg[]>>({
    ali: [
      { id: 'm1', sender: 'Ali_98', text: 'yo! welcome to Yahoo! Messenger :) click BUZZ!!! to wake me up!' },
    ],
    nostalgia: [
      { id: 'm2', sender: 'Nostalgia_Bot', text: 'Tip: Check out Disk Defragmenter or press DEL during boot! B-)' },
    ],
    thesis: [
      { id: 'm3', sender: 'Thesis_Procrastinator', text: 'Still online... definitely working on my thesis :P' },
    ],
    wizard: [
      { id: 'm4', sender: 'Windows_Wizard', text: '9 living eras, 12 achievements. Good luck! ;)' },
    ],
  });
  const endRef = useRef<HTMLDivElement>(null);

  const buddy = BUDDIES.find((b) => b.id === selectedBuddyId) ?? BUDDIES[0];
  const messages = chats[buddy.id] ?? [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, typingBuddy]);

  const triggerBuzz = () => {
    setShaking(false);
    window.requestAnimationFrame(() => setShaking(true));
    window.setTimeout(() => setShaking(false), 420);
    try {
      soundEngine.playYahooBuzz();
    } catch {
      /* audio unavailable */
    }
    unlockAchievement('buzz-master');

    const msgId = `buzz-${Date.now()}`;
    setChats((prev) => ({
      ...prev,
      [buddy.id]: [...(prev[buddy.id] ?? []), { id: msgId, sender: 'You', text: 'BUZZ!!!', isBuzz: true, isMe: true }],
    }));

    setTypingBuddy(true);
    window.setTimeout(() => {
      setTypingBuddy(false);
      setChats((prev) => ({
        ...prev,
        [buddy.id]: [
          ...(prev[buddy.id] ?? []),
          { id: `rep-${Date.now()}`, sender: buddy.name, text: 'WHOA!! OK I am awake!! :D' },
        ],
      }));
    }, 850);
  };

  const sendMsg = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    if (text.toLowerCase() === 'buzz') {
      triggerBuzz();
      return;
    }

    setChats((prev) => ({
      ...prev,
      [buddy.id]: [...(prev[buddy.id] ?? []), { id: `u-${Date.now()}`, sender: 'You', text, isMe: true }],
    }));

    setTypingBuddy(true);
    window.setTimeout(() => {
      setTypingBuddy(false);
      const reply = buddy.replies[Math.floor(Math.random() * buddy.replies.length)];
      setChats((prev) => ({
        ...prev,
        [buddy.id]: [...(prev[buddy.id] ?? []), { id: `b-${Date.now()}`, sender: buddy.name, text: reply }],
      }));
    }, 900);
  };

  const formatSmileys = (txt: string) =>
    SMILEYS.reduce((acc, s) => acc.split(s.code).join(`${s.face}`), txt);

  return (
    <div
      data-testid="yahoo-messenger-app"
      className={`flex-1 flex flex-col bg-[#F5F3FF] text-slate-900 text-xs select-none ${shaking ? 'ym-shake' : ''}`}
      style={{ fontFamily: 'Tahoma, sans-serif' }}
    >
      <style>{BUZZ_CSS}</style>

      {/* Iconic Purple & Yellow Yahoo! Header */}
      <div
        className="px-3 py-2 flex items-center justify-between text-white shrink-0"
        style={{ background: 'linear-gradient(90deg, #581C87 0%, #7E22CE 65%, #9333EA 100%)' }}
      >
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-[#FACC15] text-[#581C87] font-black flex items-center justify-center text-xs shadow">
            Y!
          </span>
          <div>
            <div className="font-bold text-sm leading-tight tracking-tight">Yahoo! Messenger</div>
            <div className="text-[10px] text-purple-200">Status: Available • Time Traveler</div>
          </div>
        </div>
        <button
          type="button"
          onClick={triggerBuzz}
          className="px-3 py-1 rounded bg-[#FACC15] hover:bg-[#FDE047] text-[#581C87] font-black border border-purple-950 shadow cursor-pointer animate-pulse"
          title="Shake window & send BUZZ!!!"
        >
          BUZZ!!!
        </button>
      </div>

      {/* Main Split: Buddy List + Chat */}
      <div className="flex-1 min-h-0 flex">
        {/* Buddy List */}
        <div className="w-44 shrink-0 bg-white border-r border-purple-200 flex flex-col">
          <div className="px-2.5 py-1.5 bg-purple-100 text-purple-950 font-bold text-[11px] border-b border-purple-200">
            Friends ({BUDDIES.length})
          </div>
          <div className="flex-1 overflow-y-auto p-1 space-y-0.5">
            {BUDDIES.map((b) => {
              const active = b.id === buddy.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedBuddyId(b.id)}
                  className={`w-full text-left p-1.5 rounded flex items-start gap-2 cursor-pointer ${
                    active ? 'bg-purple-600 text-white' : 'hover:bg-purple-50'
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded-full shrink-0 mt-0.5 border border-black/30 flex items-center justify-center text-[8px] ${
                      b.status === 'online' ? 'bg-[#FACC15] text-black' : 'bg-rose-500 text-white'
                    }`}
                  >
                    {b.status === 'online' ? '+' : '−'}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{b.name}</div>
                    <div className={`text-[10px] truncate ${active ? 'text-purple-100' : 'text-slate-500'}`}>
                      {b.statusText}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col bg-white min-w-0">
          <div className="px-3 py-1.5 bg-[#FEF9C3] border-b border-amber-200 text-[11px] flex items-center justify-between">
            <span className="font-bold text-purple-950">Chatting with {buddy.name}</span>
            <span className="text-[10px] text-amber-800">{buddy.statusText}</span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2 select-text">
            {messages.map((m) => (
              <div key={m.id} className="leading-snug">
                {m.isBuzz ? (
                  <div className="font-black text-red-600 text-sm tracking-wide">
                    &lt;{m.sender}&gt; BUZZ!!!
                  </div>
                ) : (
                  <div>
                    <span className={`font-bold ${m.isMe ? 'text-blue-700' : 'text-purple-800'}`}>
                      {m.sender}:{' '}
                    </span>
                    <span>{formatSmileys(m.text)}</span>
                  </div>
                )}
              </div>
            ))}
            {typingBuddy && (
              <div className="text-[11px] italic text-slate-400">{buddy.name} is typing a message...</div>
            )}
            <div ref={endRef} />
          </div>

          {/* Smiley Strip + Input */}
          <div className="border-t border-purple-200 p-2 bg-[#FAF5FF] space-y-1.5">
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1">
                {SMILEYS.map((s) => (
                  <button
                    key={s.code}
                    type="button"
                    onClick={() => setDraft((d) => `${d}${d ? ' ' : ''}${s.code}`)}
                    className="px-1.5 py-0.5 rounded bg-white hover:bg-yellow-100 border border-purple-200 text-xs cursor-pointer"
                    title={s.code}
                  >
                    {s.face}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={triggerBuzz}
                className="px-2 py-0.5 rounded bg-red-600 hover:bg-red-500 text-white font-bold text-[10px] cursor-pointer"
              >
                BUZZ!!!
              </button>
            </div>
            <form onSubmit={sendMsg} className="flex gap-1.5">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Message ${buddy.name} (or type 'buzz')...`}
                className="flex-1 px-2 py-1 bg-white border border-purple-300 rounded outline-none focus:border-purple-600 select-text"
              />
              <button
                type="submit"
                className="px-3 py-1 rounded bg-purple-700 hover:bg-purple-600 text-white font-semibold cursor-pointer"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
