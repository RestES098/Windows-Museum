/**
 * Phase 5H-Final: Era-Morphing Outlook Express 6 (`msimn.exe`) -> Windows Mail (`winmail.exe`)
 * - Classic beveled `#D4D0C8` Outlook Express 6 (`95 / 98 SE / XP`) morphing seamlessly
 *   into glossy Aero Windows Mail (`Vista / 7 / 8 / 10 / 11`) with Instant Search &
 *   yellow/red Phishing Filter warning banner on suspicious junk emails.
 * - Full 3-pane mailbox persisted in localStorage (`win_sim_mail_v1`):
 *   Inbox, Outbox, Sent Items, Drafts, Deleted Items, Junk E-mail with live unread counts.
 * - Real `.TXT` and `.SVG` attachments save directly to `C:\Downloads` in Shared VFS.
 * - Working Create Mail, Reply, Forward, Save Draft, Send/Receive (with delayed auto-reply
 *   chime & OS notification toast), Mark Unread, Move to Junk, Delete & Empty Deleted Items.
 * - Zero Unicode emojis, zero raw URLs, unified z-stack, cleans up all timers on unmount.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRealismStore } from '../components/realismStore';
import { useSystem } from '../kernel/system';
import { playArcadeSfx } from '../system/arcadeScoresStore';
import { emitOsNotification } from '../system/EraNotificationToast';
import { VFS_DOWNLOADS_ID, createFile } from '../system/vfsStore';
import { StandaloneWindowResizeGrip, useWindowDragResize } from '../system/windowStackStore';

export const MAIL_OPEN_EVENT = 'wes:open-mail-client';

export function openMailClient(forceSkin?: 'oe' | 'winmail'): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<{ skin?: 'oe' | 'winmail' }>(MAIL_OPEN_EVENT, { detail: { skin: forceSkin } }),
  );
}

type MailFolder = 'inbox' | 'outbox' | 'sent' | 'drafts' | 'deleted' | 'junk';

interface MailAttachment {
  name: string;
  fileType: 'text' | 'image';
  content: string;
}

interface MailMessage {
  id: string;
  folder: MailFolder;
  from: string;
  to: string;
  subject: string;
  date: string;
  body: string;
  unread: boolean;
  phishing?: boolean;
  attachments?: MailAttachment[];
}

const MAIL_STORAGE_KEY = 'win_sim_mail_v1';

const AERO_POSTER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0C4A6E"/>
      <stop offset="50%" stop-color="#0E7490"/>
      <stop offset="100%" stop-color="#022C22"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#g)"/>
  <circle cx="580" cy="180" r="140" fill="#5EEAD4" opacity="0.22"/>
  <path d="M0 360 Q260 220 520 340 T800 280 L800 500 L0 500 Z" fill="#14B8A6" opacity="0.35"/>
  <text x="48" y="250" fill="#F0FDFA" font-family="Segoe UI, sans-serif" font-size="38" font-weight="600">Windows Vista Aero Preview</text>
  <text x="48" y="294" fill="#99F6E4" font-family="Segoe UI, sans-serif" font-size="18">Attachment from Windows Museum · Collector's Edition</text>
</svg>`;

const SEED_MESSAGES: MailMessage[] = [
  {
    id: 'msg-1',
    folder: 'inbox',
    from: 'Outlook Express Team <welcome@museum.local>',
    to: 'Time Traveler <user@museum.local>',
    subject: 'Welcome to Outlook Express 6 / Windows Mail',
    date: 'Oct 25, 2001  09:12 AM',
    unread: true,
    body: [
      'Hello Time Traveler,',
      '',
      'Welcome to your era-morphing desktop mail client in Windows Museum · Collector\'s Edition.',
      'Switch between Windows 98 SE / XP (beveled Outlook Express 6) and Windows Vista',
      '(Aero glass Windows Mail with Instant Search and Phishing Filter).',
      '',
      'Try replying to any email below or saving the attached guide to C:\\Downloads!',
      '',
      '-- Windows Museum Mail Service',
    ].join('\n'),
    attachments: [
      {
        name: 'Mail_QuickStart.txt',
        fileType: 'text',
        content: 'Windows Museum · Collector\'s Edition — Mail Quick Start\r\nSaved directly from Outlook Express / Windows Mail into C:\\Downloads.\r\nReply to any persona to receive an automated follow-up!',
      },
    ],
  },
  {
    id: 'msg-2',
    folder: 'inbox',
    from: 'BillG Archive <vista-preview@museum.local>',
    to: 'Time Traveler <user@museum.local>',
    subject: 'Longhorn / Vista Aero Glass Preview Poster',
    date: 'Jan 30, 2007  02:40 PM',
    unread: true,
    body: [
      'We are pleased to share an early preview of Desktop Window Manager (DWM),',
      'Flip 3D, DreamScene, and Microsoft Tinker from Vista Ultimate Extras.',
      '',
      'Save the attached Aero poster SVG to C:\\Downloads and open it inside',
      'Windows Photo Gallery to experiment with Exposure & Color Temperature!',
    ].join('\n'),
    attachments: [
      {
        name: 'Vista_Aero_Poster.svg',
        fileType: 'image',
        content: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(AERO_POSTER_SVG)}`,
      },
    ],
  },
  {
    id: 'msg-3',
    folder: 'inbox',
    from: 'Rover Companion <rover@museum.local>',
    to: 'Time Traveler <user@museum.local>',
    subject: 'Search Tips & XP PowerToys Notes',
    date: 'Apr 14, 2004  11:05 AM',
    unread: false,
    body: [
      'Woof! Looking for hidden treasures on this PC?',
      '1. Try Alt+Enter on any file inside My Computer to open File Properties.',
      '2. Run dxdiag to spin the 60fps 3D DirectX cube.',
      '3. Try typing =rand() or =lorem() + Enter inside WordPad!',
    ].join('\n'),
  },
  {
    id: 'msg-4',
    folder: 'inbox',
    from: 'Memphis Beta Desk <win98@museum.local>',
    to: 'Time Traveler <user@museum.local>',
    subject: 'Windows 98 SE PowerToys & Plus! Themes',
    date: 'Jun 25, 1998  04:22 PM',
    unread: false,
    body: [
      'Windows 98 Second Edition introduces improved USB support, IE 5,',
      'and classic OpenGL screensavers. Check D:\\ for 3D_Maze.scr,',
      '3D_FlowerBox.scr, and 3D_Text.scr (try typing "volcano"!).',
    ].join('\n'),
    attachments: [
      {
        name: 'Win98_SE_Notes.txt',
        fileType: 'text',
        content: 'Windows 98 SE Release Checklist\r\n- Active Desktop Channel Bar\r\n- OpenGL 3D Text Easter Egg: type "volcano"\r\n- Microsoft Plus! Space / Inside PC / Mystery Creatures',
      },
    ],
  },
  {
    id: 'msg-5',
    folder: 'inbox',
    from: 'Hossein Eslami <curator@museum.local>',
    to: 'Time Traveler <user@museum.local>',
    subject: 'Curator Note — Windows Museum · Collector\'s Edition',
    date: 'Dec 28, 2026  06:00 PM',
    unread: false,
    body: [
      'Thank you for exploring over 40 years of Windows history!',
      'Every era from Windows 1.0 (1985) through Windows 11 shares one',
      'persistent Virtual File System, real synth audio, and playable classics.',
      '',
      'Credits: Hossein Eslami  |  GitHub: RestES098',
    ].join('\n'),
  },
  {
    id: 'msg-6',
    folder: 'junk',
    from: 'FREE-CURSORS-2007 <winner-prize@totally-fake.invalid>',
    to: 'Lucky Winner <user@museum.local>',
    subject: 'URGENT: Claim 500 Free Animated Cursors & Bonzi Bonus!',
    date: 'Feb 09, 2007  03:17 AM',
    unread: true,
    phishing: true,
    body: [
      'CONGRATULATIONS!!! You are the 1,000,000th visitor to download FREE neon mouse cursors!',
      'WARNING: Windows Mail Phishing Filter flagged this suspicious message because it',
      'imitates a classic 2000s toolbar/scam chain email. No real link is included.',
    ].join('\n'),
  },
  {
    id: 'msg-7',
    folder: 'sent',
    from: 'Time Traveler <user@museum.local>',
    to: 'Rover Companion <rover@museum.local>',
    subject: 'Re: Search Tips & XP PowerToys Notes',
    date: 'Apr 15, 2004  08:41 AM',
    unread: false,
    body: 'Thanks Rover! Found MSHEARTS.EXE and TINKER.EXE on drive D:!',
  },
  {
    id: 'msg-8',
    folder: 'drafts',
    from: 'Time Traveler <user@museum.local>',
    to: 'Vista Feedback <vista@museum.local>',
    subject: 'DreamScene & Ultimate Extras Review',
    date: 'Mar 04, 2007  07:55 PM',
    unread: false,
    body: 'Draft: Loving the Glass & Pearl sound schemes and transparent Bubbles screensaver...',
  },
];

function loadMessages(): MailMessage[] {
  try {
    const raw = localStorage.getItem(MAIL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    /* ignore */
  }
  return SEED_MESSAGES;
}

const FOLDER_META: Array<{ id: MailFolder; en: string; fa: string }> = [
  { id: 'inbox', en: 'Inbox', fa: 'صندوق ورودی' },
  { id: 'outbox', en: 'Outbox', fa: 'خروجی در انتظار' },
  { id: 'sent', en: 'Sent Items', fa: 'ارسال‌شده‌ها' },
  { id: 'drafts', en: 'Drafts', fa: 'پیش‌نویس‌ها' },
  { id: 'deleted', en: 'Deleted Items', fa: 'حذف‌شده‌ها' },
  { id: 'junk', en: 'Junk E-mail', fa: 'هرزنامه' },
];

export const OutlookExpressMailApp: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';

  const [open, setOpen] = useState(false);
  const [forcedSkin, setForcedSkin] = useState<'oe' | 'winmail' | null>(null);
  const [messages, setMessages] = useState<MailMessage[]>(() => loadMessages());
  const [folder, setFolder] = useState<MailFolder>('inbox');
  const [selectedId, setSelectedId] = useState<string | null>('msg-1');
  const [search, setSearch] = useState('');
  const [composeOpen, setComposeOpen] = useState(false);
  const [draftTo, setDraftTo] = useState('');
  const [draftSubj, setDraftSubj] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [status, setStatus] = useState('');
  const [syncing, setSyncing] = useState(false);

  const timersRef = useRef<number[]>([]);

  const win = useWindowDragResize({
    open,
    defaultWidth: 880,
    defaultHeight: 590,
    minWidth: 480,
    minHeight: 380,
  });

  useEffect(() => {
    try {
      localStorage.setItem(MAIL_STORAGE_KEY, JSON.stringify(messages));
    } catch {
      /* ignore */
    }
  }, [messages]);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const skin = (e as CustomEvent<{ skin?: 'oe' | 'winmail' }>).detail?.skin ?? null;
      setForcedSkin(skin);
      setOpen(true);
      win.bringToFront();
    };
    window.addEventListener(MAIL_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(MAIL_OPEN_EVENT, onOpen);
  }, [win.bringToFront]);

  useEffect(() => () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const isWinMail = forcedSkin === 'winmail' || (forcedSkin === null && era !== '1.0' && era !== '3.1' && era !== '95' && era !== 'xp');

  const folderMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      if (m.folder !== folder) return false;
      if (!q) return true;
      return (
        m.subject.toLowerCase().includes(q) ||
        m.from.toLowerCase().includes(q) ||
        m.body.toLowerCase().includes(q)
      );
    });
  }, [messages, folder, search]);

  const activeMsg = messages.find((m) => m.id === selectedId) ?? folderMessages[0] ?? null;

  const unreadCount = (f: MailFolder) => messages.filter((m) => m.folder === f && m.unread).length;

  const selectMessage = (msg: MailMessage) => {
    setSelectedId(msg.id);
    if (msg.unread) {
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, unread: false } : m)));
    }
  };

  const openCompose = (mode: 'new' | 'reply' | 'forward') => {
    if (mode === 'new') {
      setDraftTo('curator@museum.local');
      setDraftSubj('');
      setDraftBody('');
    } else if (activeMsg) {
      setDraftTo(mode === 'reply' ? activeMsg.from : '');
      setDraftSubj(`${mode === 'reply' ? 'Re: ' : 'Fwd: '}${activeMsg.subject}`);
      setDraftBody(`\n\n--- Original Message ---\nFrom: ${activeMsg.from}\n${activeMsg.body}`);
    }
    setComposeOpen(true);
  };

  const sendEmail = () => {
    if (!draftSubj.trim() && !draftBody.trim()) return;
    const nowStr = new Date().toLocaleString('en-US', { month: 'short', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const sent: MailMessage = {
      id: `sent-${Date.now()}`,
      folder: 'sent',
      from: 'Time Traveler <user@museum.local>',
      to: draftTo.trim() || 'curator@museum.local',
      subject: draftSubj.trim() || '(No Subject)',
      date: nowStr,
      body: draftBody,
      unread: false,
    };
    setMessages((prev) => [sent, ...prev]);
    setComposeOpen(false);
    setStatus(isFa ? 'ایمیل ارسال شد. پاسخ خودکار به‌زودی می‌رسد...' : 'Message sent. Waiting for reply...');

    const recipient = sent.to;
    const subj = sent.subject;
    const tid = window.setTimeout(() => {
      const reply: MailMessage = {
        id: `rep-${Date.now()}`,
        folder: 'inbox',
        from: recipient,
        to: 'Time Traveler <user@museum.local>',
        subject: `Re: ${subj}`,
        date: new Date().toLocaleString('en-US', { month: 'short', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
        unread: true,
        body: [
          'Hi Time Traveler,',
          '',
          `Thanks for your message regarding "${subj}"!`,
          'Our Windows Museum · Collector\'s Edition archival team received your note cleanly.',
          '',
          '-- Auto-Responder Daemon (1998-2007)',
        ].join('\n'),
      };
      setMessages((prev) => [reply, ...prev]);
      playArcadeSfx('mail-chime');
      emitOsNotification({
        title: isFa ? 'ایمیل جدید دریافت شد!' : 'New Mail Received',
        body: reply.subject,
        appName: isWinMail ? 'Windows Mail' : 'Outlook Express',
        iconKind: 'system',
      });
    }, 2200);
    timersRef.current.push(tid);
  };

  const saveDraft = () => {
    const draft: MailMessage = {
      id: `drf-${Date.now()}`,
      folder: 'drafts',
      from: 'Time Traveler <user@museum.local>',
      to: draftTo,
      subject: draftSubj || '(Draft)',
      date: new Date().toLocaleTimeString(),
      body: draftBody,
      unread: false,
    };
    setMessages((prev) => [draft, ...prev]);
    setComposeOpen(false);
    setStatus(isFa ? 'در پیش‌نویس‌ها ذخیره شد.' : 'Saved to Drafts.');
  };

  const saveAttachmentToVfs = (att: MailAttachment) => {
    const created = createFile(VFS_DOWNLOADS_ID, att.name, att.content, att.fileType);
    if (created) {
      setStatus(isFa ? `پیوست در C:\\Downloads ذخیره شد: ${att.name}` : `Saved to C:\\Downloads\\${att.name}`);
      emitOsNotification({
        title: isFa ? 'پیوست ایمیل ذخیره شد' : 'Attachment Saved',
        body: `C:\\Downloads\\${att.name}`,
        appName: isWinMail ? 'Windows Mail' : 'Outlook Express',
        iconKind: 'system',
      });
    }
  };

  const triggerSendReceive = () => {
    setSyncing(true);
    setStatus(isFa ? 'در حال بررسی سرور POP3...' : 'Checking POP3 mail server...');
    const tid = window.setTimeout(() => {
      setSyncing(false);
      setStatus(isFa ? 'همه ایمیل‌ها به‌روز هستند (۰ پیام جدید).' : 'Send/Receive complete — 0 new messages.');
    }, 900);
    timersRef.current.push(tid);
  };

  if (!open) return null;

  return (
    <div
      data-testid="mail-client-app"
      style={win.windowStyle}
      onPointerDown={win.bringToFront}
      dir={isFa ? 'rtl' : 'ltr'}
      className={`flex flex-col overflow-hidden shadow-2xl border select-none text-xs ${
        isWinMail
          ? 'bg-[#EEF5FA] text-slate-900 border-sky-400/60 rounded-lg'
          : 'bg-[#D4D0C8] text-black border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040]'
      }`}
    >
      {/* Titlebar */}
      <div
        onPointerDown={win.startDrag}
        onDoubleClick={win.toggleMaximize}
        className="px-3 py-1.5 flex items-center justify-between gap-2 shrink-0 cursor-move font-semibold text-white"
        style={{
          background: isWinMail
            ? 'linear-gradient(180deg, #1E6EA6 0%, #0F3E64 100%)'
            : 'linear-gradient(90deg, #000080 0%, #1084D0 100%)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="2" y="4" width="20" height="16" rx="2" fill="#FFFFFF" stroke="#1E3A8A" strokeWidth="1.8" />
            <path d="M2.5 5.5L12 13l9.5-7.5" stroke={isWinMail ? '#0EA5E9' : '#1D4ED8'} strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="truncate">
            {isWinMail
              ? isFa
                ? 'Windows Mail — ویندوز ویستا'
                : 'Inbox — Windows Mail'
              : isFa
                ? 'Outlook Express 6 — صندوق ورودی'
                : 'Inbox — Outlook Express 6'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close Mail"
          className="w-6 h-5 flex items-center justify-center rounded hover:bg-rose-600 cursor-pointer"
        >
          <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
            <path d="M2 2l6 6M8 2L2 8" />
          </svg>
        </button>
      </div>

      {/* Toolbar */}
      <div
        className={`px-2 py-1.5 flex flex-wrap items-center justify-between gap-1.5 border-b shrink-0 ${
          isWinMail ? 'bg-gradient-to-b from-[#E1F1FA] to-[#BBD8EC] border-[#7AA5C7]' : 'bg-[#D4D0C8] border-[#808080]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-1">
          <button type="button" onClick={() => openCompose('new')} className="px-2.5 py-1 rounded-sm bg-white/85 hover:bg-white border border-slate-500/50 font-semibold cursor-pointer">
            {isFa ? 'ایمیل جدید' : 'Create Mail'}
          </button>
          <button type="button" disabled={!activeMsg} onClick={() => openCompose('reply')} className="px-2 py-1 rounded-sm bg-white/75 hover:bg-white border border-slate-500/40 disabled:opacity-40 cursor-pointer">
            {isFa ? 'پاسخ' : 'Reply'}
          </button>
          <button type="button" disabled={!activeMsg} onClick={() => openCompose('forward')} className="px-2 py-1 rounded-sm bg-white/75 hover:bg-white border border-slate-500/40 disabled:opacity-40 cursor-pointer">
            {isFa ? 'فوروارد' : 'Forward'}
          </button>
          <button type="button" onClick={triggerSendReceive} className="px-2.5 py-1 rounded-sm bg-sky-700 text-white hover:bg-sky-600 cursor-pointer font-semibold">
            {syncing ? (isFa ? 'در حال دریافت...' : 'Syncing...') : isFa ? 'ارسال/دریافت' : 'Send/Recv'}
          </button>
          <button
            type="button"
            disabled={!activeMsg}
            onClick={() => {
              if (!activeMsg) return;
              setMessages((prev) => prev.map((m) => (m.id === activeMsg.id ? { ...m, unread: !m.unread } : m)));
            }}
            className="px-2 py-1 rounded-sm bg-white/75 hover:bg-white border border-slate-500/40 disabled:opacity-40 cursor-pointer"
          >
            {isFa ? 'خوانده‌نشده' : 'Mark Unread'}
          </button>
          <button
            type="button"
            disabled={!activeMsg}
            onClick={() => {
              if (!activeMsg) return;
              setMessages((prev) => prev.map((m) => (m.id === activeMsg.id ? { ...m, folder: 'junk', phishing: true } : m)));
            }}
            className="px-2 py-1 rounded-sm bg-amber-100 hover:bg-amber-200 border border-amber-500/50 disabled:opacity-40 cursor-pointer"
          >
            {isFa ? 'هرزنامه' : 'Junk'}
          </button>
          <button
            type="button"
            disabled={!activeMsg}
            onClick={() => {
              if (!activeMsg) return;
              if (activeMsg.folder === 'deleted') {
                setMessages((prev) => prev.filter((m) => m.id !== activeMsg.id));
              } else {
                setMessages((prev) => prev.map((m) => (m.id === activeMsg.id ? { ...m, folder: 'deleted' } : m)));
              }
              setSelectedId(null);
            }}
            className="px-2 py-1 rounded-sm bg-rose-100 hover:bg-rose-200 border border-rose-500/40 disabled:opacity-40 cursor-pointer"
          >
            {isFa ? 'حذف' : 'Delete'}
          </button>
        </div>

        {isWinMail && (
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isFa ? 'جستجوی سریع...' : 'Instant Search...'}
            className="w-40 px-2 py-0.5 rounded bg-white border border-[#6E93B4] outline-none text-[11px]"
          />
        )}
      </div>

      {/* 3-Pane Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Folders Tree */}
        <aside className="w-40 shrink-0 bg-white border-e border-slate-400/60 p-2 flex flex-col gap-0.5 overflow-y-auto">
          <div className="font-bold text-[10.5px] text-slate-600 px-1.5 mb-1">
            {isWinMail ? 'Local Folders' : 'Outlook Express'}
          </div>
          {FOLDER_META.map((fm) => {
            const count = unreadCount(fm.id);
            const active = folder === fm.id;
            return (
              <button
                key={fm.id}
                type="button"
                onClick={() => {
                  setFolder(fm.id);
                  setSelectedId(null);
                }}
                className={`px-2 py-1.5 rounded-sm text-start flex items-center justify-between gap-1 cursor-pointer ${
                  active
                    ? isWinMail
                      ? 'bg-[#CBE5F6] border border-[#72A7CF] font-semibold'
                      : 'bg-[#000080] text-white font-semibold'
                    : 'hover:bg-slate-100'
                }`}
              >
                <span className="truncate">{isFa ? fm.fa : fm.en}</span>
                {count > 0 && <span className={`font-mono text-[10px] ${active && !isWinMail ? 'text-yellow-300' : 'text-blue-700 font-bold'}`}>({count})</span>}
              </button>
            );
          })}
          {folder === 'deleted' && messages.some((m) => m.folder === 'deleted') && (
            <button
              type="button"
              onClick={() => {
                setMessages((prev) => prev.filter((m) => m.folder !== 'deleted'));
                setSelectedId(null);
              }}
              className="mt-2 px-2 py-1 text-[10.5px] rounded bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-800 cursor-pointer"
            >
              {isFa ? 'تخلیه سطل' : 'Empty Deleted'}
            </button>
          )}
        </aside>

        {/* Message List + Preview Split */}
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          {/* Upper List */}
          <div className="h-[44%] min-h-[120px] bg-white border-b border-slate-400/70 overflow-y-auto">
            {folderMessages.length === 0 ? (
              <div className="p-6 text-center text-slate-500">
                {isFa ? 'پیامی در این پوشه وجود ندارد.' : 'There are no items in this folder.'}
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-[11px]">
                <thead className="sticky top-0 bg-slate-200 border-b border-slate-400/60">
                  <tr>
                    <th className="px-2 py-1 font-semibold w-1/3">{isFa ? 'فرستنده' : 'From'}</th>
                    <th className="px-2 py-1 font-semibold">{isFa ? 'موضوع' : 'Subject'}</th>
                    <th className="px-2 py-1 font-semibold w-32">{isFa ? 'تاریخ' : 'Received'}</th>
                  </tr>
                </thead>
                <tbody>
                  {folderMessages.map((msg) => {
                    const isSel = activeMsg?.id === msg.id;
                    return (
                      <tr
                        key={msg.id}
                        onClick={() => selectMessage(msg)}
                        className={`cursor-pointer border-b border-slate-100 ${
                          isSel
                            ? isWinMail
                              ? 'bg-[#D6ECFA]'
                              : 'bg-[#000080] text-white'
                            : 'hover:bg-sky-50'
                        } ${msg.unread ? 'font-bold' : ''}`}
                      >
                        <td className="px-2 py-1 truncate max-w-[160px]">{msg.from.split('<')[0].trim()}</td>
                        <td className="px-2 py-1 truncate">
                          {msg.attachments && msg.attachments.length > 0 ? '[ATT] ' : ''}
                          {msg.subject}
                        </td>
                        <td className="px-2 py-1 font-mono text-[10px] whitespace-nowrap">{msg.date}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Lower Preview Pane */}
          <div className="flex-1 min-h-0 bg-white overflow-y-auto p-3 space-y-2.5 select-text">
            {activeMsg ? (
              <>
                {activeMsg.phishing && (
                  <div className="p-2 rounded bg-rose-100 border border-rose-400 text-rose-900 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold">
                      {isWinMail ? 'Windows Mail Phishing Filter:' : 'Security Warning:'}{' '}
                      {isFa ? 'این پیام به‌عنوان فیشینگ احتمالی علامت‌گذاری شد.' : 'This message is suspected of phishing or scam content.'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setMessages((prev) =>
                          prev.map((m) => (m.id === activeMsg.id ? { ...m, folder: 'inbox', phishing: false } : m)),
                        )
                      }
                      className="px-2 py-0.5 rounded bg-white border border-rose-400 font-semibold cursor-pointer"
                    >
                      {isFa ? 'امن است (انتقال به Inbox)' : 'Unblock'}
                    </button>
                  </div>
                )}

                <div className="p-2 rounded bg-slate-100 border border-slate-300 space-y-0.5 text-[11px]">
                  <div><span className="font-semibold text-slate-600">From:</span> {activeMsg.from}</div>
                  <div><span className="font-semibold text-slate-600">To:</span> {activeMsg.to}</div>
                  <div><span className="font-semibold text-slate-600">Subject:</span> <span className="font-bold">{activeMsg.subject}</span></div>
                  <div><span className="font-semibold text-slate-600">Date:</span> {activeMsg.date}</div>
                </div>

                {activeMsg.attachments && activeMsg.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {activeMsg.attachments.map((att) => (
                      <button
                        key={att.name}
                        type="button"
                        onClick={() => saveAttachmentToVfs(att)}
                        className="px-2.5 py-1 rounded bg-sky-50 hover:bg-sky-100 border border-sky-400 text-sky-900 font-semibold cursor-pointer text-[11px]"
                      >
                        {isFa ? `ذخیره پیوست: ${att.name}` : `Save "${att.name}" to C:\\Downloads`}
                      </button>
                    ))}
                  </div>
                )}

                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-800">{activeMsg.body}</pre>
              </>
            ) : (
              <div className="text-slate-500 p-4">{isFa ? 'یک پیام انتخاب کنید.' : 'Select a message to read.'}</div>
            )}
          </div>
        </div>
      </div>

      {/* Status Bar */}
      <div className="px-3 py-1 pe-6 border-t border-slate-400/70 bg-slate-200/90 flex items-center justify-between text-[10.5px]">
        <span>{folderMessages.length} {isFa ? 'پیام' : 'message(s)'}, {unreadCount(folder)} {isFa ? 'خوانده‌نشده' : 'unread'}</span>
        <span className="text-emerald-800 font-semibold truncate">{status}</span>
      </div>

      {/* Compose Modal */}
      {composeOpen && (
        <div
          className="absolute inset-0 bg-black/45 flex items-center justify-center p-3 z-30"
          onPointerDown={() => setComposeOpen(false)}
        >
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="w-[500px] max-w-full bg-[#ECE9D8] text-black border-2 border-[#0054E3] shadow-2xl rounded-sm overflow-hidden flex flex-col"
          >
            <div className="px-3 py-1.5 bg-[#0054E3] text-white font-semibold flex items-center justify-between">
              <span>{isFa ? 'نوشتن پیام جدید' : 'New Message'}</span>
              <button type="button" onClick={() => setComposeOpen(false)} className="cursor-pointer font-bold">x</button>
            </div>
            <div className="p-3 space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-16 font-semibold">To:</span>
                <input value={draftTo} onChange={(e) => setDraftTo(e.target.value)} className="flex-1 px-2 py-1 bg-white border border-slate-400 outline-none" />
              </div>
              <div className="flex items-center gap-2">
                <span className="w-16 font-semibold">Subject:</span>
                <input value={draftSubj} onChange={(e) => setDraftSubj(e.target.value)} className="flex-1 px-2 py-1 bg-white border border-slate-400 outline-none" />
              </div>
              <textarea
                rows={7}
                value={draftBody}
                onChange={(e) => setDraftBody(e.target.value)}
                className="w-full p-2 bg-white border border-slate-400 outline-none resize-none"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={saveDraft} className="px-3 py-1 bg-slate-200 border border-slate-400 cursor-pointer font-semibold">
                  {isFa ? 'پیش‌نویس' : 'Save Draft'}
                </button>
                <button type="button" onClick={sendEmail} className="px-4 py-1 bg-[#0054E3] text-white font-bold cursor-pointer">
                  {isFa ? 'ارسال' : 'Send'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {!win.maximized && <StandaloneWindowResizeGrip onPointerDown={win.startResize} />}
    </div>
  );
};
