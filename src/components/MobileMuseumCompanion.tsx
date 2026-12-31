import React, { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import type { EraSoundId, SoundEventKey } from '../audio/microsoftAudioEngine';
import { CREATOR_META } from '../config/creatorMeta';
import {
  COMMAND_CATALOG,
  COMMAND_CATEGORIES,
  type CommandCategory,
  type CommandItem,
  searchCommands,
} from '../data/commandCatalog';
import { ERA_MUSEUM_META } from '../data/featureRegistry';
import { useEraSetting, useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { ERA_ORDER, type EraId } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';
import { ingestLocalMediaFiles, useLocalMediaLibrary } from '../system/localMediaLibrary';
import { AppSpecificIcon } from './AppSpecificIcons';
import { MicrosoftOfficialLogo } from './BrandEmblems';
import { openWelcomeGuide } from './WelcomeOverlay';
import { openTinker } from '../apps/games/TinkerApp';
import { openHearts } from '../apps/games/HeartsApp';
import { openInkBall } from '../apps/games/InkBallApp';
import { openMahjongTitans } from '../apps/games/MahjongTitansApp';
import { openHoverGame } from '../apps/games/HoverGameApp';
import { openDxDiag } from '../apps/DxDiagAndSysInfoApp';
import { openMailClient } from '../apps/OutlookExpressMailApp';
import { openSoundSchemeStudio } from './SoundSchemeStudioModal';
import {
  EQ_PRESETS,
  MUSEUM_SYNTH_TRACKS,
  applyEchoToBuffer,
  createDemoVoiceBuffer,
  createMediaDspChain,
  encodeAudioBufferToWavBlob,
  getMuseumTrackUrl,
  getSharedAudioContext,
  registerRuntimeMedia,
  resolveVfsMediaSource,
  reverseAudioBuffer,
  type EqPresetId,
  type MediaDspChain,
} from '../system/mediaDspEngine';
import { useViewport } from '../system/viewportEngine';
import { floodFillCanvas } from '../apps/paint/paintCanvasEngine';
import { MinesweeperApp } from '../apps/games/MinesweeperApp';
import { SolitaireGameSurface } from '../apps/games/SolitaireApp';
import { SkiFreeGameSurface } from '../apps/games/SkiFreeApp';
import { QuestsPassportSurface } from '../apps/QuestsPassportApp';
import { RetroMessengerSurface } from '../apps/RetroMessengerApp';
import { ArchiveStudioSurface } from '../apps/ArchiveStudioApp';
import { SpacePinballSurface } from '../apps/games/SpacePinballApp';
import { ComfyCakesSurface, PurbleShopSurface } from '../apps/games/PurblePlaceApp';
import { ChessTitansSurface } from '../apps/games/ChessTitansApp';
import {
  DREAMSCENE_OPTIONS,
  DreamScenePreviewCanvas,
  setDreamScene,
  useDreamScene,
} from './VistaDreamSceneLayer';
import { ClipboardHistorySurface } from './ClipboardHistoryOverlay';
import { Win11CopilotCompactPreview } from './Win11CopilotPanel';
import { ReversiGameSurface } from '../apps/games/ReversiApp';
import { CardfileSurface } from '../apps/CardfileApp';
import { DialUpMiniSurface } from '../apps/DialUpNetworkingApp';
import { CHARMAP_BLOCKS, type CharBlockGroup } from '../apps/CharMapApp';
import { LIVE_OS_BINDINGS, setRegistryValue, useRegistryStore } from '../system/registryStore';
import {
  STICKY_COLOR_META,
  STICKY_COLOR_ORDER,
  createStickyNote,
  deleteStickyNote,
  exportStickyNoteToVfs,
  toggleStickyPin,
  updateStickyNote,
  useStickyNotes,
} from '../system/stickyNotesStore';
import {
  buildEraShareUrl,
  copyTextSafely,
  detectInAppBrowser,
  syncEraUrlAndChrome,
} from '../system/eraUrlSync';
import { EraWindowsLogo } from './EraWindowsLogos';
import { RetroBrowserShell } from '../browser/RetroBrowserShell';
import type { ClassicEraId } from '../browser/browserTypes';
import { ModernBrowserShell } from '../browser/ModernBrowserShell';
import type { ModernEraId } from '../browser/modernBrowserTypes';
import { playHardwarePlugChime } from '../browser/retroBrowserAudio';
import {
  computeWeiBaseScore,
  resolveEraHardwareProfile,
  type DeviceCategoryId,
} from '../data/eraHardwareRegistry';
import {
  Win7ActionCenterFlagSvg,
  Vista7DefenderBrickShieldSvg,
  Win8DefenderFortressShieldSvg,
  XpSecurityShieldSvg,
} from '../apps/controlPanel/AuthenticEraIcons';
import {
  Win10SecurityShieldSvg,
  Win11SecurityShieldSvg,
} from '../apps/controlPanel/ModernSettingsIcons';
import { ModernWindowsSecurity } from '../apps/controlPanel/ModernWindowsSecurity';
import { ScreenSaverStudio } from '../apps/controlPanel/DeepOsUtilities';
import { SystemTraySecurityIcon } from '../system/SystemTraySecurityIcon';
import { useSystemSettings, type ColorFilterMode, type WallpaperFitMode } from '../system/systemSettingsStore';
import {
  GREG_MONTHS_EN,
  GREG_MONTHS_FA,
  JALALI_MONTHS_EN,
  JALALI_MONTHS_FA,
  gregorianToJalali,
} from '../system/TaskbarInteractiveFlyouts';
import { useRealismStore } from './realismStore';
import { useUserProfile } from '../data/eraAvatars';
import { VFS_IDS, getNodeSizeBytes } from '../kernel/vfs';
import {
  detectSpecialFolderKind,
  EraFileIcon,
  EraSpecialFolderIcon,
} from './EraFileIcons';
import {
  VFS_MUSIC_ID,
  VFS_OPTICAL_F_ID,
  VFS_PARTITION_D_ID,
  VFS_PARTITION_E_ID,
  VFS_USB_G_ID,
  createFile as vfsCreateFile,
  createFolder as vfsCreateFolder,
  deleteToRecycleBin as vfsDeleteToBin,
  emptyRecycleBin as vfsEmptyBin,
  exportNodeToRealPc,
  formatBytes,
  importRealFiles,
  isImageNode,
  renameNode as vfsRenameNode,
  resetCustomWallpaper,
  restoreFromRecycleBin as vfsRestoreFromBin,
  setCustomWallpaperDataUrl,
  useVfs,
  writeFile as vfsWriteFile,
} from '../system/vfsStore';
import {
  autocompleteTerminalInput,
  createInitialSession,
  executeTerminalLine,
  getEraBanner,
  getEraPrompt,
  type TerminalOutputLine,
  type TerminalProfileId,
  type TerminalSessionState,
} from '../system/terminalEngine';

export interface MobileMuseumCompanionProps {
  win9xEdition: '95' | '98';
  onChangeWin9xEdition: (ed: '95' | '98') => void;
  win8Edition: '8' | '8.1';
  onChangeWin8Edition: (ed: '8' | '8.1') => void;
  onEnterFullDesktop: (targetEra: EraId) => void;
  onOpenCollectorStudio: (targetEra: EraId) => void;
  onOpenAbout: () => void;
}

const MOBILE_EQ_CSS = `
@keyframes mmc-eq-a { 0%, 100% { height: 4px; } 50% { height: 14px; } }
@keyframes mmc-eq-b { 0%, 100% { height: 12px; } 50% { height: 5px; } }
@keyframes mmc-eq-c { 0%, 100% { height: 6px; } 50% { height: 15px; } }
@keyframes mmc-fade-up { 0% { opacity: 0; transform: translateY(10px); } 100% { opacity: 1; transform: translateY(0); } }
.mmc-eq-1 { animation: mmc-eq-a 0.36s ease-in-out infinite; }
.mmc-eq-2 { animation: mmc-eq-b 0.30s ease-in-out infinite; }
.mmc-eq-3 { animation: mmc-eq-c 0.42s ease-in-out infinite; }
.mmc-stage-in { animation: mmc-fade-up 220ms cubic-bezier(0.22, 1, 0.36, 1) both; }
@media (prefers-reduced-motion: reduce) {
  .mmc-eq-1, .mmc-eq-2, .mmc-eq-3, .mmc-stage-in { animation: none !important; }
}
`;

export const MobileMuseumCompanion: React.FC<MobileMuseumCompanionProps> = ({
  win9xEdition,
  onChangeWin9xEdition,
  win8Edition,
  onChangeWin8Edition,
  onEnterFullDesktop,
  onOpenCollectorStudio,
  onOpenAbout,
}) => {
  const activeEra = useSystem((s) => s.era);
  const vp = useViewport();
  const rootScrollRef = useRef<HTMLDivElement | null>(null);
  const isLandscapeSplit = vp.orientation === 'landscape' && vp.visualWidth >= 600;
  const switchEra = useSystem((s) => s.switchEra);
  const lang = useRealismStore((s) => s.lang);
  const setLang = useRealismStore((s) => s.setLang);
  const [darkMode, setDarkMode] = useSimSetting<number>('DarkMode', 0);
  const [muted] = useSimSetting<number>('Muted', 0);
  const [xpVariant, setXpVariant] = useEraSetting('xp', 'ThemeVariant', 'Luna Blue');
  const userProfile = useUserProfile();

  const [selectedEra, setSelectedEra] = useState<EraId>(activeEra || 'xp');
  const [auditioning, setAuditioning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [webSheetOpen, setWebSheetOpen] = useState(false);
  const [webMode, setWebMode] = useState<'classic' | 'modern'>('modern');
  const [webEra, setWebEra] = useState<ClassicEraId>('xp');
  const [modernWebEra, setModernWebEra] = useState<ModernEraId>('11');
  const [webInitialUrl, setWebInitialUrl] = useState('http://www.google.com');
  const [modernInitialUrl, setModernInitialUrl] = useState('https://www.youtube.com/watch?v=winxp2009');
  const [hwLabOpen, setHwLabOpen] = useState(false);
  const [hwLabTab, setHwLabTab] = useState<'security' | 'controls' | 'hardware' | 'wei'>('security');
  const { settings: sysSettings, update: updateSys } = useSystemSettings();
  const [hwExpanded, setHwExpanded] = useState<Partial<Record<DeviceCategoryId, boolean>>>({
    computer: true,
    display: true,
  });
  const [hwWeiRunning, setHwWeiRunning] = useState(false);
  const [hwWeiPct, setHwWeiPct] = useState(0);
  const [hwWeiDone, setHwWeiDone] = useState(false);
  const [hwScanNote, setHwScanNote] = useState<string | null>(null);
  const vfs = useVfs();
  const [vfsSheetOpen, setVfsSheetOpen] = useState(false);
  const [vfsDirId, setVfsDirId] = useState<string>(VFS_IDS.desktop);
  const [vfsEditorId, setVfsEditorId] = useState<string | null>(null);
  const [vfsEditorText, setVfsEditorText] = useState('');
  const [vfsEditorWrap, setVfsEditorWrap] = useState(true);
  const [vfsEditorFind, setVfsEditorFind] = useState('');
  const [vfsViewerId, setVfsViewerId] = useState<string | null>(null);
  const [vfsCreateMode, setVfsCreateMode] = useState<null | 'file' | 'folder' | 'rename'>(null);
  const [vfsDraftName, setVfsDraftName] = useState('');
  const [vfsRenameTargetId, setVfsRenameTargetId] = useState<string | null>(null);
  const [vfsStatusNote, setVfsStatusNote] = useState<string | null>(null);
  const vfsImportRef = useRef<HTMLInputElement>(null);
  const [termSheetOpen, setTermSheetOpen] = useState(false);
  const [termProfile, setTermProfile] = useState<TerminalProfileId>('powershell');
  const [termLines, setTermLines] = useState<TerminalOutputLine[]>(() =>
    getEraBanner('11', 'powershell').map((text, i) => ({ id: `init-${i}`, text })),
  );
  const [termInput, setTermInput] = useState('');
  const [termHistory, setTermHistory] = useState<string[]>([]);
  const [termHistIdx, setTermHistIdx] = useState(-1);
  const [termRunning, setTermRunning] = useState(false);
  const [termMatrix, setTermMatrix] = useState(false);
  const stickyNotes = useStickyNotes();
  const [creativeOpen, setCreativeOpen] = useState(false);
  const [creativeTab, setCreativeTab] = useState<'paint' | 'sticky' | 'calc'>('paint');
  const [mpTool, setMpTool] = useState<'pencil' | 'brush' | 'eraser' | 'fill'>('brush');
  const [mpColor, setMpColor] = useState('#0EA5E9');
  const [mpNote, setMpNote] = useState<string | null>(null);
  const mpCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mpDrawingRef = useRef<{ active: boolean; lx: number; ly: number }>({ active: false, lx: 0, ly: 0 });
  const mpUndoRef = useRef<ImageData[]>([]);
  const [mcDisplay, setMcDisplay] = useState('0');
  const [mcAcc, setMcAcc] = useState<number | null>(null);
  const [mcOp, setMcOp] = useState<'+' | '-' | '*' | '/' | null>(null);
  const [mcWait, setMcWait] = useState(false);
  const [mediaSheetOpen, setMediaSheetOpen] = useState(false);
  const [proUtilOpen, setProUtilOpen] = useState(false);
  const [arcadeOpen, setArcadeOpen] = useState(false);
  const [arcadeTab, setArcadeTab] = useState<'minesweeper' | 'solitaire' | 'skifree'>('minesweeper');
  const [questsSocialOpen, setQuestsSocialOpen] = useState(false);
  const [questsSocialTab, setQuestsSocialTab] = useState<'quests' | 'messenger' | 'archive'>('quests');
  const [classicsOpen, setClassicsOpen] = useState(false);
  const [classicsTab, setClassicsTab] = useState<'pinball' | 'reversi' | 'cardfile' | 'dialup'>('pinball');
  const [modernStudioOpen, setModernStudioOpen] = useState(false);
  const [modernStudioTab, setModernStudioTab] = useState<'chess' | 'shop' | 'cakes' | 'dreamscene' | 'clipboard' | 'copilot'>('chess');
  const activeDreamScene = useDreamScene();
  const [proUtilTab, setProUtilTab] = useState<'regedit' | 'defrag' | 'charmap'>('regedit');
  const regSnap = useRegistryStore();
  const [proDefragRunning, setProDefragRunning] = useState(false);
  const [proDefragPct, setProDefragPct] = useState(0);
  const proDefragCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const proDefragBlocksRef = useRef<Uint8Array>(
    Uint8Array.from({ length: 576 }, (_, i) => (i < 16 ? 3 : i % 5 === 0 ? 2 : i % 3 === 0 ? 0 : 1)),
  );
  const [proCharBlock, setProCharBlock] = useState<CharBlockGroup['id']>('persian');
  const [proCharStatus, setProCharStatus] = useState('');

  useEffect(() => {
    if (!proUtilOpen || proUtilTab !== 'defrag') return;
    const draw = () => {
      const cv = proDefragCanvasRef.current;
      const ctx = cv?.getContext('2d');
      if (!cv || !ctx) return;
      const cols = 32;
      const rows = 18;
      const cw = cv.width / cols;
      const ch = cv.height / rows;
      const colors = ['#FFFFFF', '#0000CC', '#FF0000', '#008000', '#FFFF00'];
      ctx.fillStyle = '#E5E7EB';
      ctx.fillRect(0, 0, cv.width, cv.height);
      const data = proDefragBlocksRef.current;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = colors[data[r * cols + c] ?? 0] ?? '#FFFFFF';
          ctx.fillRect(Math.floor(c * cw), Math.floor(r * ch), Math.max(1, cw - 1), Math.max(1, ch - 1));
        }
      }
    };
    draw();
    if (!proDefragRunning) return;
    const id = window.setInterval(() => {
      const data = proDefragBlocksRef.current;
      for (let i = 0; i < data.length; i++) if (data[i] === 4) data[i] = 1;
      let moved = 0;
      for (let k = 0; k < 8; k++) {
        const frag = data.findIndex((b) => b === 2);
        if (frag === -1) break;
        const free = data.findIndex((b, idx) => b === 0 && idx < frag);
        data[frag] = k === 0 ? 4 : 0;
        if (free >= 0) data[free] = 1;
        else data[frag] = 1;
        moved++;
      }
      const rem = data.filter((b) => b === 2).length;
      setProDefragPct(Math.round(((576 - rem * 4) / 576) * 100));
      draw();
      if (moved === 0 || rem === 0) {
        for (let i = 0; i < data.length; i++) if (data[i] === 2 || data[i] === 4) data[i] = 1;
        draw();
        setProDefragPct(100);
        setProDefragRunning(false);
      }
    }, 110);
    return () => window.clearInterval(id);
  }, [proUtilOpen, proUtilTab, proDefragRunning]);
  const mediaLib = useLocalMediaLibrary();
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [spotlightQuery, setSpotlightQuery] = useState('');
  const [spotlightCat, setSpotlightCat] = useState<'all' | CommandCategory>('all');
  const [mediaTab, setMediaTab] = useState<'jukebox' | 'soundStudio' | 'recorder'>('jukebox');
  const [mmCurTime, setMmCurTime] = useState(0);
  const [mmDuration, setMmDuration] = useState(0);
  const [mmSelectedSoundId, setMmSelectedSoundId] = useState<EraSoundId>('xp');
  const [mmLastSoundLabel, setMmLastSoundLabel] = useState<string | null>(null);
  const spotlightResults = useMemo(() => searchCommands(spotlightQuery, spotlightCat), [spotlightQuery, spotlightCat]);
  const [mmTrackId, setMmTrackId] = useState(MUSEUM_SYNTH_TRACKS[0].id);
  const [mmCustomUrl, setMmCustomUrl] = useState<string | null>(null);
  const [mmCustomTitle, setMmCustomTitle] = useState<string | null>(null);
  const [mmCustomKind, setMmCustomKind] = useState<'audio' | 'video'>('audio');
  const [mmPlaying, setMmPlaying] = useState(false);
  const [mmEq, setMmEq] = useState<EqPresetId>('flat');
  const mmMediaRef = useRef<HTMLMediaElement | null>(null);
  const mmDspRef = useRef<MediaDspChain | null>(null);
  const mmVizRef = useRef<HTMLCanvasElement | null>(null);
  const mmFileRef = useRef<HTMLInputElement | null>(null);
  const mmRecBufRef = useRef<AudioBuffer | null>(null);
  const [mmRecStatus, setMmRecStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!mediaSheetOpen) {
      try {
        mmMediaRef.current?.pause();
      } catch {
        /* ignore */
      }
      setMmPlaying(false);
      mmDspRef.current?.dispose();
      mmDspRef.current = null;
      return;
    }
    const dsp = createMediaDspChain();
    mmDspRef.current = dsp;
    return () => {
      try {
        mmMediaRef.current?.pause();
      } catch {
        /* ignore */
      }
      dsp.dispose();
      mmDspRef.current = null;
    };
  }, [mediaSheetOpen]);

  useEffect(() => {
    if (!mediaSheetOpen || mediaTab !== 'jukebox' || mmCustomKind === 'video') return;
    const canvas = mmVizRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let raf = 0;
    const render = () => {
      raf = window.requestAnimationFrame(render);
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#070D18';
      ctx.fillRect(0, 0, w, h);
      const analyser = mmDspRef.current?.getAnalyser();
      const freq = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
      if (freq && mmPlaying) analyser?.getByteFrequencyData(freq);
      const cols = 20;
      const cw = w / cols;
      for (let i = 0; i < cols; i++) {
        const val = freq && mmPlaying ? freq[Math.floor((i / cols) * 40)] / 255 : 0.08;
        const bh = Math.max(3, val * (h - 6));
        ctx.fillStyle = val > 0.7 ? '#FACC15' : '#22C55E';
        ctx.fillRect(i * cw + 2, h - bh - 2, Math.max(2, cw - 4), bh);
      }
    };
    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, [mediaSheetOpen, mediaTab, mmPlaying, mmCustomKind]);
  const [termBg, setTermBg] = useState('#012456');
  const [termFg, setTermFg] = useState('#F1F5F9');
  const termSessionRef = useRef<TerminalSessionState>(createInitialSession(VFS_IDS.rootC));
  const termAbortRef = useRef<AbortController | null>(null);
  const termScrollRef = useRef<HTMLDivElement>(null);
  const termLineSeqRef = useRef(1);

  useEffect(() => {
    return () => {
      termAbortRef.current?.abort();
    };
  }, []);

  const switchMobileTermProfile = (prof: TerminalProfileId) => {
    termAbortRef.current?.abort();
    setTermProfile(prof);
    setTermMatrix(false);
    setTermBg(prof === 'powershell' ? '#012456' : prof === 'dos' ? '#000000' : prof === 'museum' ? '#081320' : '#0C0C0C');
    setTermFg(prof === 'dos' ? '#AAAAAA' : '#F1F5F9');
    const eraForProf: EraId = prof === 'dos' ? '95' : prof === 'museum' ? '11' : selectedEra;
    setTermLines(
      getEraBanner(eraForProf, prof).map((text) => ({
        id: `m-${termLineSeqRef.current++}`,
        text,
      })),
    );
  };

  const runMobileCommand = async (raw: string) => {
    const cmd = raw.trim();
    const prompt = getEraPrompt(termSessionRef.current.cwdId, selectedEra, termProfile);
    const pushLines = (items: Array<string | Omit<TerminalOutputLine, 'id'>>) => {
      setTermLines((prev) => [
        ...prev.slice(-260),
        ...items.map((it) =>
          typeof it === 'string'
            ? { id: `m-${termLineSeqRef.current++}`, text: it }
            : { id: `m-${termLineSeqRef.current++}`, ...it },
        ),
      ]);
      window.setTimeout(() => {
        if (termScrollRef.current) termScrollRef.current.scrollTop = termScrollRef.current.scrollHeight;
      }, 0);
    };
    pushLines([{ text: `${prompt}${raw}`, tone: 'accent' }]);
    if (!cmd) return;
    setTermHistory((prev) => [...prev.filter((h) => h !== cmd), cmd].slice(-40));
    setTermHistIdx(-1);
    setTermInput('');
    termAbortRef.current?.abort();
    const ac = new AbortController();
    termAbortRef.current = ac;
    setTermRunning(true);
    try {
      await executeTerminalLine(cmd, termSessionRef.current, {
        era: selectedEra,
        profile: termProfile,
        history: termHistory,
        signal: ac.signal,
        onPrint: pushLines,
        onClear: () => setTermLines([]),
        onColor: (bg, fg) => {
          setTermBg(bg);
          setTermFg(fg);
        },
        onTitle: () => {},
        onExit: () => setTermSheetOpen(false),
        onMatrixStart: () => setTermMatrix(true),
      });
    } finally {
      setTermRunning(false);
    }
  };
  const hwProfile = useMemo(
    () => resolveEraHardwareProfile(selectedEra, win9xEdition, win8Edition),
    [selectedEra, win9xEdition, win8Edition],
  );
  const hwBaseScore = computeWeiBaseScore(hwProfile.wei);

  const runMobileWei = () => {
    if (hwWeiRunning) return;
    setHwWeiRunning(true);
    setHwWeiDone(false);
    setHwWeiPct(15);
    [35, 58, 78, 92, 100].forEach((p, idx) => {
      window.setTimeout(() => {
        setHwWeiPct(p);
        if (p === 100) {
          setHwWeiRunning(false);
          setHwWeiDone(true);
          playHardwarePlugChime(muted === 1);
        }
      }, (idx + 1) * 480);
    });
  };

  const runMobileHwScan = () => {
    playHardwarePlugChime(muted === 1);
    setHwScanNote(
      isFa
        ? `اسکن انجام شد: ۷ گروه سخت‌افزار ${hwProfile.osTitleFa} بدون خطا تایید شدند.`
        : `Scan complete: All 7 device classes verified on ${hwProfile.osTitleEn}.`,
    );
    window.setTimeout(() => setHwScanNote(null), 3200);
  };

  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const pillStripRef = useRef<HTMLDivElement>(null);
  const auditionTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const isFa = lang === 'fa';
  const meta = ERA_MUSEUM_META[selectedEra] ?? ERA_MUSEUM_META.xp;
  const activeIdx = Math.max(0, ERA_ORDER.indexOf(selectedEra));
  const inAppInfo = useMemo(() => detectInAppBrowser(), []);
  const showInAppBar = inAppInfo.isInApp || vp.isInAppWebView;
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  // Keep mobile browser address bar theme-color & URL synced with the browsed era
  useEffect(() => {
    syncEraUrlAndChrome({
      era: selectedEra,
      win9xEdition,
      win8Edition,
      lang,
      updateUrl: true,
    });
  }, [selectedEra, win9xEdition, win8Edition, lang]);

  // Gently center active pill inside horizontal rail
  useEffect(() => {
    const strip = pillStripRef.current;
    if (!strip) return;
    const btn = strip.querySelector(`[data-mmc-pill="${selectedEra}"]`) as HTMLElement | null;
    if (!btn) return;
    btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [selectedEra]);

  useEffect(() => {
    return () => {
      if (auditionTimerRef.current) window.clearTimeout(auditionTimerRef.current);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const stepEra = (delta: number) => {
    const nextIdx = (activeIdx + delta + ERA_ORDER.length) % ERA_ORDER.length;
    setSelectedEra(ERA_ORDER[nextIdx]);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? touchStartXRef.current) - touchStartXRef.current;
    const dy = (e.changedTouches[0]?.clientY ?? touchStartYRef.current) - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      stepEra(dx < 0 ? 1 : -1);
    }
  };

  // Synchronous Web Audio unlock inside user tap gesture (100% reliable on iOS Safari)
  const handleAudition = () => {
    try {
      soundEngine.unlock();
      soundEngine.syncVolume();
      soundEngine.playStartupChime(selectedEra === '95' ? win9xEdition : selectedEra);
    } catch {
      /* audio unavailable */
    }
    setAuditioning(true);
    if (auditionTimerRef.current) window.clearTimeout(auditionTimerRef.current);
    auditionTimerRef.current = window.setTimeout(() => setAuditioning(false), 2100);
  };

  const handleCopyDesktopLink = async () => {
    const url = buildEraShareUrl(selectedEra, win9xEdition, win8Edition, lang);
    const ok = await copyTextSafely(url);
    if (ok) {
      setCopied(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2400);
    }
  };

  const handleNativeShare = async () => {
    const url = buildEraShareUrl(selectedEra, win9xEdition, win8Edition, lang);
    const displayName = getDisplayEraName();
    try {
      await navigator.share({
        title: `${displayName} · ${isFa ? CREATOR_META.museumNameFa : CREATOR_META.museumNameEn}`,
        text: isFa
          ? `${displayName} را در موزه تعاملی ویندوز · نسخه کلکسیونی روی دسکتاپ با صدای روشن تجربه کنید!`
          : `Experience ${displayName} inside Windows Museum · Collector's Edition — best on Desktop with sound ON!`,
        url,
      });
    } catch {
      /* user cancelled share sheet */
    }
  };

  const getDisplayEraName = (): string => {
    if (selectedEra === '95') {
      return win9xEdition === '95'
        ? isFa
          ? 'ویندوز ۹۵'
          : 'Windows 95'
        : isFa
          ? 'ویندوز ۹۸ SE'
          : 'Windows 98 SE';
    }
    if (selectedEra === '8') {
      return win8Edition === '8'
        ? isFa
          ? 'ویندوز ۸.۰'
          : 'Windows 8.0'
        : isFa
          ? 'ویندوز ۸.۱ پرو'
          : 'Windows 8.1 Pro';
    }
    return isFa ? meta.nameFa : meta.name;
  };

  const displayEraName = getDisplayEraName();
  const displayBuild =
    selectedEra === '95' && win9xEdition === '95'
      ? '4.00.950'
      : selectedEra === '8'
        ? win8Edition === '8'
          ? '6.2.9200'
          : '6.3.9600'
        : meta.buildNumber;

  const previewTitleBg =
    selectedEra === '95'
      ? win9xEdition === '95'
        ? '#000080'
        : 'linear-gradient(90deg, #000080, #1084D0)'
      : selectedEra === 'xp'
        ? xpVariant === 'Olive Green'
          ? 'linear-gradient(180deg, #9CAF62 0%, #6F823B 100%)'
          : xpVariant === 'Silver'
            ? 'linear-gradient(180deg, #D9DCE6 0%, #9FA5B8 100%)'
            : meta.previewPalette.titleBar
        : selectedEra === '10' || selectedEra === '11'
          ? darkMode === 1
            ? '#0F172A'
            : '#E2E8F0'
          : meta.previewPalette.titleBar;

  const previewTaskbarBg =
    selectedEra === 'xp'
      ? xpVariant === 'Olive Green'
        ? 'linear-gradient(180deg, #889B54 0%, #5F7032 100%)'
        : xpVariant === 'Silver'
          ? 'linear-gradient(180deg, #CFD3DF 0%, #8F95A8 100%)'
          : meta.previewPalette.taskbar
      : selectedEra === '10' || selectedEra === '11'
        ? darkMode === 1
          ? 'rgba(10, 15, 28, 0.92)'
          : 'rgba(241, 245, 249, 0.88)'
        : meta.previewPalette.taskbar;

  const handleEnterDesktop = () => {
    try {
      soundEngine.unlock();
    } catch {
      /* ignore */
    }
    switchEra(selectedEra);
    onEnterFullDesktop(selectedEra);
  };

  const launchFlagshipDesktop = (targetEra: EraId, fn?: () => void) => {
    try {
      soundEngine.unlock();
    } catch {
      /* ignore */
    }
    setSpotlightOpen(false);
    setSelectedEra(targetEra);
    switchEra(targetEra);
    onEnterFullDesktop(targetEra);
    if (fn) {
      window.setTimeout(() => {
        try {
          fn();
        } catch {
          /* ignore */
        }
      }, 180);
    }
  };

  const executeMobileCommand = (item: CommandItem) => {
    const act = item.action;
    setSpotlightOpen(false);
    if (act.kind === 'switch-era') {
      if (act.edition9x) onChangeWin9xEdition(act.edition9x);
      if (act.edition8) onChangeWin8Edition(act.edition8);
      setSelectedEra(act.era);
      switchEra(act.era);
      return;
    }
    if (act.kind === 'web-site') {
      const isClassic = act.era === '1.0' || act.era === '3.1' || act.era === '95' || act.era === 'xp';
      if (isClassic) {
        setWebMode('classic');
        setWebEra(act.era as ClassicEraId);
        setWebInitialUrl(act.url);
      } else {
        setWebMode('modern');
        setModernWebEra(act.era as ModernEraId);
        setModernInitialUrl(act.url);
      }
      setWebSheetOpen(true);
      return;
    }
    if (act.kind === 'wm-app') {
      if (act.appId === 'explorer') { setVfsSheetOpen(true); return; }
      if (act.appId === 'terminal') { setTermSheetOpen(true); return; }
      if (act.appId === 'winamp' || act.appId === 'mediaplayer') { setMediaTab('jukebox'); setMediaSheetOpen(true); return; }
      if (act.appId === 'minesweeper') { setArcadeTab('minesweeper'); setArcadeOpen(true); return; }
      if (act.appId === 'browser') { setWebSheetOpen(true); return; }
      if (act.appId === 'controlpanel') { setHwLabOpen(true); return; }
      if (act.appId === 'regedit') { setProUtilTab('regedit'); setProUtilOpen(true); return; }
      if (act.appId === 'defrag') { setProUtilTab('defrag'); setProUtilOpen(true); return; }
      launchFlagshipDesktop(item.targetEra ?? selectedEra, () => useWindowManager.getState().open(act.appId, act.payload));
      return;
    }
    if (act.kind === 'helper') {
      switch (act.key) {
        case 'welcome': openWelcomeGuide(); return;
        case 'about': onOpenAbout(); return;
        case 'collector': onOpenCollectorStudio(selectedEra); return;
        case 'soundstudio': setMediaTab('soundStudio'); setMediaSheetOpen(true); return;
        case 'soundrecorder': setMediaTab('recorder'); setMediaSheetOpen(true); return;
        case 'quests': setQuestsSocialTab('quests'); setQuestsSocialOpen(true); return;
        case 'archive': setQuestsSocialTab('archive'); setQuestsSocialOpen(true); return;
        case 'messenger-icq':
        case 'messenger-yahoo':
        case 'messenger-msn':
        case 'messenger-skype':
        case 'messenger-teams':
          setQuestsSocialTab('messenger');
          setQuestsSocialOpen(true);
          return;
        case 'solitaire': setArcadeTab('solitaire'); setArcadeOpen(true); return;
        case 'skifree': setArcadeTab('skifree'); setArcadeOpen(true); return;
        case 'pinball': setClassicsTab('pinball'); setClassicsOpen(true); return;
        case 'reversi': setClassicsTab('reversi'); setClassicsOpen(true); return;
        case 'cardfile': setClassicsTab('cardfile'); setClassicsOpen(true); return;
        case 'dialup': setClassicsTab('dialup'); setClassicsOpen(true); return;
        case 'chesstitans': setModernStudioTab('chess'); setModernStudioOpen(true); return;
        case 'purbleplace': setModernStudioTab('cakes'); setModernStudioOpen(true); return;
        case 'dreamscene': setModernStudioTab('dreamscene'); setModernStudioOpen(true); return;
        case 'clipboard': setModernStudioTab('clipboard'); setModernStudioOpen(true); return;
        case 'copilot': setModernStudioTab('copilot'); setModernStudioOpen(true); return;
        case 'tinker': launchFlagshipDesktop('vista', () => openTinker()); return;
        case 'hearts': launchFlagshipDesktop('7', () => openHearts()); return;
        case 'inkball': launchFlagshipDesktop('vista', () => openInkBall()); return;
        case 'mahjong': launchFlagshipDesktop('7', () => openMahjongTitans()); return;
        case 'hover': launchFlagshipDesktop('95', () => openHoverGame()); return;
        case 'dxdiag': launchFlagshipDesktop(selectedEra, () => openDxDiag()); return;
        case 'mail-oe': launchFlagshipDesktop('xp', () => openMailClient('oe')); return;
        case 'mail-winmail': launchFlagshipDesktop('vista', () => openMailClient('winmail')); return;
        default:
          launchFlagshipDesktop(item.targetEra ?? selectedEra, () => openSoundSchemeStudio());
          return;
      }
    }
    launchFlagshipDesktop(item.targetEra ?? selectedEra);
  };

  const formatMediaSec = (sec: number): string => {
    if (!Number.isFinite(sec) || sec <= 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const jukeboxPlaylist = useMemo(() => {
    const localTracks = mediaLib.tracks.filter((t) => t.source === 'local' && t.kind === 'audio');
    const msOrder = ['canyon-mid', 'passport-mid', 'clouds-mid', 'onestop-mid', 'xp-welcome-wma', 'flourish-mid', 'town-mid'];
    const orderedBuiltins = [
      ...msOrder.map((id) => MUSEUM_SYNTH_TRACKS.find((t) => t.id === id)).filter((x): x is (typeof MUSEUM_SYNTH_TRACKS)[number] => Boolean(x)),
      ...MUSEUM_SYNTH_TRACKS.filter((t) => !msOrder.includes(t.id)),
    ].map((t) => ({
      id: t.id,
      title: t.title,
      artist: t.artist,
      durationSec: t.durationSec,
      isLocal: false,
      url: '',
      kind: 'audio' as const,
    }));
    const localMapped = localTracks.map((t) => ({
      id: t.id,
      title: t.title,
      artist: t.artist,
      durationSec: t.durationSec,
      isLocal: true,
      url: t.url,
      kind: t.kind,
    }));
    return [...localMapped, ...orderedBuiltins];
  }, [mediaLib.tracks]);

  const playJukeboxItem = (item: { id: string; title: string; isLocal: boolean; url: string }) => {
    setMmTrackId(item.id);
    setMmCurTime(0);
    if (item.isLocal && item.url) {
      setMmCustomUrl(item.url);
      setMmCustomTitle(item.title);
      setMmCustomKind('audio');
    } else {
      setMmCustomUrl(null);
      setMmCustomTitle(null);
      setMmCustomKind('audio');
    }
    const targetUrl = item.isLocal && item.url ? item.url : getMuseumTrackUrl(item.id);
    window.setTimeout(() => {
      const el = mmMediaRef.current;
      if (el) {
        el.src = targetUrl;
        mmDspRef.current?.connectElement(el);
        void el.play().then(() => setMmPlaying(true)).catch(() => setMmPlaying(false));
      }
    }, 30);
  };

  const stepJukeboxTrack = (delta: number) => {
    if (jukeboxPlaylist.length === 0) return;
    const idx = Math.max(0, jukeboxPlaylist.findIndex((t) => t.id === mmTrackId));
    const next = jukeboxPlaylist[(idx + delta + jukeboxPlaylist.length) % jukeboxPlaylist.length];
    if (next) playJukeboxItem(next);
  };

  const triggerMobileSound = (profileId: EraSoundId, ev: SoundEventKey, label: string) => {
    try {
      soundEngine.unlock();
      soundEngine.syncVolume();
      soundEngine.playEvent(ev, profileId, true);
    } catch {
      /* ignore */
    }
    setMmLastSoundLabel(`${profileId.toUpperCase()} · ${label}`);
  };

  return (
    <div
      ref={rootScrollRef}
      dir={isFa ? 'rtl' : 'ltr'}
      data-std-cursor="true"
      className="mobile-companion-scroll fixed inset-0 z-[11950] overflow-x-hidden text-slate-100 bg-[#060A14]"
      style={{
        fontFamily: isFa
          ? 'Vazirmatn, Tahoma, Segoe UI, system-ui, sans-serif'
          : 'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
      }}
    >
      <style>{MOBILE_EQ_CSS}</style>

      {/* Dynamic Ambient Era Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
          backgroundSize: '30px 30px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-24 -left-20 w-72 h-72 rounded-full blur-3xl opacity-30 transition-colors duration-500"
        style={{ background: meta.accentHex }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-24 -right-20 w-72 h-72 rounded-full blur-3xl opacity-25 transition-colors duration-500"
        style={{ background: meta.accentHex }}
      />

      <div
        className={`relative z-10 mx-auto w-full min-h-full px-3.5 py-3 pb-24 flex flex-col gap-3 ${
          isLandscapeSplit ? 'max-w-4xl' : 'max-w-md'
        }`}
      >
        {/* Top Executive Bar */}
        <header className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="p-1.5 rounded-xl bg-white/[0.07] border shrink-0 transition-colors duration-300"
              style={{ borderColor: `${meta.accentHex}60` }}
            >
              <EraWindowsLogo era={selectedEra} size={26} active />
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-extrabold text-white truncate leading-tight">
                {isFa ? CREATOR_META.museumNameFa : CREATOR_META.museumNameEn}
              </div>
              <div
                className="text-[10px] font-bold truncate leading-tight mt-0.5"
                style={{ color: meta.accentHex }}
              >
                {isFa ? CREATOR_META.editionBadgeFa : CREATOR_META.editionBadgeEn}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0" dir="ltr">
            <div className="inline-flex rounded-full bg-white/10 border border-white/15 p-0.5 text-[10.5px]">
              <button
                type="button"
                onClick={() => setLang('fa')}
                className={`px-2 py-0.5 rounded-full cursor-pointer transition-colors ${
                  isFa ? 'bg-sky-500 text-white font-bold' : 'text-slate-300'
                }`}
              >
                FA
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-0.5 rounded-full cursor-pointer transition-colors ${
                  !isFa ? 'bg-sky-500 text-white font-bold' : 'text-slate-300'
                }`}
              >
                EN
              </button>
            </div>
            <button
              type="button"
              data-testid="mobile-welcome-btn"
              onClick={() => openWelcomeGuide()}
              aria-label={isFa ? 'تالار خوش‌آمدگویی' : 'Welcome Atrium'}
              title={isFa ? 'تالار خوش‌آمدگویی' : 'Welcome Atrium'}
              className="w-8 h-8 rounded-full bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 flex items-center justify-center text-sky-200 cursor-pointer"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 7.2L8 2.4l6 4.8" />
                <path d="M3.5 6.8V13.5h9V6.8" />
              </svg>
            </button>
            <button
              type="button"
              onClick={onOpenAbout}
              aria-label={isFa ? 'درباره موزه' : 'About Museum'}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-slate-100 cursor-pointer"
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="8" cy="8" r="5.8" />
                <path d="M8 7.5v3.6M8 5h.01" />
              </svg>
            </button>
          </div>
        </header>

        {/* Prominent Mobile Spotlight Quick-Search Bar (84+ Live Actions) */}
        <button
          type="button"
          data-testid="mobile-spotlight-trigger"
          onClick={() => {
            setSpotlightQuery('');
            setSpotlightCat('all');
            setSpotlightOpen(true);
          }}
          className="w-full min-h-[42px] px-3 rounded-2xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/15 flex items-center justify-between gap-2 text-start cursor-pointer transition-colors"
          style={{ borderColor: `${meta.accentHex}55` }}
        >
          <span className="flex items-center gap-2 min-w-0 text-xs text-slate-200">
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke={meta.accentHex} strokeWidth="2" aria-hidden="true" className="shrink-0">
              <circle cx="7" cy="7" r="4.5" />
              <path d="M10.5 10.5L14 14" strokeLinecap="round" />
            </svg>
            <span className="truncate font-medium">
              {isFa ? `جستجو در موزه (${COMMAND_CATALOG.length}+ بازی، سایت و ابزار)...` : `Search Museum (${COMMAND_CATALOG.length}+ games, sites & tools)...`}
            </span>
          </span>
          <span
            className="shrink-0 px-2 py-0.5 rounded-full text-[9.5px] font-bold border"
            style={{ color: meta.accentHex, borderColor: `${meta.accentHex}66`, background: `${meta.accentHex}1C` }}
          >
            {isFa ? 'اسپات‌لایت' : 'Spotlight'}
          </span>
        </button>

        {/* Artistic Desktop-Experience Notice */}
        <section
          className="p-3 rounded-2xl border backdrop-blur-md transition-colors duration-300"
          style={{
            background: `linear-gradient(135deg, ${meta.accentHex}16, rgba(15, 23, 42, 0.78))`,
            borderColor: `${meta.accentHex}45`,
          }}
        >
          <div className="flex items-start gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
              style={{
                background: `${meta.accentHex}22`,
                borderColor: `${meta.accentHex}55`,
                color: meta.accentHex,
              }}
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="2.5" y="4" width="19" height="12.5" rx="2" />
                <path d="M8 20h8M12 16.5V20" />
                <path d="M9.5 9.2v2.1M12 8v4.5M14.5 9.2v2.1" />
              </svg>
            </div>
            <p className="text-[11.5px] leading-relaxed text-slate-200 flex-1">
              {isFa ? (
                <>
                  برای تجربه کامل فیزیک پنجره‌ها، دسکتاپ، سگ زرد XP و تمام جزئیات صوتی، بهترین حالت اجرا روی{' '}
                  <strong className="text-white">دسکتاپ با صدای باز</strong> است — اما همین‌جا روی موبایل هم می‌توانید ۹ نسل را کاوش کنید، صداها را بشنوید و کارت کلکسیونی خودتان را بسازید!
                </>
              ) : (
                <>
                  For full multi-window physics, desktop shortcuts, Rover &amp; complete acoustics, experience this on{' '}
                  <strong className="text-white">Desktop with Sound ON</strong> — or explore all 9 eras, audition authentic chimes, and craft your Collector Card right here!
                </>
              )}
            </p>
          </div>
          {showInAppBar && (
            <div className="mt-2 pt-2 border-t border-white/10 space-y-2">
              <div className="flex items-center gap-1.5 text-[10.5px] text-amber-200">
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
                  <path d="M8 2.2 14 13H2L8 2.2Z" />
                  <path d="M8 6.4v3M8 11h.01" />
                </svg>
                <span>
                  {isFa
                    ? `مرورگر داخلی ${inAppInfo.isInApp ? inAppInfo.name : vp.browserFamily} شناسایی شد؛ برای بهترین تجربه دسکتاپ یا دانلود PNG می‌توانید همین حالا سیستم‌عامل تطبیقی را باز کنید یا لینک را برای لپ‌تاپ بفرستید.`
                    : `${inAppInfo.isInApp ? inAppInfo.name : vp.browserFamily} in-app browser detected — launch the adaptive full OS here or send the link to your laptop.`}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={handleEnterDesktop}
                  className="min-h-[36px] px-3 rounded-xl bg-sky-500/25 hover:bg-sky-500/35 border border-sky-400/50 text-[10.5px] font-bold text-white cursor-pointer"
                >
                  {isFa ? 'ورود به سیستم‌عامل تطبیقی' : 'Launch Adaptive Full OS'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
                      void handleNativeShare();
                    } else {
                      void handleCopyDesktopLink();
                    }
                  }}
                  className="min-h-[36px] px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-[10.5px] font-semibold text-slate-100 cursor-pointer"
                >
                  {copied
                    ? isFa
                      ? 'لینک کپی شد'
                      : 'Link Copied'
                    : isFa
                      ? 'ارسال لینک برای لپ‌تاپ'
                      : 'Share for Laptop'}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Swipeable 9-Era Rail */}
        <section className="w-full">
          <div
            ref={pillStripRef}
            dir="ltr"
            className="flex items-center gap-1.5 overflow-x-auto scrollbar-none snap-x snap-mandatory py-1"
          >
            {ERA_ORDER.map((id) => {
              const item = ERA_MUSEUM_META[id];
              const active = selectedEra === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-mmc-pill={id}
                  onClick={() => setSelectedEra(id)}
                  className="snap-center shrink-0 min-w-[60px] px-2 py-1.5 rounded-xl border flex flex-col items-center gap-1 cursor-pointer transition-all"
                  style={
                    active
                      ? {
                          background: `linear-gradient(145deg, ${item.accentHex}38, rgba(15,23,42,0.95))`,
                          borderColor: `${item.accentHex}BB`,
                          boxShadow: `0 0 14px ${item.accentHex}38`,
                        }
                      : {
                          background: 'rgba(12, 20, 37, 0.9)',
                          borderColor: 'rgba(255,255,255,0.1)',
                        }
                  }
                >
                  <EraWindowsLogo era={id} size={20} active={active} />
                  <span className="text-[10px] font-bold text-white leading-none">
                    {id === '95' && active
                      ? win9xEdition === '95'
                        ? '95'
                        : '98 SE'
                      : id === '8' && active
                        ? win8Edition
                        : item.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Adaptive Portrait Stack / Landscape Split-View */}
        <div
          data-testid="mobile-main-grid"
          className={isLandscapeSplit ? 'grid grid-cols-2 gap-3.5 items-start' : 'flex flex-col gap-3'}
        >
        {/* Touch-Swipeable Hero Era Stage Card */}
        <section
          key={selectedEra}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="mmc-stage-in rounded-2xl border bg-[#0B1222]/92 p-3 flex flex-col gap-3 shadow-2xl"
          style={{
            borderColor: `${meta.accentHex}55`,
            boxShadow: `0 16px 46px rgba(0,0,0,0.6), 0 0 34px ${meta.accentHex}1A`,
          }}
        >
          {/* Mini Hardware-Framed Desktop Preview */}
          <div
            dir="ltr"
            className="relative h-36 rounded-xl overflow-hidden border border-white/15 flex flex-col justify-between"
            style={{ background: meta.previewPalette.bg }}
          >
            {/* Top floating swipe chevrons */}
            <button
              type="button"
              onClick={() => stepEra(-1)}
              aria-label="Previous era"
              className="absolute left-1.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-black/50 backdrop-blur border border-white/20 text-white text-sm flex items-center justify-center cursor-pointer"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => stepEra(1)}
              aria-label="Next era"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-black/50 backdrop-blur border border-white/20 text-white text-sm flex items-center justify-center cursor-pointer"
            >
              ›
            </button>

            {/* Simulated Era Window */}
            <div className="relative z-10 mx-auto my-auto w-[72%] rounded-md overflow-hidden shadow-2xl border border-black/45">
              <div
                className="h-5 px-2 flex items-center justify-between text-[9.5px] font-bold"
                style={{
                  background: previewTitleBg,
                  color:
                    (selectedEra === '10' || selectedEra === '11') && darkMode === 0
                      ? '#0F172A'
                      : '#FFFFFF',
                }}
              >
                <span className="truncate">{displayEraName}</span>
                <span className="flex gap-1 opacity-85">
                  <span className="w-1.5 h-1.5 rounded-full bg-white/70" />
                  <span className="w-1.5 h-1.5 rounded-full bg-white/70" />
                </span>
              </div>
              <div
                className="px-2.5 py-3 flex items-center justify-between text-[10px]"
                style={{
                  background:
                    (selectedEra === '10' || selectedEra === '11') && darkMode === 1
                      ? 'rgba(15,23,42,0.92)'
                      : 'rgba(248,250,252,0.94)',
                  color:
                    (selectedEra === '10' || selectedEra === '11') && darkMode === 1
                      ? '#E2E8F0'
                      : '#1E293B',
                }}
              >
                <div className="flex items-center gap-2">
                  <EraWindowsLogo era={selectedEra} size={22} active />
                  <div>
                    <div className="font-bold leading-tight">{displayEraName}</div>
                    <div className="text-[8.5px] opacity-70 font-mono">Build {displayBuild}</div>
                  </div>
                </div>
                <span className="text-[9px] opacity-55">
                  {activeIdx + 1}/{ERA_ORDER.length}
                </span>
              </div>
            </div>

            {/* Simulated Era Taskbar */}
            <div
              className="relative z-10 h-5 px-2 flex items-center justify-between border-t border-white/15"
              style={{ background: previewTaskbarBg }}
            >
              <div className="flex items-center gap-1">
                <EraWindowsLogo era={selectedEra} size={11} active />
                <span className="text-[8.5px] font-bold text-white/90">Start</span>
              </div>
              <span className="text-[8.5px] font-mono text-white/80">
                {selectedEra === '95' && win9xEdition === '98' ? '1998' : meta.year}
              </span>
            </div>
          </div>

          {/* Title, Codename, Tagline */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-white">{displayEraName}</h2>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0"
                style={{
                  background: `${meta.accentHex}22`,
                  borderColor: `${meta.accentHex}60`,
                  color: meta.accentHex,
                }}
              >
                {selectedEra === '95'
                  ? win9xEdition === '95'
                    ? 'Chicago'
                    : 'Memphis'
                  : selectedEra === '8'
                    ? win8Edition === '8'
                      ? 'Windows 8'
                      : 'Blue'
                    : meta.codename}
              </span>
            </div>
            <p className="mt-1 text-[11.5px] text-slate-300 leading-relaxed">
              {isFa ? meta.eraTagline.fa : meta.eraTagline.en}
            </p>
          </div>

          {/* Live Variant Switchers (Era-Native) */}
          {(selectedEra === '95' || selectedEra === 'xp' || selectedEra === '8' || selectedEra === '10' || selectedEra === '11') && (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[10.5px] text-slate-400 font-semibold">
                {isFa ? 'نسخه / تم زنده:' : 'Live Variant:'}
              </span>
              {selectedEra === '95' && (
                <div dir="ltr" className="inline-flex rounded-lg bg-black/45 border border-white/15 p-0.5 text-[10.5px]">
                  {(['95', '98'] as const).map((ed) => (
                    <button
                      key={ed}
                      type="button"
                      onClick={() => onChangeWin9xEdition(ed)}
                      className={`px-2.5 py-0.5 rounded-md cursor-pointer ${
                        win9xEdition === ed ? 'bg-sky-500 text-white font-bold' : 'text-slate-300'
                      }`}
                    >
                      {ed === '95' ? 'Win 95' : '98 SE'}
                    </button>
                  ))}
                </div>
              )}
              {selectedEra === 'xp' && (
                <div dir="ltr" className="inline-flex flex-wrap justify-end rounded-lg bg-black/45 border border-white/15 p-0.5 text-[9.5px] gap-0.5">
                  {(
                    [
                      { id: 'Luna Blue', label: 'Blue', dot: '#3B82F6' },
                      { id: 'Olive Green', label: 'Olive', dot: '#849A4B' },
                      { id: 'Silver', label: 'Silver', dot: '#CBD5E1' },
                      { id: 'Royale', label: 'Royale', dot: '#1D4ED8' },
                      { id: 'Windows Classic', label: 'Classic', dot: '#D4D0C8' },
                    ] as const
                  ).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setXpVariant(v.id)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer ${
                        xpVariant === v.id ? 'bg-white/20 text-white font-bold' : 'text-slate-300'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full" style={{ background: v.dot }} />
                      <span>{v.label}</span>
                    </button>
                  ))}
                </div>
              )}
              {selectedEra === '8' && (
                <div dir="ltr" className="inline-flex rounded-lg bg-black/45 border border-white/15 p-0.5 text-[10.5px]">
                  {(['8', '8.1'] as const).map((ed) => (
                    <button
                      key={ed}
                      type="button"
                      onClick={() => onChangeWin8Edition(ed)}
                      className={`px-2.5 py-0.5 rounded-md cursor-pointer ${
                        win8Edition === ed ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-300'
                      }`}
                    >
                      Win {ed}
                    </button>
                  ))}
                </div>
              )}
              {(selectedEra === '10' || selectedEra === '11') && (
                <div dir="ltr" className="inline-flex rounded-lg bg-black/45 border border-white/15 p-0.5 text-[10.5px]">
                  <button
                    type="button"
                    onClick={() => setDarkMode(0)}
                    className={`px-2.5 py-0.5 rounded-md cursor-pointer ${
                      darkMode === 0 ? 'bg-white text-slate-950 font-bold' : 'text-slate-300'
                    }`}
                  >
                    Light
                  </button>
                  <button
                    type="button"
                    onClick={() => setDarkMode(1)}
                    className={`px-2.5 py-0.5 rounded-md cursor-pointer ${
                      darkMode === 1 ? 'bg-sky-500 text-white font-bold' : 'text-slate-300'
                    }`}
                  >
                    Dark
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Compact Hardware Spec Strip */}
          <div className="grid grid-cols-3 gap-1.5 text-[10px]">
            {[
              { k: 'CPU', v: meta.historicalSpecs.cpu },
              { k: 'RAM', v: meta.historicalSpecs.ram },
              { k: isFa ? 'ساخت' : 'Build', v: displayBuild },
            ].map((s) => (
              <div key={s.k} className="px-2 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 min-w-0">
                <div className="text-[8.5px] text-slate-400 uppercase">{s.k}</div>
                <div className="font-bold text-white truncate mt-0.5">{s.v}</div>
              </div>
            ))}
          </div>

          {/* Primary Audio Audition Button (iOS-Safe Sync Unlock) */}
          <button
            type="button"
            onClick={handleAudition}
            className="w-full py-2.5 px-3 rounded-xl border text-xs font-bold text-white flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] transition-transform"
            style={{
              background: auditioning
                ? `linear-gradient(135deg, ${meta.accentHex}, #059669)`
                : `linear-gradient(135deg, ${meta.accentHex}38, rgba(30,41,59,0.9))`,
              borderColor: `${meta.accentHex}88`,
              boxShadow: auditioning ? `0 0 22px ${meta.accentHex}66` : undefined,
            }}
          >
            {auditioning ? (
              <span className="inline-flex items-end gap-0.5 h-4" aria-hidden="true">
                <span className="w-1 bg-white rounded-full mmc-eq-1" />
                <span className="w-1 bg-white rounded-full mmc-eq-2" />
                <span className="w-1 bg-white rounded-full mmc-eq-3" />
              </span>
            ) : (
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 6.5h2.4l3-2.5v8l-3-2.5H3V6.5Z" />
                <path d="M11.2 5.2a3.8 3.8 0 0 1 0 5.6M13 3.6a6 6 0 0 1 0 8.8" />
              </svg>
            )}
            <span>
              {auditioning
                ? isFa
                  ? 'در حال پخش صدای اصیل...'
                  : 'Playing Authentic Chime...'
                : isFa
                  ? 'شنیدن صدای اصیل این نسل'
                  : 'Audition Startup Chime'}
            </span>
          </button>
        </section>

        {/* 3 Peak-Detail Action Tiles */}
        <div className="flex flex-col gap-3 min-w-0">
        <section className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => {
              const targetEra: ClassicEraId =
                selectedEra === '1.0' || selectedEra === '3.1' || selectedEra === '95' || selectedEra === 'xp'
                  ? selectedEra
                  : 'xp';
              setWebEra(targetEra);
              setWebInitialUrl(
                targetEra === '1.0'
                  ? 'bbs://compuserve.1985'
                  : targetEra === '3.1'
                    ? 'http://info.cern.ch'
                    : targetEra === '95'
                      ? 'http://www.yahoo.com'
                      : 'http://www.google.com',
              );
              setWebSheetOpen(true);
            }}
            className="w-full p-3 rounded-2xl bg-cyan-500/18 hover:bg-cyan-500/28 border border-cyan-400/50 flex items-center justify-between gap-2 text-start cursor-pointer active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/25 border border-cyan-400/50 flex items-center justify-center text-cyan-200 shrink-0">
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="8" cy="8" r="5.6" />
                  <path d="M2.6 8h10.8M8 2.4a8 8 0 0 1 0 11.2M8 2.4a8 8 0 0 0 0 11.2" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {isFa ? 'ماشین زمان وب کلاسیک (۱۹۸۵–۲۰۰۶)' : 'Classic Web Time Machine (1985–2006)'}
                </div>
                <div className="text-[10px] text-cyan-200/90 truncate">
                  {isFa ? 'BBS 85 · CERN · Yahoo 98 · GeoCities · Google 03 · Hotmail 2MB' : 'All 7 live retro sites + IE6 toolbars & 56k loader'}
                </div>
              </div>
            </div>
            <span className="text-cyan-200 text-sm shrink-0">{isFa ? '←' : '→'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setHwWeiDone(false);
              setHwWeiPct(0);
              setHwLabOpen(true);
            }}
            className="w-full p-3 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 flex items-center justify-between gap-2 text-start cursor-pointer active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-500/25 border border-amber-400/50 flex items-center justify-center text-amber-200 shrink-0">
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="4" y="4" width="8" height="8" rx="1.2" />
                  <path d="M6 2v2M10 2v2M6 12v2M10 12v2M2 6h2M2 10h2M12 6h2M12 10h2" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {isFa ? 'آزمایشگاه سخت‌افزار و هسته ۹ نسل' : '9-Era Hardware & Kernel Lab'}
                </div>
                <div className="text-[10px] text-amber-200/90 truncate">
                  {isFa ? 'Device Manager · بنچمارک زنده WEI · مقایسه ۹ نسل' : 'Device Manager · Live WEI Benchmark · Spec Compare'}
                </div>
              </div>
            </div>
            <span className="text-amber-200 text-sm shrink-0">{isFa ? '←' : '→'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTermSheetOpen(true)}
            className="w-full p-3 rounded-2xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-500/40 flex items-center justify-between gap-2 text-start cursor-pointer active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-slate-950 border border-sky-400/45 flex items-center justify-center text-sky-300 shrink-0">
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" />
                  <path d="M4.5 6l2.5 2-2.5 2M8 10h3.5" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {isFa ? 'ترمینال زنده و اسکریپت (.bat)' : 'Live Touch Terminal'}
                </div>
                <div className="text-[10px] text-slate-300 truncate">
                  {isFa
                    ? 'MS-DOS · CMD · PowerShell · اجرای زنده Welcome_Script.bat'
                    : 'MS-DOS · CMD · PowerShell · Run .bat & VFS commands'}
                </div>
              </div>
            </div>
            <span className="text-sky-300 text-sm shrink-0">{isFa ? '←' : '→'}</span>
          </button>

          <button
            type="button"
            onClick={() => setVfsSheetOpen(true)}
            className="w-full p-3 rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 flex items-center justify-between gap-2 text-start cursor-pointer active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-sky-500/25 border border-sky-400/45 flex items-center justify-center text-sky-200 shrink-0">
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M1.8 4h4.5l1.4 1.6h6.5v6.9H1.8z" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {isFa ? 'فایل‌های سیستم و دفترچه (VFS Studio)' : 'VFS Files & Touch Notepad'}
                </div>
                <div className="text-[10px] text-sky-200/85 truncate">
                  {isFa
                    ? `${Object.keys(vfs.nodes).length} مورد · ویرایش، آپلود و والپیپر زنده`
                    : `${Object.keys(vfs.nodes).length} items · Edit, Import from Phone & Wallpaper`}
                </div>
              </div>
            </div>
            <span className="text-sky-200 text-sm shrink-0">{isFa ? '←' : '→'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMediaSheetOpen(true)}
            className="w-full p-3 rounded-2xl bg-violet-500/18 hover:bg-violet-500/28 border border-violet-400/50 flex items-center justify-between gap-2 text-start cursor-pointer active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-violet-500/25 border border-violet-400/50 flex items-center justify-center text-violet-200 shrink-0">
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 12V3.5l7-1.5V10" />
                  <circle cx="4.5" cy="12" r="1.5" />
                  <circle cx="11.5" cy="10" r="1.5" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {isFa ? 'استودیوی صوت، ۱۰ صدا و Winamp' : 'Media, Sound Studio & Winamp'}
                </div>
                <div className="text-[10px] text-violet-200/90 truncate">
                  {isFa ? '۱۰ پروفایل صدا + Glass/Pearl · ۷ آهنگ تاریخی · EQ' : '10 era chimes + Glass/Pearl · 7 MS synth tracks · EQ'}
                </div>
              </div>
            </div>
            <span className="text-violet-200 text-sm shrink-0">{isFa ? '←' : '→'}</span>
          </button>

          <button
            type="button"
            onClick={() => setCreativeOpen(true)}
            className="w-full p-3 rounded-2xl bg-amber-500/18 hover:bg-amber-500/28 border border-amber-400/50 flex items-center justify-between gap-2 text-start cursor-pointer active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-500/25 border border-amber-400/50 flex items-center justify-center text-amber-200 shrink-0">
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11.8 2.2l2 2-7.8 7.8-2.6.6.6-2.6 7.8-7.8Z" />
                  <path d="M3 13.5h10" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {isFa ? 'استودیوی خلاقیت (نقاشی، یادداشت، ماشین‌حساب)' : 'Creative Studio (Paint, Sticky & Calc)'}
                </div>
                <div className="text-[10px] text-amber-200/90 truncate">
                  {isFa ? 'نقاشی لمسی + Flood Fill، یادداشت چسبان و ماشین‌حساب' : 'Touch Flood Fill Paint, synced Sticky Notes & Calculator'}
                </div>
              </div>
            </div>
            <span className="text-amber-200 text-sm shrink-0">{isFa ? '←' : '→'}</span>
          </button>

          <button
            type="button"
            onClick={() => setProUtilOpen(true)}
            className="w-full p-3 rounded-2xl bg-cyan-500/18 hover:bg-cyan-500/28 border border-cyan-400/50 flex items-center justify-between gap-2 text-start cursor-pointer active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/25 border border-cyan-400/50 flex items-center justify-center text-cyan-200 shrink-0">
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="2" width="5" height="5" />
                  <rect x="9" y="2" width="5" height="5" />
                  <rect x="9" y="9" width="5" height="5" />
                  <rect x="2" y="9" width="5" height="5" strokeDasharray="2 1" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {isFa ? 'آزمایشگاه ابزارهای حرفه‌ای (RegEdit، Defrag، CharMap)' : 'Pro Utilities Lab (RegEdit, Defrag & CharMap)'}
                </div>
                <div className="text-[10px] text-cyan-200/90 truncate">
                  {isFa ? 'تنظیمات زنده رجیستری، گرید Win 98 و نویسه‌های فارسی' : 'Live OS tweaks, Win 98 cluster grid & non-emoji CharMap'}
                </div>
              </div>
            </div>
            <span className="text-cyan-200 text-sm shrink-0">{isFa ? '←' : '→'}</span>
          </button>

          <button
            type="button"
            onClick={() => setArcadeOpen(true)}
            className="w-full p-3 rounded-2xl bg-rose-500/18 hover:bg-rose-500/28 border border-rose-400/50 flex items-center justify-between gap-2 text-start cursor-pointer active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-rose-500/25 border border-rose-400/50 flex items-center justify-center text-rose-200 shrink-0">
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="1.8" y="4.2" width="12.4" height="7.6" rx="2.8" />
                  <path d="M5.2 6.8v2.4M4 8h2.4" />
                  <circle cx="10.2" cy="7.4" r="0.6" fill="currentColor" />
                  <circle cx="11.8" cy="8.6" r="0.6" fill="currentColor" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {isFa ? 'تالار بازی‌های کلاسیک (Retro Arcade)' : 'Retro Arcade (Minesweeper, Solitaire & SkiFree)'}
                </div>
                <div className="text-[10px] text-rose-200/90 truncate">
                  {isFa ? 'مین‌روب لمسی، سولیتر با آبشار کارت و اسکی ۱۹۹۱' : 'Touch Dig/Flag, Klondike Cascade & 60fps Yeti Chase'}
                </div>
              </div>
            </div>
            <span className="text-rose-200 text-sm shrink-0">{isFa ? '←' : '→'}</span>
          </button>

          <button
            type="button"
            onClick={() => setQuestsSocialOpen(true)}
            className="w-full p-3 rounded-2xl bg-indigo-500/18 hover:bg-indigo-500/28 border border-indigo-400/50 flex items-center justify-between gap-2 text-start cursor-pointer active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/25 border border-indigo-400/50 flex items-center justify-center text-indigo-200 shrink-0">
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M8 1.5l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.2l-3.8 2.1.7-4.3-3.1-3 4.3-.6L8 1.5Z" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {isFa ? 'ماموریت‌ها، چت ۵ نسلی و آرشیو ZIP' : 'Quests, 5-Gen Messenger & .ZIP'}
                </div>
                <div className="text-[10px] text-indigo-200/90 truncate">
                  {isFa ? 'ICQ · Yahoo! 7.0 · MSN · Skype · Teams + ZIP' : 'ICQ 98b · Yahoo! 7.0 · MSN · Skype · Teams + ZIP'}
                </div>
              </div>
            </div>
            <span className="text-indigo-200 text-sm shrink-0">{isFa ? '←' : '→'}</span>
          </button>

          <button
            type="button"
            onClick={() => setClassicsOpen(true)}
            className="w-full p-3 rounded-2xl bg-teal-500/18 hover:bg-teal-500/28 border border-teal-400/50 flex items-center justify-between gap-2 text-start cursor-pointer active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-teal-500/25 border border-teal-400/50 flex items-center justify-center text-teal-200 shrink-0">
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="2.5" width="12" height="11" rx="2" />
                  <circle cx="8" cy="8" r="2.6" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {isFa ? 'میراث کلاسیک ۱۹۸۵–۲۰۰۵ (Pinball، Reversi، Cardfile)' : 'Early Era Classics (Pinball, Reversi & Cardfile)'}
                </div>
                <div className="text-[10px] text-teal-200/90 truncate">
                  {isFa ? 'پینبال ۶۰fps، هوش مصنوعی Alpha-Beta و شماره‌گیر DTMF' : '60fps Pinball physics, Alpha-Beta AI & DTMF dialer'}
                </div>
              </div>
            </div>
            <span className="text-teal-200 text-sm shrink-0">{isFa ? '←' : '→'}</span>
          </button>

          <button
            type="button"
            onClick={() => setModernStudioOpen(true)}
            className="w-full p-3 rounded-2xl bg-purple-500/18 hover:bg-purple-500/28 border border-purple-400/50 flex items-center justify-between gap-2 text-start cursor-pointer active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-purple-500/25 border border-purple-400/50 flex items-center justify-center text-purple-200 shrink-0">
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2 8.5h12l-1.5 5h-9Z" />
                  <path d="M3.5 8.5a4.5 4.5 0 0 1 9 0" />
                  <circle cx="8" cy="3" r="1" fill="currentColor" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {isFa ? 'استودیوی مدرن ویستا تا ۱۱' : 'Modern Era Studio (Vista-11)'}
                </div>
                <div className="text-[10px] text-purple-200/90 truncate">
                  {isFa ? 'Comfy Cakes، والپیپر زنده DreamScene و کلیپ‌بورد' : 'Comfy Cakes, DreamScene & Clipboard History'}
                </div>
              </div>
            </div>
            <span className="text-purple-200 text-sm shrink-0">{isFa ? '←' : '→'}</span>
          </button>

          {/* v3.0 Flagships (5G–5H) Quick Launch Tiles */}
          <div className="p-2.5 rounded-2xl bg-white/[0.04] border border-white/12 space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[11px] font-bold text-white">
                {isFa ? 'شاهکارهای نسخه کلکسیونی (5G–5H)' : "Collector's Flagships (5G–5H)"}
              </span>
              <span className="text-[9.5px] font-mono text-sky-300">7 Apps</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {([
                { id: 'fl-tinker', icon: 'tinker' as const, labelEn: 'Microsoft Tinker', labelFa: 'تینکر ۲.۵ بعدی', era: 'vista' as EraId, accent: '#F59E0B', run: () => openTinker() },
                { id: 'fl-hearts', icon: 'hearts' as const, labelEn: 'Microsoft Hearts', labelFa: 'بازی ورق هارتز', era: '7' as EraId, accent: '#EF4444', run: () => openHearts() },
                { id: 'fl-inkball', icon: 'inkball' as const, labelEn: 'InkBall', labelFa: 'اینک‌بال', era: 'vista' as EraId, accent: '#A855F7', run: () => openInkBall() },
                { id: 'fl-mahjong', icon: 'mahjong' as const, labelEn: 'Mahjong Titans', labelFa: 'ماهجونگ تایتانز', era: '7' as EraId, accent: '#10B981', run: () => openMahjongTitans() },
                { id: 'fl-hover', icon: 'hover' as const, labelEn: 'Hover! 1995', labelFa: 'بازی Hover! 1995', era: '95' as EraId, accent: '#22D3EE', run: () => openHoverGame() },
                { id: 'fl-dxdiag', icon: 'dxdiag' as const, labelEn: 'DxDiag 3D Cube', labelFa: 'تست DxDiag 3D', era: 'xp' as EraId, accent: '#38BDF8', run: () => openDxDiag() },
                { id: 'fl-mail', icon: 'outlookexpress' as const, labelEn: 'Outlook / Mail', labelFa: 'ایمیل کلاسیک', era: 'xp' as EraId, accent: '#3B82F6', run: () => openMailClient('oe') },
              ]).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => launchFlagshipDesktop(item.era, item.run)}
                  className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 flex items-center gap-2 text-start cursor-pointer active:scale-[0.98] transition-all min-w-0"
                >
                  <span
                    className="w-7 h-7 rounded-lg flex items-center justify-center border shrink-0"
                    style={{ borderColor: `${item.accent}66`, background: `${item.accent}22` }}
                  >
                    <AppSpecificIcon id={item.icon} size={17} era={item.era} />
                  </span>
                  <span className="text-[10.5px] font-bold text-white truncate">
                    {isFa ? item.labelFa : item.labelEn}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenCollectorStudio(selectedEra)}
            className="w-full p-3 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 flex items-center justify-between gap-2 text-start cursor-pointer active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/25 border border-emerald-400/45 flex items-center justify-center text-emerald-200 shrink-0">
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="1.8" y="3.2" width="12.4" height="9.6" rx="1.6" />
                  <path d="M4.6 6.8h3M4.6 9.4h6.8M10.4 6.5l.8.8 1.5-1.5" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {isFa ? 'استودیوی کارت کلکسیونی ۳بعدی' : '3D Collector Card Studio'}
                </div>
                <div className="text-[10px] text-emerald-200/85 truncate">
                  {isFa ? 'ساخت و ذخیره PNG اختصاصی ۱۸۰۰×۱۱۲۵' : 'Customize & save 1800×1125 PNG keepsake'}
                </div>
              </div>
            </div>
            <span className="text-emerald-200 text-sm shrink-0">{isFa ? '←' : '→'}</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenAbout}
              className="p-2.5 rounded-2xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/35 flex flex-col gap-1 text-start cursor-pointer active:scale-[0.99] transition-all"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#A5B4FC" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="8" cy="8" r="5.8" />
                <path d="M8 7.5v3.6M8 5h.01" />
              </svg>
              <div className="text-[11px] font-bold text-white">
                {isFa ? 'معماری و درباره موزه' : 'About & Blueprint'}
              </div>
              <div className="text-[9.5px] text-indigo-200/80">
                {isFa ? 'مدل‌ها و خالق اثر' : 'Orchestrator & Creator'}
              </div>
            </button>

            <button
              type="button"
              onClick={handleCopyDesktopLink}
              className="p-2.5 rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 flex flex-col gap-1 text-start cursor-pointer active:scale-[0.99] transition-all"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#7DD3FC" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6.5 9.5 9.5 6.5M5 11a2.4 2.4 0 0 1 0-3.4l1.2-1.2M11 5a2.4 2.4 0 0 1 0 3.4L9.8 9.6" />
              </svg>
              <div className="text-[11px] font-bold text-white">
                {copied
                  ? isFa
                    ? 'لینک کپی شد!'
                    : 'Link Copied!'
                  : isFa
                    ? 'کپی لینک برای دسکتاپ'
                    : 'Copy Desktop Link'}
              </div>
              <div className="text-[9.5px] text-sky-200/80">
                {isFa ? `لینک مستقیم ${meta.shortName}` : `Direct ${meta.shortName} link`}
              </div>
            </button>
          </div>

          {canShare && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="w-full py-2 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[11px] font-semibold text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="3.5" r="1.7" />
                <circle cx="4" cy="8" r="1.7" />
                <circle cx="12" cy="12.5" r="1.7" />
                <path d="M5.5 7.2l5-2.9M5.5 8.8l5 2.9" />
              </svg>
              <span>{isFa ? 'اشتراک‌گذاری موزه ویندوز' : 'Share Windows Museum'}</span>
            </button>
          )}
        </section>

        {/* Bottom Executive Action: Enter Full Desktop Mode */}
        <div className="mt-auto pt-1 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleEnterDesktop}
            className="w-full py-3 px-4 rounded-2xl text-xs font-extrabold text-white flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] transition-all border"
            style={{
              background: meta.gradientCss,
              borderColor: `${meta.accentHex}99`,
              boxShadow: `0 8px 26px ${meta.accentHex}44`,
            }}
          >
            <EraWindowsLogo era={selectedEra} size={18} active />
            <span>
              {isFa
                ? 'ورود به محیط کامل دسکتاپ (حالت لمسی)'
                : 'Enter Full Desktop Mode Anyway'}
            </span>
          </button>
          </div>
          </div>

          {/* Sleek Handle-Only Creator Footer + Microsoft Copyright Tribute */}
          <footer className="flex flex-col items-center gap-2 pb-1 text-[10px]">
            <div className="flex items-center justify-center gap-2">
              <a
                href={CREATOR_META.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                aria-label={`${CREATOR_META.creatorNameEn} on LinkedIn`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0A66C2]/25 border border-[#0A66C2]/60 text-sky-100 font-semibold"
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
                </svg>
                <span>{CREATOR_META.creatorNameEn}</span>
              </a>
              <a
                href={CREATOR_META.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                aria-label={`${CREATOR_META.githubHandle} on GitHub`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-slate-100 font-semibold"
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z" />
                </svg>
                <span>{CREATOR_META.githubHandle}</span>
              </a>
            </div>
            <div className="flex items-center justify-center gap-1.5 text-[9.5px] text-slate-400 text-center max-w-full px-2">
              <MicrosoftOfficialLogo size={14} className="shrink-0" />
              <span className="leading-snug">
                {isFa
                  ? '© Microsoft Corporation · شبیه‌سازی آموزشی و غیرتجاری'
                  : '© Microsoft Corporation · Non-commercial Educational Simulation'}
              </span>
            </div>
          </footer>
        </div>
      </div>

      {/* Phase 5M: Thumb-Reachable 5-Slot Bottom Navigation Dock */}
      {!spotlightOpen && !webSheetOpen && !hwLabOpen && !vfsSheetOpen && !termSheetOpen && !creativeOpen && !mediaSheetOpen && !proUtilOpen && !arcadeOpen && !questsSocialOpen && !classicsOpen && (
        <nav
          data-testid="mobile-bottom-dock"
          aria-label={isFa ? 'ناوبری سریع موبایل' : 'Mobile quick navigation'}
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed bottom-0 inset-x-0 z-[12100] bg-[#080F1E]/92 backdrop-blur-xl border-t border-white/15 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
        >
          <div className={`mx-auto grid grid-cols-5 gap-1 ${isLandscapeSplit ? 'max-w-2xl' : 'max-w-md'}`}>
            <button
              type="button"
              onClick={() => rootScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
              className="min-h-[44px] px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold text-sky-300 bg-sky-500/12 active:bg-sky-500/25 cursor-pointer"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="2" y="2" width="5" height="5" rx="1" />
                <rect x="9" y="2" width="5" height="5" rx="1" />
                <rect x="2" y="9" width="5" height="5" rx="1" />
                <rect x="9" y="9" width="5" height="5" rx="1" />
              </svg>
              <span className="truncate max-w-full">{isFa ? 'نسل‌ها' : 'Eras'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const targetEra: ClassicEraId =
                  selectedEra === '1.0' || selectedEra === '3.1' || selectedEra === '95' || selectedEra === 'xp'
                    ? selectedEra
                    : 'xp';
                setWebEra(targetEra);
                setWebSheetOpen(true);
              }}
              className="min-h-[44px] px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold text-slate-200 hover:bg-white/10 active:bg-white/15 cursor-pointer"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="8" cy="8" r="5.6" />
                <path d="M2.6 8h10.8M8 2.4a8 8 0 0 1 0 11.2M8 2.4a8 8 0 0 0 0 11.2" />
              </svg>
              <span className="truncate max-w-full">{isFa ? 'وب' : 'Web'}</span>
            </button>

            <button
              type="button"
              onClick={() => setVfsSheetOpen(true)}
              className="min-h-[44px] px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold text-slate-200 hover:bg-white/10 active:bg-white/15 cursor-pointer"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M1.8 4h4.5l1.4 1.6h6.5v6.9H1.8z" />
              </svg>
              <span className="truncate max-w-full">{isFa ? 'فایل و ترمینال' : 'VFS & Term'}</span>
            </button>

            <button
              type="button"
              onClick={() => setHwLabOpen(true)}
              className="min-h-[44px] px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold text-slate-200 hover:bg-white/10 active:bg-white/15 cursor-pointer"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 13V6M8 13V3M13 13V8" />
                <circle cx="3" cy="5" r="1.2" fill="currentColor" stroke="none" />
                <circle cx="8" cy="2.5" r="1.2" fill="currentColor" stroke="none" />
                <circle cx="13" cy="7" r="1.2" fill="currentColor" stroke="none" />
              </svg>
              <span className="truncate max-w-full">{isFa ? 'آزمایشگاه' : 'OS Lab'}</span>
            </button>

            <button
              type="button"
              onClick={handleEnterDesktop}
              className="min-h-[44px] px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-bold text-white border cursor-pointer active:scale-[0.97]"
              style={{
                background: `${meta.accentHex}30`,
                borderColor: `${meta.accentHex}70`,
              }}
            >
              <EraWindowsLogo era={selectedEra} size={15} active />
              <span className="truncate max-w-full">{isFa ? 'سیستم‌عامل' : 'Live OS'}</span>
            </button>
          </div>
        </nav>
      )}

      {/* Phase 5C-2: Mobile Media & Winamp Studio */}
      {mediaSheetOpen && (
        <div
          data-testid="mobile-media-studio"
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-[12385] flex flex-col bg-[#060A14] text-slate-100"
          style={{
            height: 'var(--wm-vh, 100dvh)',
            paddingTop: 'env(safe-area-inset-top, 0px)',
            paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))',
          }}
        >
          <input
            ref={mmFileRef}
            type="file"
            accept="audio/*,video/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                const kind: 'audio' | 'video' = f.type.startsWith('video/') || /\.(mp4|webm)$/i.test(f.name) ? 'video' : 'audio';
                const rid = registerRuntimeMedia(f, f.name, kind);
                const resolved = resolveVfsMediaSource(`__RUNTIME_MEDIA__:${rid}`);
                void ingestLocalMediaFiles([f]);
                setMmCustomKind(kind);
                setMmCustomUrl(resolved.url);
                setMmCustomTitle(f.name);
                setMmPlaying(true);
                window.setTimeout(() => {
                  const el = mmMediaRef.current;
                  if (el) {
                    el.src = resolved.url;
                    if (kind === 'audio') mmDspRef.current?.connectElement(el);
                    void el.play().catch(() => setMmPlaying(false));
                  }
                }, 30);
              }
              e.target.value = '';
            }}
          />

          <div className="shrink-0 px-3 py-2.5 border-b border-white/15 bg-[#0B1222] flex items-center justify-between gap-2">
            <div className="font-bold text-xs truncate">
              {isFa ? 'استودیوی صوت و مدیا موبایل' : 'Mobile Media & Winamp Studio'}
            </div>
            <button type="button" onClick={() => setMediaSheetOpen(false)} className="min-h-[34px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer">
              {isFa ? 'بستن' : 'Close'}
            </button>
          </div>

          <div className="shrink-0 grid grid-cols-3 gap-1.5 p-2 bg-[#0A1120] border-b border-white/10 text-[11px] font-semibold">
            <button type="button" onClick={() => setMediaTab('jukebox')} className={`min-h-[40px] rounded-xl cursor-pointer ${mediaTab === 'jukebox' ? 'bg-violet-500 text-white' : 'bg-white/8 text-slate-200'}`}>
              {isFa ? 'پلیر و MIDI' : 'Jukebox'}
            </button>
            <button type="button" onClick={() => setMediaTab('soundStudio')} className={`min-h-[40px] rounded-xl cursor-pointer ${mediaTab === 'soundStudio' ? 'bg-teal-500 text-slate-950 font-bold' : 'bg-white/8 text-slate-200'}`}>
              {isFa ? '۱۰ صدای ویندوز' : 'Sound Studio'}
            </button>
            <button type="button" onClick={() => setMediaTab('recorder')} className={`min-h-[40px] rounded-xl cursor-pointer ${mediaTab === 'recorder' ? 'bg-violet-500 text-white' : 'bg-white/8 text-slate-200'}`}>
              {isFa ? 'ضبط صدا' : 'Recorder'}
            </button>
          </div>

          {mediaTab === 'jukebox' ? (
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3" dir="ltr">
              {mmCustomKind === 'video' && mmCustomUrl ? (
                <video
                  ref={(el) => { mmMediaRef.current = el; }}
                  src={mmCustomUrl}
                  controls
                  playsInline
                  className="w-full max-h-48 rounded-xl bg-black border border-white/20"
                />
              ) : (
                <>
                  <audio
                    ref={(el) => { mmMediaRef.current = el; }}
                    src={mmCustomUrl ?? getMuseumTrackUrl(mmTrackId)}
                    onTimeUpdate={(e) => setMmCurTime(e.currentTarget.currentTime || 0)}
                    onLoadedMetadata={(e) => setMmDuration(e.currentTarget.duration || 0)}
                    onEnded={() => stepJukeboxTrack(1)}
                    className="hidden"
                  />
                  <canvas ref={mmVizRef} width={320} height={74} className="w-full h-[74px] rounded-xl border border-emerald-400/30 bg-[#070D18]" />
                </>
              )}

              <div className="space-y-1">
                <div className="text-center text-xs font-bold text-emerald-300 truncate">
                  {mmCustomTitle ?? jukeboxPlaylist.find((t) => t.id === mmTrackId)?.title ?? 'CANYON.MID'}
                </div>
                <div className="flex items-center gap-2 text-[9.5px] font-mono text-slate-300">
                  <span>{formatMediaSec(mmCurTime)}</span>
                  <div className="flex-1 h-1.5 rounded-full bg-white/12 overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 transition-all duration-150"
                      style={{ width: `${mmDuration > 0 ? Math.min(100, (mmCurTime / mmDuration) * 100) : 0}%` }}
                    />
                  </div>
                  <span>{formatMediaSec(mmDuration)}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button type="button" onClick={() => stepJukeboxTrack(-1)} className="min-h-[42px] rounded-xl bg-white/10 border border-white/15 font-bold text-xs cursor-pointer">
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const el = mmMediaRef.current;
                    if (!el) return;
                    if (mmPlaying) {
                      el.pause();
                      setMmPlaying(false);
                    } else {
                      if (mmCustomKind === 'audio') mmDspRef.current?.connectElement(el);
                      void el.play().then(() => setMmPlaying(true)).catch(() => setMmPlaying(false));
                    }
                  }}
                  className="min-h-[42px] rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  {mmPlaying ? 'Pause' : 'Play'}
                </button>
                <button type="button" onClick={() => stepJukeboxTrack(1)} className="min-h-[42px] rounded-xl bg-white/10 border border-white/15 font-bold text-xs cursor-pointer">
                  Next
                </button>
              </div>

              <button
                type="button"
                onClick={() => mmFileRef.current?.click()}
                className="w-full min-h-[40px] rounded-xl bg-sky-600 text-white font-bold text-xs cursor-pointer"
              >
                Import Phone MP3 / MP4 (IndexedDB)
              </button>

              <div className="space-y-1.5">
                <div className="text-[10.5px] font-bold opacity-75">10-Band EQ Presets</div>
                <div className="grid grid-cols-3 gap-1.5 text-[10.5px]">
                  {(['flat', 'rock', 'pop', 'techno', 'fullbass', 'classical'] as EqPresetId[]).map((pid) => (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => {
                        setMmEq(pid);
                        const p = EQ_PRESETS[pid];
                        mmDspRef.current?.setAllBands(p.bands, p.preamp);
                      }}
                      className={`min-h-[36px] rounded-lg border font-semibold cursor-pointer ${
                        mmEq === pid ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-white/8 border-white/15'
                      }`}
                    >
                      {EQ_PRESETS[pid].label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[10.5px] font-bold opacity-75">
                  7 Iconic Microsoft Tracks + Library ({jukeboxPlaylist.length})
                </div>
                {jukeboxPlaylist.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => playJukeboxItem(t)}
                    className={`w-full p-2.5 rounded-xl border text-start cursor-pointer flex items-center justify-between gap-2 ${
                      mmTrackId === t.id ? 'bg-violet-500/25 border-violet-400' : 'bg-white/6 border-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{t.title}</div>
                      <div className="text-[10px] opacity-70 truncate">{t.artist}</div>
                    </div>
                    <span className="shrink-0 text-[9.5px] font-mono text-slate-300">
                      {t.isLocal ? 'IDB' : formatMediaSec(t.durationSec)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : mediaTab === 'soundStudio' ? (
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
              <div className="text-[11px] text-slate-300 leading-relaxed">
                {isFa
                  ? 'یک پروفایل صوتی انتخاب کنید و تمام صداهای تاریخی ویندوز (همراه با Glass و Pearl ویستا) را زنده بشنوید:'
                  : 'Pick any of the 10 Windows eras (plus Vista Ultimate Glass & Pearl) and tap an event to audition live:'}
              </div>
              <div className="grid grid-cols-3 gap-1.5" dir="ltr">
                {([
                  ['1.0', 'Win 1.0'],
                  ['3.1', 'Win 3.1'],
                  ['95', 'Win 95'],
                  ['98', '98 SE'],
                  ['xp', 'Win XP'],
                  ['vista', 'Vista'],
                  ['vista-glass', 'Vista Glass'],
                  ['vista-pearl', 'Vista Pearl'],
                  ['7', 'Win 7'],
                  ['8', 'Win 8/8.1'],
                  ['10', 'Win 10'],
                  ['11', 'Win 11'],
                ] as Array<[EraSoundId, string]>).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setMmSelectedSoundId(id);
                      triggerMobileSound(id, 'startup', 'Startup');
                    }}
                    className={`min-h-[40px] px-2 rounded-xl border text-[10.5px] font-bold cursor-pointer transition-colors ${
                      mmSelectedSoundId === id
                        ? 'bg-teal-400 text-slate-950 border-white'
                        : 'bg-white/[0.06] border-white/12 text-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {([
                  ['startup', isFa ? 'صدای شروع (Startup)' : 'Startup Chime'],
                  ['shutdown', isFa ? 'خاموش شدن (Shutdown)' : 'Shutdown Chime'],
                  ['error', isFa ? 'خطا (Critical Stop)' : 'Critical Error'],
                  ['usbInsert', isFa ? 'اتصال USB' : 'USB Connect'],
                  ['recycleBin', isFa ? 'سطل بازیافت' : 'Recycle Bin'],
                  ['notification', isFa ? 'اعلان (Balloon)' : 'Notification'],
                ] as Array<[SoundEventKey, string]>).map(([ev, lbl]) => (
                  <button
                    key={ev}
                    type="button"
                    onClick={() => triggerMobileSound(mmSelectedSoundId, ev, lbl)}
                    className="min-h-[42px] px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-semibold text-white cursor-pointer"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              {mmLastSoundLabel && (
                <div className="p-2 rounded-xl bg-teal-500/15 border border-teal-400/40 text-center text-[11px] font-mono text-teal-200">
                  {mmLastSoundLabel}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  const ctx = getSharedAudioContext();
                  if (!ctx) return;
                  mmRecBufRef.current = createDemoVoiceBuffer(ctx);
                  setMmRecStatus(isFa ? 'کلیپ صوتی نمونه ساخته شد!' : 'Demo voice clip synthesized!');
                }}
                className="w-full min-h-[44px] rounded-xl bg-sky-600 text-white font-bold text-xs cursor-pointer"
              >
                {isFa ? 'ساخت کلیپ صوتی نمونه' : 'Generate Demo Voice Clip'}
              </button>
              <div className="grid grid-cols-3 gap-1.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    const ctx = getSharedAudioContext();
                    if (!ctx || !mmRecBufRef.current) return;
                    const src = ctx.createBufferSource();
                    src.buffer = mmRecBufRef.current;
                    src.connect(ctx.destination);
                    src.start(0);
                    setMmRecStatus('Playing...');
                  }}
                  className="min-h-[42px] rounded-xl bg-emerald-600 text-white cursor-pointer"
                >
                  Play
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const ctx = getSharedAudioContext();
                    if (!ctx || !mmRecBufRef.current) return;
                    mmRecBufRef.current = reverseAudioBuffer(ctx, mmRecBufRef.current);
                    setMmRecStatus('Reversed!');
                  }}
                  className="min-h-[42px] rounded-xl bg-white/10 border border-white/15 cursor-pointer"
                >
                  Reverse
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const ctx = getSharedAudioContext();
                    if (!ctx || !mmRecBufRef.current) return;
                    mmRecBufRef.current = applyEchoToBuffer(ctx, mmRecBufRef.current);
                    setMmRecStatus('Echo added!');
                  }}
                  className="min-h-[42px] rounded-xl bg-white/10 border border-white/15 cursor-pointer"
                >
                  Echo
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!mmRecBufRef.current) return;
                  const blob = encodeAudioBufferToWavBlob(mmRecBufRef.current);
                  const name = `MobileVoice_${Math.floor(Math.random() * 900 + 100)}.wav`;
                  const rid = registerRuntimeMedia(blob, name, 'audio');
                  vfsCreateFile(VFS_MUSIC_ID, name, `__RUNTIME_MEDIA__:${rid}`, 'system');
                  setMmRecStatus(`Saved ${name} to C:\\Music`);
                }}
                className="w-full min-h-[42px] rounded-xl bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Save .WAV to Shared VFS
              </button>
              {mmRecStatus && <div className="text-center text-xs font-bold text-emerald-300">{mmRecStatus}</div>}
            </div>
          )}
        </div>
      )}

      {creativeOpen && (
        <div
          data-testid="mobile-creative-studio"
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-[12380] flex flex-col bg-[#060A14] text-slate-100"
          style={{
            height: 'var(--wm-vh, 100dvh)',
            paddingTop: 'env(safe-area-inset-top, 0px)',
            paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))',
          }}
        >
          <div className="shrink-0 px-3 py-2.5 border-b border-white/15 bg-[#0B1222] flex items-center justify-between gap-2">
            <div className="font-bold text-xs truncate">
              {isFa ? 'استودیوی خلاقیت موبایل' : 'Mobile Creative Studio'}
            </div>
            <button
              type="button"
              onClick={() => setCreativeOpen(false)}
              className="min-h-[34px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              {isFa ? 'بستن' : 'Close'}
            </button>
          </div>

          <div className="shrink-0 grid grid-cols-3 gap-1.5 p-2 bg-[#0A1120] border-b border-white/10 text-[11px] font-semibold">
            {(
              [
                ['paint', isFa ? 'نقاشی' : 'Paint'],
                ['sticky', isFa ? 'یادداشت‌ها' : 'Sticky'],
                ['calc', isFa ? 'ماشین‌حساب' : 'Calc'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCreativeTab(id)}
                className={`min-h-[38px] rounded-xl cursor-pointer transition-colors ${
                  creativeTab === id ? 'bg-amber-400 text-slate-950 font-bold' : 'bg-white/8 text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {creativeTab === 'paint' && (
            <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-2.5" dir="ltr">
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <div className="flex gap-1">
                  {(['pencil', 'brush', 'eraser', 'fill'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setMpTool(t)}
                      className={`min-h-[36px] px-2.5 rounded-lg text-[10.5px] font-semibold capitalize border cursor-pointer ${
                        mpTool === t ? 'bg-sky-500 text-white border-sky-400' : 'bg-white/8 border-white/15'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const c = mpCanvasRef.current;
                      const ctx = c?.getContext('2d');
                      const prev = mpUndoRef.current.pop();
                      if (ctx && prev) ctx.putImageData(prev, 0, 0);
                    }}
                    className="min-h-[36px] px-2.5 rounded-lg bg-white/10 text-[10.5px] cursor-pointer"
                  >
                    Undo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const c = mpCanvasRef.current;
                      const ctx = c?.getContext('2d');
                      if (c && ctx) {
                        mpUndoRef.current.push(ctx.getImageData(0, 0, c.width, c.height));
                        ctx.fillStyle = '#FFFFFF';
                        ctx.fillRect(0, 0, c.width, c.height);
                      }
                    }}
                    className="min-h-[36px] px-2.5 rounded-lg bg-white/10 text-[10.5px] cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="flex justify-center">
                <canvas
                  ref={(el) => {
                    if (el && !mpCanvasRef.current) {
                      const ctx = el.getContext('2d');
                      if (ctx) {
                        ctx.fillStyle = '#FFFFFF';
                        ctx.fillRect(0, 0, el.width, el.height);
                      }
                    }
                    mpCanvasRef.current = el;
                  }}
                  width={340}
                  height={280}
                  className="bg-white rounded-xl border border-white/25 shadow-xl max-w-full"
                  style={{ touchAction: 'none' }}
                  onPointerDown={(e) => {
                    const c = e.currentTarget;
                    const ctx = c.getContext('2d');
                    if (!ctx) return;
                    const r = c.getBoundingClientRect();
                    const x = ((e.clientX - r.left) / Math.max(1, r.width)) * c.width;
                    const y = ((e.clientY - r.top) / Math.max(1, r.height)) * c.height;
                    mpUndoRef.current = [...mpUndoRef.current.slice(-14), ctx.getImageData(0, 0, c.width, c.height)];
                    if (mpTool === 'fill') {
                      floodFillCanvas(ctx, x, y, mpColor, 28);
                      return;
                    }
                    mpDrawingRef.current = { active: true, lx: x, ly: y };
                    c.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (!mpDrawingRef.current.active) return;
                    const c = e.currentTarget;
                    const ctx = c.getContext('2d');
                    if (!ctx) return;
                    const r = c.getBoundingClientRect();
                    const x = ((e.clientX - r.left) / Math.max(1, r.width)) * c.width;
                    const y = ((e.clientY - r.top) / Math.max(1, r.height)) * c.height;
                    ctx.save();
                    ctx.strokeStyle = mpTool === 'eraser' ? '#FFFFFF' : mpColor;
                    ctx.lineWidth = mpTool === 'pencil' ? 2 : mpTool === 'eraser' ? 14 : 6;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(mpDrawingRef.current.lx, mpDrawingRef.current.ly);
                    ctx.lineTo(x, y);
                    ctx.stroke();
                    ctx.restore();
                    mpDrawingRef.current.lx = x;
                    mpDrawingRef.current.ly = y;
                  }}
                  onPointerUp={() => {
                    mpDrawingRef.current.active = false;
                  }}
                  onPointerCancel={() => {
                    mpDrawingRef.current.active = false;
                  }}
                />
              </div>

              <div className="grid grid-cols-6 gap-1.5">
                {['#000000', '#FFFFFF', '#EF4444', '#F97316', '#EAB308', '#22C55E', '#0EA5E9', '#3B82F6', '#8B5CF6', '#EC4899', '#78350F', '#64748B'].map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setMpColor(col)}
                    style={{ background: col }}
                    className={`h-8 rounded-lg border cursor-pointer ${mpColor === col ? 'ring-2 ring-amber-400 border-white' : 'border-white/25'}`}
                  />
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const c = mpCanvasRef.current;
                    if (!c) return;
                    const url = c.toDataURL('image/png');
                    const name = `MobileArt_${Math.floor(Math.random() * 900 + 100)}.png`;
                    vfsCreateFile(VFS_IDS.pictures, name, url, 'image');
                    setMpNote(`Saved ${name} to C:\\Pictures`);
                    window.setTimeout(() => setMpNote(null), 2600);
                  }}
                  className="min-h-[42px] rounded-xl bg-sky-500 text-white font-bold text-xs cursor-pointer"
                >
                  Save to VFS
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const c = mpCanvasRef.current;
                    if (!c) return;
                    setCustomWallpaperDataUrl(c.toDataURL('image/png'));
                    setMpNote('Wallpaper updated!');
                    window.setTimeout(() => setMpNote(null), 2600);
                  }}
                  className="min-h-[42px] rounded-xl bg-emerald-600 text-white font-bold text-xs cursor-pointer"
                >
                  Set Wallpaper
                </button>
              </div>
              {mpNote && <div className="text-center text-[11px] font-bold text-emerald-300">{mpNote}</div>}
            </div>
          )}

          {creativeTab === 'sticky' && (
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5">
              <button
                type="button"
                onClick={() => createStickyNote({ pinnedOnDesktop: true, title: isFa ? 'یادداشت موبایل' : 'Mobile Note' })}
                className="w-full min-h-[42px] rounded-xl bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                + {isFa ? 'یادداشت چسبان جدید' : 'New Sticky Note'}
              </button>
              {stickyNotes.map((n) => {
                const pal = STICKY_COLOR_META[n.color] ?? STICKY_COLOR_META.yellow;
                return (
                  <div
                    key={n.id}
                    style={{ background: pal.bg, color: pal.fg, borderColor: pal.border }}
                    className="p-2.5 rounded-2xl border space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs truncate">{n.title}</span>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => toggleStickyPin(n.id)} className="px-2 py-0.5 rounded bg-black/15 text-[10px] font-semibold cursor-pointer">
                          {n.pinnedOnDesktop ? 'Pinned' : 'Hidden'}
                        </button>
                        <button type="button" onClick={() => exportStickyNoteToVfs(n.id, isFa)} className="px-2 py-0.5 rounded bg-black/15 text-[10px] font-semibold cursor-pointer">
                          .txt
                        </button>
                        <button type="button" onClick={() => deleteStickyNote(n.id)} className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-semibold cursor-pointer">
                          ×
                        </button>
                      </div>
                    </div>
                    <textarea
                      value={n.body}
                      onChange={(e) => updateStickyNote(n.id, { body: e.target.value })}
                      rows={3}
                      className="w-full bg-transparent outline-none resize-none text-xs leading-relaxed"
                    />
                    <div className="flex gap-1.5">
                      {STICKY_COLOR_ORDER.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateStickyNote(n.id, { color: c })}
                          style={{ background: STICKY_COLOR_META[c].dot }}
                          className={`w-5 h-5 rounded-full border cursor-pointer ${n.color === c ? 'ring-2 ring-sky-600 border-white' : 'border-black/30'}`}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {creativeTab === 'calc' && (
            <div className="flex-1 min-h-0 flex flex-col p-3 gap-2" dir="ltr">
              <div className="p-4 rounded-2xl bg-slate-900 border border-white/15 text-end font-mono text-3xl font-bold truncate">
                {mcDisplay}
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-xs font-semibold">
                {[
                  ['sin', () => setMcDisplay(String(Number(Math.sin((Number(mcDisplay) * Math.PI) / 180).toPrecision(10))))],
                  ['cos', () => setMcDisplay(String(Number(Math.cos((Number(mcDisplay) * Math.PI) / 180).toPrecision(10))))],
                  ['√x', () => setMcDisplay(String(Number(Math.sqrt(Number(mcDisplay)).toPrecision(10))))],
                  ['π', () => setMcDisplay(String(Number(Math.PI.toPrecision(10))))],
                ].map(([lbl, fn]) => (
                  <button key={lbl as string} type="button" onClick={fn as () => void} className="min-h-[42px] rounded-xl bg-white/10 active:bg-white/20 cursor-pointer">
                    {lbl as string}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1.5 flex-1 text-base font-bold">
                {['C', '⌫', 'x²', '/','7','8','9','*','4','5','6','-','1','2','3','+','±','0','.','='].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      if (k === 'C') { setMcDisplay('0'); setMcAcc(null); setMcOp(null); setMcWait(false); return; }
                      if (k === '⌫') { setMcDisplay((d) => (d.length <= 1 ? '0' : d.slice(0, -1))); return; }
                      if (k === 'x²') { setMcDisplay(String(Number((Number(mcDisplay) ** 2).toPrecision(10)))); return; }
                      if (k === '±') { setMcDisplay((d) => (d.startsWith('-') ? d.slice(1) : d === '0' ? '0' : `-${d}`)); return; }
                      if (k === '+' || k === '-' || k === '*' || k === '/') {
                        setMcAcc(Number(mcDisplay));
                        setMcOp(k);
                        setMcWait(true);
                        return;
                      }
                      if (k === '=') {
                        if (mcAcc === null || !mcOp) return;
                        const b = Number(mcDisplay);
                        const r = mcOp === '+' ? mcAcc + b : mcOp === '-' ? mcAcc - b : mcOp === '*' ? mcAcc * b : b === 0 ? NaN : mcAcc / b;
                        setMcDisplay(Number.isFinite(r) ? String(Number(r.toPrecision(10))) : 'Error');
                        setMcAcc(null);
                        setMcOp(null);
                        setMcWait(true);
                        return;
                      }
                      if (mcWait || mcDisplay === 'Error') { setMcDisplay(k === '.' ? '0.' : k); setMcWait(false); }
                      else if (k === '.' && mcDisplay.includes('.')) return;
                      else setMcDisplay(mcDisplay === '0' && k !== '.' ? k : mcDisplay + k);
                    }}
                    className={`min-h-[46px] rounded-xl cursor-pointer ${
                      k === '=' ? 'bg-amber-400 text-slate-950' : ['+','-','*','/'].includes(k) ? 'bg-sky-500/30 text-sky-200' : 'bg-white/10 text-white active:bg-white/25'
                    }`}
                  >
                    {k === '*' ? '×' : k === '/' ? '÷' : k}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Phase 5D-1: Mobile Pro Utilities Lab (RegEdit / Win 98 Defrag / Touch CharMap) */}
      {proUtilOpen && (
        <div
          data-testid="mobile-pro-utilities-lab"
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-[12388] flex flex-col bg-[#060C18] text-white"
          style={{
            height: 'var(--app-dvh, 100dvh)',
            paddingTop: 'env(safe-area-inset-top, 0px)',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          }}
        >
          <div className="shrink-0 px-3 py-2.5 border-b border-white/15 bg-[#0A1324] flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-cyan-300 truncate">
              {isFa ? 'آزمایشگاه ابزارهای حرفه‌ای' : 'Pro Utilities Lab'}
            </div>
            <button
              type="button"
              onClick={() => {
                setProDefragRunning(false);
                setProUtilOpen(false);
              }}
              className="min-h-[38px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              {isFa ? 'بستن' : 'Close'}
            </button>
          </div>

          <div className="shrink-0 grid grid-cols-3 gap-1 p-2 bg-[#08101E] border-b border-white/10 text-[11px]">
            {(
              [
                ['regedit', isFa ? 'رجیستری زنده' : 'Live RegEdit'],
                ['defrag', isFa ? 'دیفراگ ۹۸' : 'Win 98 Defrag'],
                ['charmap', isFa ? 'نویسه‌ها' : 'CharMap'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setProUtilTab(id)}
                className={`min-h-[44px] rounded-xl font-semibold cursor-pointer transition-colors ${
                  proUtilTab === id ? 'bg-cyan-400 text-slate-950 font-bold' : 'bg-white/8 text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
            {proUtilTab === 'regedit' && (
              <div className="space-y-2" data-reg-rev={regSnap.revision}>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {isFa
                    ? 'کلیدهای زیر مستقیماً به هسته سیستم متصل هستند و تغییر آن‌ها فوراً روی کل شبیه‌ساز اعمال می‌شود:'
                    : 'Toggle authentic OS Registry keys live — changes sync directly to Desktop, Taskbar & Explorer:'}
                </p>
                {LIVE_OS_BINDINGS.filter((b) =>
                  [
                    'apps-light-theme',
                    'clock-show-seconds',
                    'show-hidden-files',
                    'hide-file-ext',
                    'taskbar-al',
                    'mouse-trails',
                    'high-contrast',
                    'reduced-motion',
                  ].includes(b.id),
                ).map((binding) => {
                  const cur = binding.readLive();
                  const isOn =
                    binding.id === 'show-hidden-files'
                      ? Number(cur.data) === 1
                      : binding.id === 'hide-file-ext'
                        ? Number(cur.data) === 0
                        : binding.id === 'apps-light-theme'
                          ? Number(cur.data) === 0
                          : binding.id === 'mouse-trails'
                            ? Number(cur.data) > 0
                            : Number(cur.data) === 1;
                  const toggle = () => {
                    if (binding.id === 'show-hidden-files') {
                      setRegistryValue(binding.keyPath, binding.valueName, { type: 'REG_DWORD', data: isOn ? 2 : 1 });
                    } else if (binding.id === 'hide-file-ext') {
                      setRegistryValue(binding.keyPath, binding.valueName, { type: 'REG_DWORD', data: isOn ? 1 : 0 });
                    } else if (binding.id === 'apps-light-theme') {
                      setRegistryValue(binding.keyPath, binding.valueName, { type: 'REG_DWORD', data: isOn ? 1 : 0 });
                    } else if (binding.id === 'mouse-trails') {
                      setRegistryValue(binding.keyPath, binding.valueName, { type: 'REG_SZ', data: isOn ? '0' : '5' });
                    } else {
                      setRegistryValue(binding.keyPath, binding.valueName, { type: 'REG_DWORD', data: isOn ? 0 : 1 });
                    }
                  };
                  return (
                    <button
                      key={binding.id}
                      type="button"
                      onClick={toggle}
                      className="w-full min-h-[52px] px-3 py-2 rounded-xl bg-white/6 border border-white/12 flex items-center justify-between gap-2 text-start cursor-pointer active:bg-white/12"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {isFa ? binding.labelFa : binding.labelEn}
                        </div>
                        <div className="text-[10px] font-mono text-cyan-300/80 truncate" dir="ltr">
                          {binding.valueName} = {String(cur.data)}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          isOn ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40' : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        {isOn ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {proUtilTab === 'defrag' && (
              <div className="space-y-3">
                <div className="p-2 rounded-xl bg-[#C0C0C0] border-2 border-white">
                  <canvas
                    ref={proDefragCanvasRef}
                    width={320}
                    height={180}
                    className="w-full h-auto block"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span>Drive C: (576 Clusters)</span>
                  <span className="text-cyan-300 font-bold">{proDefragPct}%</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setProDefragRunning((r) => !r)}
                    className="min-h-[46px] rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    {proDefragRunning ? (isFa ? 'توقف موقت' : 'Pause') : isFa ? 'شروع یکپارچه‌سازی' : 'Start Defrag'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProDefragRunning(false);
                      setProDefragPct(0);
                      proDefragBlocksRef.current = Uint8Array.from({ length: 576 }, (_, i) =>
                        i < 16 ? 3 : i % 5 === 0 ? 2 : i % 3 === 0 ? 0 : 1,
                      );
                    }}
                    className="min-h-[46px] rounded-xl bg-white/12 hover:bg-white/20 text-white font-semibold text-xs cursor-pointer"
                  >
                    {isFa ? 'بازنشانی' : 'Reset'}
                  </button>
                </div>
              </div>
            )}

            {proUtilTab === 'charmap' && (
              <div className="space-y-2.5">
                <select
                  value={proCharBlock}
                  onChange={(e) => setProCharBlock(e.target.value as CharBlockGroup['id'])}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white/10 border border-white/15 text-xs text-white"
                >
                  {CHARMAP_BLOCKS.map((b) => (
                    <option key={b.id} value={b.id} className="bg-slate-900 text-white">
                      {isFa ? b.labelFa : b.labelEn}
                    </option>
                  ))}
                </select>
                {proCharStatus && (
                  <div className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold">
                    {proCharStatus}
                  </div>
                )}
                <div className="grid grid-cols-5 gap-1.5">
                  {(CHARMAP_BLOCKS.find((b) => b.id === proCharBlock)?.items ?? []).map((item, idx) => (
                    <button
                      key={`${item.name}-${idx}`}
                      type="button"
                      onClick={() => {
                        try {
                          void navigator.clipboard?.writeText(item.ch);
                        } catch {
                          /* ignore */
                        }
                        const cp = `U+${(item.ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`;
                        setProCharStatus(`${item.name} (${cp}) copied`);
                      }}
                      className="min-h-[48px] rounded-xl bg-white/8 hover:bg-cyan-500/25 border border-white/12 flex flex-col items-center justify-center cursor-pointer active:scale-95"
                    >
                      <span className={item.ch === '\u200C' ? 'text-[9px] font-mono font-bold' : 'text-lg'}>
                        {item.ch === '\u200C' ? 'ZWNJ' : item.ch}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Phase 5D-2: Mobile Retro Arcade (Minesweeper / Solitaire / SkiFree 1991) */}
      {arcadeOpen && (
        <div
          data-testid="mobile-retro-arcade"
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-[12390] flex flex-col bg-[#060C18] text-white"
          style={{
            height: 'var(--app-dvh, 100dvh)',
            paddingTop: 'env(safe-area-inset-top, 0px)',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          }}
        >
          <div className="shrink-0 px-3 py-2.5 border-b border-white/15 bg-[#0A1324] flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-rose-300 truncate">
              {isFa ? 'تالار بازی‌های کلاسیک ویندوز' : 'Retro Arcade Suite'}
            </div>
            <button
              type="button"
              onClick={() => setArcadeOpen(false)}
              className="min-h-[38px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              {isFa ? 'بستن' : 'Close'}
            </button>
          </div>

          <div className="shrink-0 grid grid-cols-3 gap-1 p-2 bg-[#08101E] border-b border-white/10 text-[11px]">
            {(
              [
                ['minesweeper', isFa ? 'مین‌روب' : 'Minesweeper'],
                ['solitaire', isFa ? 'سولیتر' : 'Solitaire'],
                ['skifree', isFa ? 'اسکی ۱۹۹۱' : 'SkiFree'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setArcadeTab(id)}
                className={`min-h-[44px] rounded-xl font-semibold cursor-pointer transition-colors ${
                  arcadeTab === id ? 'bg-rose-400 text-slate-950 font-bold' : 'bg-white/8 text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-slate-950">
            {arcadeTab === 'minesweeper' && <MinesweeperApp compact />}
            {arcadeTab === 'solitaire' && <SolitaireGameSurface compact />}
            {arcadeTab === 'skifree' && <SkiFreeGameSurface compact />}
          </div>
        </div>
      )}

      {/* Phase 5D-3: Mobile Quests, Classic 2005 Messenger & Real .ZIP Archive Hub */}
      {questsSocialOpen && (
        <div
          data-testid="mobile-quests-social"
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-[12392] flex flex-col bg-[#060C18] text-white"
          style={{
            height: 'var(--app-dvh, 100dvh)',
            paddingTop: 'env(safe-area-inset-top, 0px)',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          }}
        >
          <div className="shrink-0 px-3 py-2.5 border-b border-white/15 bg-[#0A1324] flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-indigo-300 truncate">
              {isFa ? 'ماموریت‌ها، چت ۲۰۰۵ و آرشیو ZIP' : 'Quests, Messenger & Archive'}
            </div>
            <button
              type="button"
              onClick={() => setQuestsSocialOpen(false)}
              className="min-h-[38px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              {isFa ? 'بستن' : 'Close'}
            </button>
          </div>

          <div className="shrink-0 grid grid-cols-3 gap-1 p-2 bg-[#08101E] border-b border-white/10 text-[11px]">
            {(
              [
                ['quests', isFa ? 'ماموریت‌ها' : 'Quests'],
                ['messenger', isFa ? 'چت ۲۰۰۵' : 'Messenger'],
                ['archive', isFa ? 'آرشیو ZIP' : '.ZIP Archive'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setQuestsSocialTab(id)}
                className={`min-h-[44px] rounded-xl font-semibold cursor-pointer transition-colors ${
                  questsSocialTab === id ? 'bg-indigo-400 text-slate-950 font-bold' : 'bg-white/8 text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-slate-950">
            {questsSocialTab === 'quests' && <QuestsPassportSurface compact />}
            {questsSocialTab === 'messenger' && <RetroMessengerSurface compact />}
            {questsSocialTab === 'archive' && <ArchiveStudioSurface compact />}
          </div>
        </div>
      )}

      {/* Phase 5E-1: Mobile Early Era Classics Studio (Pinball / Reversi / Cardfile) */}
      {classicsOpen && (
        <div
          data-testid="mobile-early-classics"
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-[12394] flex flex-col bg-[#060C18] text-white"
          style={{
            height: 'var(--app-dvh, 100dvh)',
            paddingTop: 'env(safe-area-inset-top, 0px)',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          }}
        >
          <div className="shrink-0 px-3 py-2.5 border-b border-white/15 bg-[#0A1324] flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-teal-300 truncate">
              {isFa ? 'میراث کلاسیک ۱۹۸۵–۲۰۰۵' : 'Early Era Classics'}
            </div>
            <button
              type="button"
              onClick={() => setClassicsOpen(false)}
              className="min-h-[38px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              {isFa ? 'بستن' : 'Close'}
            </button>
          </div>

          <div className="shrink-0 grid grid-cols-4 gap-1 p-2 bg-[#08101E] border-b border-white/10 text-[10.5px]">
            {(
              [
                ['pinball', isFa ? 'پینبال' : 'Pinball'],
                ['reversi', isFa ? 'رورسی' : 'Reversi'],
                ['cardfile', isFa ? 'کارت‌فایل' : 'Cardfile'],
                ['dialup', isFa ? '56K/BIOS' : '56K/BIOS'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setClassicsTab(id)}
                className={`min-h-[42px] rounded-xl font-semibold cursor-pointer transition-colors ${
                  classicsTab === id ? 'bg-teal-400 text-slate-950 font-bold' : 'bg-white/8 text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-slate-950">
            {classicsTab === 'pinball' && <SpacePinballSurface compact />}
            {classicsTab === 'reversi' && <ReversiGameSurface compact />}
            {classicsTab === 'cardfile' && <CardfileSurface compact />}
            {classicsTab === 'dialup' && (
              <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
                <DialUpMiniSurface compact />
                <div className="rounded-xl border border-amber-400/35 bg-black/80 p-3 text-xs space-y-2 font-mono">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-amber-300 font-bold">Award BIOS Energy Star</span>
                    <span className="text-[10px] text-emerald-300">1995 / 1998 SE</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onChangeWin9xEdition('95');
                        setClassicsOpen(false);
                        onEnterFullDesktop('95');
                      }}
                      className="min-h-[40px] rounded-lg bg-sky-600/90 hover:bg-sky-500 text-white font-sans font-bold cursor-pointer"
                    >
                      {isFa ? 'بوت ویندوز ۹۵' : 'Boot Win 95'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeWin9xEdition('98');
                        setClassicsOpen(false);
                        onEnterFullDesktop('95');
                      }}
                      className="min-h-[40px] rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-sans font-bold cursor-pointer"
                    >
                      {isFa ? 'بوت ۹۸ SE' : 'Boot Win 98 SE'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Phase 5E-2: Mobile Modern Era Studio (Comfy Cakes / DreamScene / Clipboard) */}
      {modernStudioOpen && (
        <div
          data-testid="mobile-modern-studio"
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-[12395] flex flex-col bg-[#060C18] text-white"
          style={{
            height: 'var(--app-dvh, 100dvh)',
            paddingTop: 'env(safe-area-inset-top, 0px)',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          }}
        >
          <div className="shrink-0 px-3 py-2.5 border-b border-white/15 bg-[#120A24] flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-purple-200 truncate">
              {isFa ? 'استودیوی مدرن ویستا تا ۱۱' : 'Modern Era Studio'}
            </div>
            <button
              type="button"
              onClick={() => setModernStudioOpen(false)}
              className="min-h-[38px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              {isFa ? 'بستن' : 'Close'}
            </button>
          </div>

          <div className="shrink-0 flex items-center gap-1 p-2 bg-[#0B0618] border-b border-white/10 text-[10.5px] overflow-x-auto">
            {(
              [
                ['chess', isFa ? 'شطرنج 3D' : 'Chess 3D'],
                ['shop', isFa ? 'فروشگاه پربل' : 'Shop'],
                ['cakes', isFa ? 'شیرینی‌پزی' : 'Cakes'],
                ['dreamscene', 'DreamScene'],
                ['clipboard', isFa ? 'کلیپ‌بورد' : 'Clipboard'],
                ['copilot', isFa ? 'کوپایلت' : 'Copilot'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setModernStudioTab(id)}
                className={`shrink-0 min-h-[40px] px-2.5 rounded-xl font-semibold cursor-pointer transition-colors ${
                  modernStudioTab === id ? 'bg-purple-400 text-slate-950 font-bold' : 'bg-white/8 text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-slate-950">
            {modernStudioTab === 'chess' && <ChessTitansSurface compact />}
            {modernStudioTab === 'shop' && <PurbleShopSurface compact />}
            {modernStudioTab === 'cakes' && <ComfyCakesSurface compact />}
            {modernStudioTab === 'dreamscene' && (
              <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5">
                {DREAMSCENE_OPTIONS.filter((o) => o.id !== 'none').map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDreamScene(opt.id)}
                    className={`w-full p-2.5 rounded-xl border text-start flex flex-col gap-1.5 cursor-pointer ${
                      activeDreamScene === opt.id ? 'border-cyan-400 bg-cyan-500/20' : 'border-white/15 bg-white/5'
                    }`}
                  >
                    <DreamScenePreviewCanvas sceneId={opt.id} width={280} height={105} className="w-full h-auto" />
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>{isFa ? opt.labelFa : opt.labelEn}</span>
                      {activeDreamScene === opt.id && (
                        <span className="text-[9.5px] px-2 py-0.5 rounded bg-cyan-400 text-slate-950">ON</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
            {modernStudioTab === 'clipboard' && <ClipboardHistorySurface compact />}
            {modernStudioTab === 'copilot' && <Win11CopilotCompactPreview />}
          </div>
        </div>
      )}

      {/* Unified 14-Site Mobile Web Time Machine (1985–2026) */}
      {webSheetOpen && (
        <div
          dir="ltr"
          className="fixed inset-0 z-[12350] flex flex-col bg-[#060A14] text-white"
          style={{
            height: 'var(--app-dvh, 100dvh)',
            paddingTop: 'env(safe-area-inset-top, 0px)',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          }}
        >
          <div className="shrink-0 px-2.5 py-2 border-b border-white/15 bg-[#0B1222] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-full bg-white/10 border border-white/15 p-0.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => setWebMode('classic')}
                  className={`px-2.5 py-0.5 rounded-full font-bold cursor-pointer ${
                    webMode === 'classic' ? 'bg-cyan-500 text-slate-950' : 'text-slate-200'
                  }`}
                >
                  1985–2006 (7)
                </button>
                <button
                  type="button"
                  onClick={() => setWebMode('modern')}
                  className={`px-2.5 py-0.5 rounded-full font-bold cursor-pointer ${
                    webMode === 'modern' ? 'bg-sky-500 text-white' : 'text-slate-200'
                  }`}
                >
                  2007–2026 (7)
                </button>
              </div>
              <button
                type="button"
                onClick={() => setWebSheetOpen(false)}
                aria-label="Close Web Time Machine"
                className="w-7 h-7 rounded-full bg-rose-500/80 text-white font-bold text-sm flex items-center justify-center cursor-pointer"
              >
                ×
              </button>
            </div>

            {webMode === 'classic' ? (
              <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-0.5">
                {[
                  { label: 'BBS 85', era: '1.0' as ClassicEraId, url: 'bbs://compuserve.1985' },
                  { label: 'CERN 93', era: '3.1' as ClassicEraId, url: 'http://info.cern.ch' },
                  { label: 'Yahoo 98', era: '95' as ClassicEraId, url: 'http://www.yahoo.com' },
                  { label: 'GeoCities 99', era: '95' as ClassicEraId, url: 'http://www.geocities.com/SiliconValley/98' },
                  { label: 'Google 03', era: 'xp' as ClassicEraId, url: 'http://www.google.com' },
                  { label: 'Hotmail 2MB', era: 'xp' as ClassicEraId, url: 'http://www.hotmail.com' },
                  { label: 'Download 04', era: 'xp' as ClassicEraId, url: 'http://www.download.com' },
                ].map((site) => (
                  <button
                    key={site.url}
                    type="button"
                    onClick={() => {
                      setWebEra(site.era);
                      setWebInitialUrl(site.url);
                      window.dispatchEvent(new CustomEvent('wes:browser-navigate', { detail: { url: site.url } }));
                    }}
                    className="shrink-0 px-2.5 py-1 rounded-full bg-white/10 hover:bg-cyan-500/30 border border-white/15 text-[10.5px] font-semibold text-white cursor-pointer"
                  >
                    {site.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-0.5">
                {[
                  { label: 'YouTube 09', era: 'vista' as ModernEraId, url: 'https://www.youtube.com/watch?v=winxp2009' },
                  { label: 'Facebook 09', era: '7' as ModernEraId, url: 'https://www.facebook.com/home.php' },
                  { label: 'Wiki 10', era: '8' as ModernEraId, url: 'https://en.wikipedia.org/wiki/Microsoft_Windows' },
                  { label: 'Twitter 11', era: '8' as ModernEraId, url: 'https://twitter.com/home' },
                  { label: 'Instagram', era: '10' as ModernEraId, url: 'https://www.instagram.com/windowsmuseum' },
                  { label: 'GitHub', era: '11' as ModernEraId, url: 'https://github.com/RestES098/windows-museum' },
                  { label: 'AI Studio', era: '11' as ModernEraId, url: 'https://museum.ai/studio' },
                  { label: 'Dino', era: '10' as ModernEraId, url: 'chrome://dino' },
                ].map((site) => (
                  <button
                    key={site.url}
                    type="button"
                    onClick={() => {
                      setModernWebEra(site.era);
                      setModernInitialUrl(site.url);
                      window.dispatchEvent(new CustomEvent('wes:browser-navigate', { detail: { url: site.url } }));
                    }}
                    className="shrink-0 px-2.5 py-1 rounded-full bg-white/10 hover:bg-sky-500/30 border border-white/15 text-[10.5px] font-semibold text-white cursor-pointer"
                  >
                    {site.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex-1 min-h-0 bg-white overflow-hidden">
            {webMode === 'classic' ? (
              <RetroBrowserShell
                era={webEra}
                win9xEdition="98"
                xpTheme={xpVariant}
                lang={lang}
                isMuted={muted === 1}
                initialUrl={webInitialUrl}
                compactMobile
                userProfile={userProfile}
              />
            ) : (
              <ModernBrowserShell
                era={modernWebEra}
                win8Edition={win8Edition}
                darkMode={darkMode === 1}
                lang={lang}
                isMuted={muted === 1}
                initialUrl={modernInitialUrl}
                compactMobile
                userProfile={userProfile}
              />
            )}
          </div>
        </div>
      )}
      {/* Touch-Native 9-Era Hardware & Kernel Lab Sheet (Phase 5A) */}
      {hwLabOpen && (
        <div
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-[12360] flex flex-col bg-[#060A14] text-slate-100"
          style={{
            height: 'var(--app-dvh, 100dvh)',
            paddingTop: 'env(safe-area-inset-top, 0px)',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          }}
        >
          <div className="shrink-0 px-3 py-2.5 border-b border-white/15 bg-[#0B1222] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-white truncate">
                  {isFa ? 'آزمایشگاه سخت‌افزار، تنظیمات و امنیت ۹ نسل' : '9-Era Settings, Security & Hardware Lab'}
                </div>
                <div className="text-[10px] text-amber-300 font-mono truncate">
                  {hwProfile.osTitleEn} · Build {hwProfile.build}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHwLabOpen(false)}
                aria-label="Close Hardware Lab"
                className="w-8 h-8 rounded-full bg-rose-500/80 text-white font-bold text-sm flex items-center justify-center cursor-pointer shrink-0"
              >
                ×
              </button>
            </div>
            {/* 4-Tab Segmented Lab Switcher */}
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-white/5 border border-white/10 text-[9.5px] font-bold">
              {(
                [
                  ['security', isFa ? 'امنیت' : 'Security'],
                  ['controls', isFa ? 'تنظیمات زنده' : 'Live OS'],
                  ['hardware', isFa ? 'سخت‌افزار' : 'Devices'],
                  ['wei', isFa ? 'بنچمارک' : 'WEI'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setHwLabTab(id)}
                  className={`py-1.5 rounded-lg cursor-pointer transition-colors truncate px-1 ${
                    hwLabTab === id ? 'bg-sky-500 text-white' : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div dir="ltr" className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-0.5">
              {ERA_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setSelectedEra(id);
                    setHwWeiDone(false);
                    setHwWeiPct(0);
                  }}
                  className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold border cursor-pointer ${
                    selectedEra === id
                      ? 'bg-amber-500/30 border-amber-400 text-amber-100'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  {id === '95' ? (win9xEdition === '95' ? '95' : '98 SE') : id === '8' ? win8Edition : id}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
            {hwLabTab === 'security' && (
              <div className="space-y-3">
                <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/12 space-y-2.5">
                  <div className="text-xs font-bold text-white">
                    {isFa ? 'سیر تکامل سپرهای امنیتی ویندوز (۱۹۸۵ – ۲۰۲۶)' : 'Windows Security Shield Evolution (1985–2026)'}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <div className="p-2 rounded-xl bg-black/30 border border-white/10 flex flex-col items-center text-center gap-1">
                      <div className="h-9 flex items-center justify-center font-mono text-slate-400 text-[10px]">—</div>
                      <div className="font-bold text-white">1.0 – 98 SE</div>
                      <div className="text-slate-400">{isFa ? 'بدون مرکز امنیت داخلی' : 'No built-in Security Center'}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-black/30 border border-white/10 flex flex-col items-center text-center gap-1">
                      <XpSecurityShieldSvg size={34} status="ok" />
                      <div className="font-bold text-white">XP SP2 (2004)</div>
                      <div className="text-slate-400">{isFa ? 'نخستین مرکز امنیت ۴ رنگ' : 'First 4-Color Security Shield'}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-black/30 border border-white/10 flex flex-col items-center text-center gap-1">
                      <div className="flex items-center gap-1">
                        <Vista7DefenderBrickShieldSvg size={30} />
                        <Win7ActionCenterFlagSvg size={26} />
                      </div>
                      <div className="font-bold text-white">Vista / Win 7</div>
                      <div className="text-slate-400">{isFa ? 'دیوار آجری و پرچم سفید' : 'Brick-Wall & White Flag'}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-black/30 border border-white/10 flex flex-col items-center text-center gap-1">
                      <Win8DefenderFortressShieldSvg size={34} />
                      <div className="font-bold text-white">Win 8 / 8.1</div>
                      <div className="text-slate-400">{isFa ? 'دژ مترو آبی' : 'Metro Fortress Shield'}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-black/30 border border-white/10 flex flex-col items-center text-center gap-1">
                      <Win10SecurityShieldSvg size={34} status="ok" />
                      <div className="font-bold text-white">Windows 10</div>
                      <div className="text-slate-400">{isFa ? 'سپر مدرن تخت' : 'Flat Modern Blue Shield'}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-black/30 border border-white/10 flex flex-col items-center text-center gap-1">
                      <Win11SecurityShieldSvg size={34} status="ok" />
                      <div className="font-bold text-white">Windows 11</div>
                      <div className="text-slate-400">{isFa ? 'سپر گرادیانت سه‌بعدی' : '3D Gradient Fluent Shield'}</div>
                    </div>
                  </div>
                </div>

                {/* Live Playable Touch Windows Defender Quick Scanner & Quarantine */}
                <div className="overflow-hidden rounded-2xl">
                  <ModernWindowsSecurity
                    era={selectedEra === '10' ? 'win10' : 'win11'}
                    darkMode
                    accentColor={selectedEra === '10' ? '#0078D7' : '#0067C0'}
                    isFa={isFa}
                    muted={muted === 1}
                  />
                </div>
              </div>
            )}

            {hwLabTab === 'controls' && (
              <div className="space-y-3">
                <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/12 space-y-2.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white text-xs">
                      {isFa ? 'کنترل زنده سیستم‌عامل' : 'Live OS Controls'}
                    </span>
                    <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/40 border border-white/15">
                      <span className="text-[9.5px] text-slate-300">{isFa ? 'سپر سینی:' : 'Tray:'}</span>
                      <SystemTraySecurityIcon era={selectedEra} />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDarkMode(darkMode === 1 ? 0 : 1)}
                      className="min-h-[44px] px-3 rounded-xl bg-white/10 border border-white/15 font-bold cursor-pointer"
                    >
                      {darkMode === 1 ? (isFa ? 'حالت تیره روشن' : 'Dark Mode ON') : (isFa ? 'حالت روشن' : 'Light Mode')}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSys({ nightLightEnabled: !sysSettings.nightLightEnabled })}
                      className={`min-h-[44px] px-3 rounded-xl border font-bold cursor-pointer ${sysSettings.nightLightEnabled ? 'bg-amber-500/30 border-amber-400 text-amber-100' : 'bg-white/10 border-white/15'}`}
                    >
                      {isFa ? `نور شب: ${sysSettings.nightLightEnabled ? 'روشن' : 'خاموش'}` : `Night Light: ${sysSettings.nightLightEnabled ? 'ON' : 'OFF'}`}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSys({ airplaneMode: !sysSettings.airplaneMode, wifiEnabled: sysSettings.airplaneMode })}
                      className={`min-h-[44px] px-3 rounded-xl border font-bold cursor-pointer ${sysSettings.airplaneMode ? 'bg-rose-500/30 border-rose-400 text-rose-100' : 'bg-white/10 border-white/15'}`}
                    >
                      {isFa ? `پرواز/Dino: ${sysSettings.airplaneMode ? 'آفلاین' : 'آنلاین'}` : `Airplane: ${sysSettings.airplaneMode ? 'OFFLINE' : 'OFF'}`}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSys({ doNotDisturb: !sysSettings.doNotDisturb })}
                      className={`min-h-[44px] px-3 rounded-xl border font-bold cursor-pointer ${sysSettings.doNotDisturb ? 'bg-indigo-500/30 border-indigo-400 text-indigo-100' : 'bg-white/10 border-white/15'}`}
                    >
                      {isFa ? `DND: ${sysSettings.doNotDisturb ? 'فعال' : 'خاموش'}` : `DND: ${sysSettings.doNotDisturb ? 'ON' : 'OFF'}`}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSys({ highContrast: !sysSettings.highContrast })}
                      className={`min-h-[44px] px-3 rounded-xl border font-bold cursor-pointer ${sysSettings.highContrast ? 'bg-yellow-500/30 border-yellow-300 text-yellow-100' : 'bg-white/10 border-white/15'}`}
                    >
                      {isFa ? `کنتراست بالا: ${sysSettings.highContrast ? 'فعال' : 'خاموش'}` : `High Contrast: ${sysSettings.highContrast ? 'ON' : 'OFF'}`}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSys({ calendarType: sysSettings.calendarType === 'jalali' ? 'gregorian' : 'jalali' })}
                      className="min-h-[44px] px-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-100 font-bold cursor-pointer"
                    >
                      {sysSettings.calendarType === 'jalali' ? (isFa ? 'تقویم: شمسی' : 'Cal: Jalali') : (isFa ? 'تقویم: میلادی' : 'Cal: Gregorian')}
                    </button>
                  </div>

                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between text-[10.5px]">
                      <span>{isFa ? 'گرمای نور شب (Kelvin)' : 'Night Light Strength'}</span>
                      <span className="font-mono">{sysSettings.nightLightStrength}%</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={85}
                      value={sysSettings.nightLightStrength}
                      onChange={(e) => updateSys({ nightLightStrength: Number(e.target.value) })}
                      className="w-full"
                    />
                  </div>

                  <label className="block space-y-1">
                    <span className="text-[10.5px] font-semibold">{isFa ? 'فیلتر رنگ سیستم:' : 'Color Filter:'}</span>
                    <select
                      value={sysSettings.colorFilter}
                      onChange={(e) => updateSys({ colorFilter: e.target.value as ColorFilterMode })}
                      className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#0F172A] border border-white/20 text-white"
                    >
                      <option value="none">{isFa ? 'عادی (None)' : 'None'}</option>
                      <option value="grayscale">{isFa ? 'سیاه‌وسفید (Grayscale)' : 'Grayscale'}</option>
                      <option value="sepia">{isFa ? 'گرم (Sepia)' : 'Warm Sepia'}</option>
                      <option value="inverted">{isFa ? 'معکوس (Inverted)' : 'Inverted'}</option>
                    </select>
                  </label>

                  {/* Phase 5A-F2: Wallpaper Fit (Default: Stretch) & Live Jalali/Gregorian Calendar Preview */}
                  <div className="space-y-1.5 pt-2 border-t border-white/10">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="font-semibold">
                        {isFa ? 'حالت والپیپر (پیش‌فرض: کشیده / تمام‌صفحه)' : 'Wallpaper Fit (Default: Stretch)'}
                      </span>
                      <span className="font-mono text-sky-300 capitalize">{sysSettings.wallpaperFit}</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {(['stretch', 'fill', 'fit', 'tile', 'center'] as WallpaperFitMode[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => updateSys({ wallpaperFit: mode })}
                          className={`min-h-[36px] rounded-lg text-[10px] font-semibold capitalize border cursor-pointer ${
                            sysSettings.wallpaperFit === mode
                              ? 'bg-sky-500 text-white border-sky-400'
                              : 'bg-white/5 text-slate-300 border-white/15'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>

                  {(() => {
                    const nowD = new Date();
                    const g = { gy: nowD.getFullYear(), gm: nowD.getMonth() + 1, gd: nowD.getDate() };
                    const j = gregorianToJalali(g.gy, g.gm, g.gd);
                    const isJal = sysSettings.calendarType === 'jalali';
                    return (
                      <div className="p-2.5 rounded-xl bg-black/35 border border-white/15 flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[9.5px] uppercase text-emerald-300 font-bold">
                            {isJal ? (isFa ? 'تقویم شمسی زنده' : 'Live Jalali Date') : (isFa ? 'تقویم میلادی زنده' : 'Live Gregorian Date')}
                          </div>
                          <div className="text-xs font-bold text-white mt-0.5">
                            {isJal
                              ? `${j.jd} ${isFa ? JALALI_MONTHS_FA[j.jm - 1] : JALALI_MONTHS_EN[j.jm - 1]} ${j.jy}`
                              : `${isFa ? GREG_MONTHS_FA[g.gm - 1] : GREG_MONTHS_EN[g.gm - 1]} ${g.gd}, ${g.gy}`}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => updateSys({ calendarType: isJal ? 'gregorian' : 'jalali' })}
                          className="min-h-[36px] px-2.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-100 text-[10px] font-bold cursor-pointer shrink-0"
                        >
                          {isJal ? (isFa ? 'میلادی' : 'Gregorian') : (isFa ? 'شمسی' : 'Jalali')}
                        </button>
                      </div>
                    );
                  })()}
                </div>

                <div className="p-3 rounded-2xl bg-white text-slate-900 overflow-hidden">
                  <ScreenSaverStudio era="11" isFa={isFa} />
                </div>
              </div>
            )}

            {hwLabTab === 'wei' && (
              <>
            {/* Compact Spec Grid */}
            <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
              {[
                { k: 'CPU', v: hwProfile.cpu },
                { k: 'RAM', v: hwProfile.ram },
                { k: 'GPU', v: hwProfile.gpu },
                { k: isFa ? 'صدا' : 'Audio', v: hwProfile.audio },
                { k: isFa ? 'حافظه' : 'Storage', v: hwProfile.storage },
                { k: isFa ? 'چیپ‌ست' : 'Chipset', v: hwProfile.chipset },
              ].map((s) => (
                <div key={s.k} className="p-2 rounded-xl bg-white/[0.05] border border-white/10 min-w-0">
                  <div className="text-[9px] text-slate-400 uppercase">{s.k}</div>
                  <div className="font-bold text-white truncate mt-0.5">{s.v}</div>
                </div>
              ))}
            </div>

            {/* Live WEI Benchmark */}
            <div className="p-3 rounded-2xl bg-sky-500/10 border border-sky-400/35 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-white">
                    {isFa ? 'شاخص تجربه ویندوز (WEI)' : 'Windows Experience Index'}
                  </div>
                  <div className="text-[10px] text-sky-200 font-mono">
                    {hwBaseScore.toFixed(1)} / {hwProfile.wei.scaleMax.toFixed(1)}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={hwWeiRunning}
                  onClick={runMobileWei}
                  className="px-3 py-1.5 rounded-xl bg-sky-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
                >
                  {hwWeiRunning
                    ? `${hwWeiPct}%`
                    : isFa
                      ? 'اجرای بنچمارک'
                      : 'Run WEI'}
                </button>
              </div>
              {(hwWeiRunning || hwWeiDone) && (
                <div className="h-2 rounded-full bg-black/45 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-300"
                    style={{ width: `${hwWeiPct}%` }}
                  />
                </div>
              )}
              <div className="grid grid-cols-5 gap-1 text-center text-[9.5px] font-mono">
                {(
                  [
                    ['CPU', hwProfile.wei.cpu],
                    ['RAM', hwProfile.wei.ram],
                    ['GFX', hwProfile.wei.graphics],
                    ['3D', hwProfile.wei.gaming],
                    ['DISK', hwProfile.wei.disk],
                  ] as const
                ).map(([lbl, val]) => (
                  <div key={lbl} className="p-1.5 rounded-lg bg-black/35 border border-white/10">
                    <div className="text-slate-400 text-[8.5px]">{lbl}</div>
                    <div className="font-bold text-white">{val.toFixed(1)}</div>
                  </div>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setHwLabOpen(false);
                window.dispatchEvent(new CustomEvent('wes:open-lock-screen', { detail: { mode: 'lock' } }));
              }}
              className="w-full py-2.5 rounded-2xl bg-sky-500/20 border border-sky-400/45 text-sky-100 text-xs font-bold cursor-pointer"
            >
              {isFa ? 'پیش‌نمایش صفحه قفل (Lock / Windows Hello)' : 'Preview Lock Screen (Windows Hello)'}
            </button>
              </>
            )}

            {hwLabTab === 'hardware' && (
            /* Expandable 7-Category Device Manager */
            <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/12 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-white">
                  {isFa ? 'مدیریت دستگاه‌ها (devmgmt.msc)' : 'Device Manager (7 Classes)'}
                </div>
                <button
                  type="button"
                  onClick={runMobileHwScan}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold cursor-pointer"
                >
                  {isFa ? 'اسکن سخت‌افزار' : 'Scan HW'}
                </button>
              </div>
              {hwScanNote && (
                <div className="p-2 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-[10.5px] text-emerald-100">
                  {hwScanNote}
                </div>
              )}
              <div className="space-y-1">
                {hwProfile.categories.map((cat) => {
                  const open = Boolean(hwExpanded[cat.id]);
                  return (
                    <div key={cat.id} className="rounded-xl bg-black/30 border border-white/10 overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          setHwExpanded((prev) => ({ ...prev, [cat.id]: !prev[cat.id] }))
                        }
                        className="w-full flex items-center justify-between px-2.5 py-2 text-[11px] font-bold text-slate-100 cursor-pointer"
                      >
                        <span className="truncate">{isFa ? cat.labelFa : cat.labelEn}</span>
                        <span className="font-mono text-xs opacity-70">{open ? '−' : '+'}</span>
                      </button>
                      {open && (
                        <div className="px-2.5 pb-2 space-y-1 border-t border-white/10 pt-1.5">
                          {cat.devices.map((d) => (
                            <div key={d.id} className="text-[10.5px]">
                              <div className="font-semibold text-sky-200">{d.name}</div>
                              <div className="text-[9.5px] text-slate-400 font-mono">
                                {d.vendor} · v{d.driverVersion} · {d.resource}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            )}
          </div>
        </div>
      )}

      {/* Phase 5B-1: Mobile Touch VFS & Notepad Studio */}
      {vfsSheetOpen && (
        <div
          data-testid="mobile-vfs-sheet"
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-[120] bg-[#0B1120] text-slate-100 flex flex-col overflow-hidden"
          style={{
            height: '100dvh',
            paddingTop: 'max(10px, env(safe-area-inset-top))',
            paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
            paddingLeft: 'max(12px, env(safe-area-inset-left))',
            paddingRight: 'max(12px, env(safe-area-inset-right))',
          }}
        >
          {/* Sheet Header */}
          <div className="shrink-0 flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
            <div className="min-w-0">
              <div className="text-sm font-extrabold truncate">
                {vfsEditorId
                  ? vfs.nodes[vfsEditorId]?.name ?? 'Notepad'
                  : vfsViewerId
                    ? vfs.nodes[vfsViewerId]?.name ?? 'Image'
                    : isFa
                      ? 'فایل‌های سیستم و دفترچه'
                      : 'VFS Files & Notepad'}
              </div>
              <div className="text-[10px] text-sky-300/85 font-mono truncate">
                {formatBytes(vfs.totalUsedBytes)} / {formatBytes(vfs.maxTotalBytes)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (vfsEditorId) setVfsEditorId(null);
                else if (vfsViewerId) setVfsViewerId(null);
                else setVfsSheetOpen(false);
              }}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white cursor-pointer shrink-0"
              aria-label="Close"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="2">
                <path d="M3 3l10 10M13 3L3 13" />
              </svg>
            </button>
          </div>

          {vfsStatusNote && (
            <div className="shrink-0 mt-2 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-100 text-[11px] font-semibold">
              {vfsStatusNote}
            </div>
          )}

          {/* Embedded Touch Notepad */}
          {vfsEditorId ? (
            <div className="flex-1 min-h-0 flex flex-col gap-2 pt-2.5">
              <div className="shrink-0 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={vfsEditorFind}
                  onChange={(e) => setVfsEditorFind(e.target.value)}
                  placeholder={isFa ? 'جستجو در متن...' : 'Find text...'}
                  className="flex-1 min-w-[120px] min-h-[44px] px-3 rounded-xl bg-white/10 border border-white/15 text-xs outline-none text-white"
                />
                <button
                  type="button"
                  onClick={() => setVfsEditorWrap((w) => !w)}
                  className="min-h-[44px] px-3 rounded-xl bg-white/10 border border-white/15 text-[11px] font-semibold cursor-pointer"
                >
                  {vfsEditorWrap ? 'Wrap: ON' : 'Wrap: OFF'}
                </button>
              </div>
              <textarea
                value={vfsEditorText}
                onChange={(e) => setVfsEditorText(e.target.value)}
                wrap={vfsEditorWrap ? 'soft' : 'off'}
                className="flex-1 min-h-0 w-full p-3 rounded-xl bg-slate-950 border border-white/15 text-slate-100 font-mono text-xs leading-relaxed outline-none resize-none"
              />
              {vfsEditorFind.trim() && (
                <div className="shrink-0 text-[10.5px] text-sky-300 font-mono">
                  {isFa ? 'تعداد تطابق:' : 'Matches:'}{' '}
                  {vfsEditorText.toLowerCase().split(vfsEditorFind.toLowerCase()).length - 1}
                </div>
              )}
              <div className="shrink-0 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    vfsWriteFile(vfsEditorId, vfsEditorText);
                    setVfsStatusNote(isFa ? 'فایل در VFS ذخیره شد.' : 'Saved to shared VFS.');
                    window.setTimeout(() => setVfsStatusNote(null), 1800);
                  }}
                  className="min-h-[44px] rounded-xl bg-[#0078D7] text-white text-xs font-bold cursor-pointer"
                >
                  {isFa ? 'ذخیره در VFS' : 'Save to VFS'}
                </button>
                <button
                  type="button"
                  onClick={() => exportNodeToRealPc(vfsEditorId)}
                  className="min-h-[44px] rounded-xl bg-white/10 border border-white/20 text-white text-xs font-semibold cursor-pointer"
                >
                  {isFa ? 'دانلود روی گوشی' : 'Download to Phone'}
                </button>
              </div>
            </div>
          ) : vfsViewerId ? (
            /* Embedded Touch Image Preview */
            <div className="flex-1 min-h-0 flex flex-col gap-3 pt-3">
              <div className="flex-1 min-h-0 rounded-2xl bg-slate-950 border border-white/10 flex items-center justify-center p-2 overflow-hidden">
                <img
                  src={vfs.nodes[vfsViewerId]?.content ?? ''}
                  alt={vfs.nodes[vfsViewerId]?.name ?? ''}
                  className="max-w-full max-h-full object-contain rounded-lg"
                />
              </div>
              <div className="shrink-0 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const src = vfs.nodes[vfsViewerId]?.content ?? '';
                    if (src) {
                      setCustomWallpaperDataUrl(src);
                      setVfsStatusNote(isFa ? 'پس‌زمینه دسکتاپ تغییر کرد!' : 'Desktop wallpaper updated!');
                      window.setTimeout(() => setVfsStatusNote(null), 2000);
                    }
                  }}
                  className="min-h-[44px] rounded-xl bg-[#0078D7] text-white text-xs font-bold cursor-pointer"
                >
                  {isFa ? 'تنظیم والپیپر' : 'Set as Wallpaper'}
                </button>
                <button
                  type="button"
                  onClick={() => exportNodeToRealPc(vfsViewerId)}
                  className="min-h-[44px] rounded-xl bg-white/10 border border-white/20 text-white text-xs font-semibold cursor-pointer"
                >
                  {isFa ? 'دانلود' : 'Download'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetCustomWallpaper();
                  setVfsStatusNote(isFa ? 'والپیپر پیش‌فرض بازگشت.' : 'Default wallpaper restored.');
                  window.setTimeout(() => setVfsStatusNote(null), 1800);
                }}
                className="shrink-0 min-h-[44px] rounded-xl bg-white/5 border border-white/10 text-slate-300 text-xs cursor-pointer"
              >
                {isFa ? 'بازنشانی والپیپر پیش‌فرض' : 'Reset Default Wallpaper'}
              </button>
            </div>
          ) : (
            /* Folder Browser */
            <div className="flex-1 min-h-0 flex flex-col gap-2.5 pt-2.5">
              {/* Quick Folder Pills */}
              <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto pb-1">
                {[
                  { id: VFS_IDS.desktop, label: isFa ? 'دسکتاپ' : 'Desktop' },
                  { id: VFS_IDS.documents, label: isFa ? 'اسناد' : 'Documents' },
                  { id: VFS_IDS.pictures, label: isFa ? 'تصاویر' : 'Pictures' },
                  { id: VFS_PARTITION_D_ID, label: 'D:\\ Data' },
                  { id: VFS_PARTITION_E_ID, label: 'E:\\ Media' },
                  { id: VFS_OPTICAL_F_ID, label: 'F:\\ Optical' },
                  { id: VFS_USB_G_ID, label: 'G:\\ USB' },
                  { id: VFS_IDS.recycle, label: isFa ? 'سطل زباله' : 'Recycle Bin' },
                ].map((tab) => {
                  const count = Object.values(vfs.nodes).filter(
                    (n) => n.parentId === tab.id && !n.props?.hiddenSystem,
                  ).length;
                  const active = vfsDirId === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setVfsDirId(tab.id)}
                      className={`shrink-0 min-h-[44px] px-3 rounded-xl text-[11px] font-bold border cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#0078D7] border-sky-400 text-white'
                          : 'bg-white/5 border-white/10 text-slate-200'
                      }`}
                    >
                      {tab.label} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Action Buttons */}
              <input
                ref={vfsImportRef}
                type="file"
                multiple
                accept="text/*,image/*,.txt,.md,.json,.csv,.bat,.svg,.png,.jpg,.jpeg,.webp"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    const target = vfsDirId === VFS_IDS.recycle ? VFS_IDS.desktop : vfsDirId;
                    void importRealFiles(target, e.target.files, isFa);
                  }
                  e.target.value = '';
                }}
              />
              {vfsDirId === VFS_IDS.recycle ? (
                <button
                  type="button"
                  onClick={() => {
                    vfsEmptyBin();
                    setVfsStatusNote(isFa ? 'سطل زباله خالی شد.' : 'Recycle Bin emptied.');
                    window.setTimeout(() => setVfsStatusNote(null), 1600);
                  }}
                  className="shrink-0 min-h-[44px] rounded-xl bg-rose-600/25 border border-rose-400/50 text-rose-100 text-xs font-bold cursor-pointer"
                >
                  {isFa ? 'خالی کردن سطل زباله' : 'Empty Recycle Bin'}
                </button>
              ) : (
                <div className="shrink-0 grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setVfsCreateMode('file');
                      setVfsDraftName('NewNote.txt');
                    }}
                    className="min-h-[44px] rounded-xl bg-white/10 border border-white/15 text-[11px] font-bold cursor-pointer"
                  >
                    {isFa ? '+ فایل جدید' : '+ New File'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVfsCreateMode('folder');
                      setVfsDraftName('New Folder');
                    }}
                    className="min-h-[44px] rounded-xl bg-white/10 border border-white/15 text-[11px] font-bold cursor-pointer"
                  >
                    {isFa ? '+ پوشه' : '+ Folder'}
                  </button>
                  <button
                    type="button"
                    onClick={() => vfsImportRef.current?.click()}
                    className="min-h-[44px] rounded-xl bg-[#0078D7] text-white text-[11px] font-bold cursor-pointer"
                  >
                    {isFa ? 'آپلود از گوشی' : 'Import'}
                  </button>
                </div>
              )}

              {/* Create / Rename Inline Prompt */}
              {vfsCreateMode && (
                <div className="shrink-0 flex items-center gap-2 p-2 rounded-xl bg-white/10 border border-sky-400/40">
                  <input
                    type="text"
                    value={vfsDraftName}
                    onChange={(e) => setVfsDraftName(e.target.value)}
                    className="flex-1 min-w-0 min-h-[40px] px-2.5 rounded-lg bg-slate-950 text-white border border-white/20 text-xs"
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = vfsDraftName.trim();
                      if (clean) {
                        if (vfsCreateMode === 'file') {
                          const f = vfsCreateFile(vfsDirId, clean, '', 'text');
                          if (f) {
                            setVfsEditorId(f.id);
                            setVfsEditorText('');
                          }
                        } else if (vfsCreateMode === 'folder') {
                          vfsCreateFolder(vfsDirId, clean);
                        } else if (vfsCreateMode === 'rename' && vfsRenameTargetId) {
                          vfsRenameNode(vfsRenameTargetId, clean);
                        }
                      }
                      setVfsCreateMode(null);
                      setVfsRenameTargetId(null);
                    }}
                    className="min-h-[40px] px-3 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    OK
                  </button>
                </div>
              )}

              {/* File List */}
              <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pb-2">
                {Object.values(vfs.nodes)
                  .filter((n) => n.parentId === vfsDirId && !n.props?.hiddenSystem)
                  .map((node) => {
                    const bytes = getNodeSizeBytes(vfs.nodes, node.id);
                    return (
                      <div
                        key={node.id}
                        className="p-2.5 rounded-2xl bg-white/[0.06] border border-white/10 flex flex-col gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (node.kind === 'folder' || node.kind === 'drive') {
                              setVfsDirId(node.id);
                            } else if (isImageNode(node)) {
                              setVfsViewerId(node.id);
                            } else {
                              setVfsEditorId(node.id);
                              setVfsEditorText(node.content ?? '');
                            }
                          }}
                          className="w-full flex items-center gap-2.5 text-start cursor-pointer min-h-[36px]"
                        >
                          {node.kind === 'folder' ? (
                            <EraSpecialFolderIcon
                              era={activeEra}
                              folderKind={detectSpecialFolderKind(node)}
                              size={24}
                            />
                          ) : node.kind === 'drive' ? (
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="1.9" className="shrink-0">
                              <rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="17" cy="12" r="1" />
                            </svg>
                          ) : (
                            <EraFileIcon era={activeEra} node={node} size={24} />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold truncate">{node.name}</div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {node.kind === 'folder' ? 'Folder' : formatBytes(bytes)}
                            </div>
                          </div>
                        </button>
                        <div className="flex items-center gap-1.5 justify-end">
                          {vfsDirId === VFS_IDS.recycle ? (
                            <button
                              type="button"
                              onClick={() => vfsRestoreFromBin(node.id)}
                              className="min-h-[38px] px-3 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              {isFa ? 'بازیابی' : 'Restore'}
                            </button>
                          ) : (
                            <>
                              {!node.systemFolder && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setVfsRenameTargetId(node.id);
                                    setVfsDraftName(node.name);
                                    setVfsCreateMode('rename');
                                  }}
                                  className="min-h-[38px] px-2.5 rounded-lg bg-white/10 text-[10.5px] cursor-pointer"
                                >
                                  {isFa ? 'تغییر نام' : 'Rename'}
                                </button>
                              )}
                              {node.kind === 'file' && (
                                <button
                                  type="button"
                                  onClick={() => exportNodeToRealPc(node.id)}
                                  className="min-h-[38px] px-2.5 rounded-lg bg-white/10 text-[10.5px] cursor-pointer"
                                >
                                  {isFa ? 'دانلود' : 'Save'}
                                </button>
                              )}
                              {!node.systemFolder && (
                                <button
                                  type="button"
                                  onClick={() => vfsDeleteToBin(node.id)}
                                  className="min-h-[38px] px-2.5 rounded-lg bg-rose-500/20 text-rose-200 text-[10.5px] cursor-pointer"
                                >
                                  {isFa ? 'حذف' : 'Delete'}
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Phase 5B-2: Mobile Live Touch Terminal Sheet */}
      {termSheetOpen && (
        <div
          data-testid="mobile-terminal-sheet"
          dir="ltr"
          className="fixed inset-0 z-[125] bg-[#070B14] text-slate-100 flex flex-col overflow-hidden"
          style={{
            height: '100dvh',
            paddingTop: 'max(10px, env(safe-area-inset-top))',
            paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
            paddingLeft: 'max(10px, env(safe-area-inset-left))',
            paddingRight: 'max(10px, env(safe-area-inset-right))',
          }}
        >
          <div className="shrink-0 flex items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">
                {isFa ? 'ترمینال زنده و اسکریپت (.bat)' : 'Live Touch Terminal'}
              </div>
              <div className="text-[10px] font-mono text-sky-300/85 truncate">
                {getEraPrompt(termSessionRef.current.cwdId, selectedEra, termProfile)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                termAbortRef.current?.abort();
                setTermMatrix(false);
                setTermSheetOpen(false);
              }}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white cursor-pointer shrink-0"
              aria-label="Close"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="2">
                <path d="M3 3l10 10M13 3L3 13" />
              </svg>
            </button>
          </div>

          {/* Profile Pills */}
          <div className="shrink-0 flex items-center gap-1.5 py-2 overflow-x-auto">
            {(
              [
                ['dos', 'MS-DOS'],
                ['cmd', 'CMD'],
                ['powershell', 'PowerShell'],
                ['museum', 'Win 11'],
              ] as const
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => switchMobileTermProfile(id)}
                className={`shrink-0 min-h-[40px] px-3 rounded-xl text-[11px] font-bold border cursor-pointer ${
                  termProfile === id
                    ? 'bg-[#0078D7] border-sky-400 text-white'
                    : 'bg-white/5 border-white/15 text-slate-300'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* 1-Tap Quick Command Ribbon */}
          <div className="shrink-0 flex items-center gap-1.5 pb-2 overflow-x-auto">
            {[
              'dir',
              'tree',
              'systeminfo',
              'ipconfig',
              'ping google.com',
              'Desktop\\Welcome_Script.bat',
              'sfc /scannow',
              'color 0a',
              'matrix',
              'cls',
            ].map((qcmd) => (
              <button
                key={qcmd}
                type="button"
                onClick={() => void runMobileCommand(qcmd)}
                className="shrink-0 min-h-[38px] px-2.5 rounded-lg bg-white/10 border border-white/15 text-[10.5px] font-mono text-sky-200 whitespace-nowrap cursor-pointer"
              >
                {qcmd}
              </button>
            ))}
          </div>

          {/* Terminal Output */}
          <div
            ref={termScrollRef}
            onClick={() => termMatrix && setTermMatrix(false)}
            className="flex-1 min-h-0 overflow-y-auto rounded-2xl p-3 font-mono text-[11.5px] leading-snug border border-white/15 whitespace-pre-wrap break-words"
            style={{ background: termMatrix ? '#000000' : termBg, color: termMatrix ? '#22C55E' : termFg }}
          >
            {termMatrix ? (
              <div className="h-full flex flex-col items-center justify-center gap-2 text-center text-emerald-400">
                <div className="tracking-widest font-bold text-sm">01011001 01001101 01010111</div>
                <div className="text-[11px] opacity-80">MATRIX DIGITAL RAIN ACTIVE</div>
                <div className="text-[10px] opacity-65">Tap screen or press Ctrl+C to exit</div>
              </div>
            ) : (
              termLines.map((ln) => (
                <div
                  key={ln.id}
                  style={{
                    color:
                      ln.tone === 'error'
                        ? '#F87171'
                        : ln.tone === 'warn'
                          ? '#FBBF24'
                          : ln.tone === 'success'
                            ? '#4ADE80'
                            : ln.tone === 'info'
                              ? '#38BDF8'
                              : ln.tone === 'accent'
                                ? '#FDE047'
                                : termFg,
                  }}
                >
                  {ln.text || ' '}
                </div>
              ))
            )}
          </div>

          {/* Hardware Accessory Bar */}
          <div className="shrink-0 grid grid-cols-5 gap-1.5 pt-2">
            <button
              type="button"
              onClick={() => {
                const hits = autocompleteTerminalInput(termInput, termSessionRef.current.cwdId, selectedEra);
                if (hits.length > 0) setTermInput(hits[0]);
              }}
              className="min-h-[44px] rounded-xl bg-white/10 border border-white/15 text-[11px] font-bold cursor-pointer"
            >
              Tab
            </button>
            <button
              type="button"
              onClick={() => {
                if (termHistory.length === 0) return;
                const next = termHistIdx < 0 ? termHistory.length - 1 : Math.max(0, termHistIdx - 1);
                setTermHistIdx(next);
                setTermInput(termHistory[next]);
              }}
              className="min-h-[44px] rounded-xl bg-white/10 border border-white/15 text-xs font-bold cursor-pointer"
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => {
                if (termHistIdx < 0) return;
                const next = termHistIdx + 1;
                if (next >= termHistory.length) {
                  setTermHistIdx(-1);
                  setTermInput('');
                } else {
                  setTermHistIdx(next);
                  setTermInput(termHistory[next]);
                }
              }}
              className="min-h-[44px] rounded-xl bg-white/10 border border-white/15 text-xs font-bold cursor-pointer"
            >
              ↓
            </button>
            <button
              type="button"
              onClick={() => {
                if (termMatrix) setTermMatrix(false);
                else if (termRunning) termAbortRef.current?.abort();
                else setTermInput('');
              }}
              className="min-h-[44px] rounded-xl bg-rose-500/25 border border-rose-400/40 text-rose-100 text-[10.5px] font-bold cursor-pointer"
            >
              Ctrl+C
            </button>
            <button
              type="button"
              onClick={() => void runMobileCommand(termInput)}
              className="min-h-[44px] rounded-xl bg-[#0078D7] text-white text-[11px] font-extrabold cursor-pointer"
            >
              Run
            </button>
          </div>

          <input
            type="text"
            value={termInput}
            onChange={(e) => setTermInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void runMobileCommand(termInput);
              }
            }}
            placeholder="Type command (e.g. dir, help, matrix)..."
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="shrink-0 mt-2 min-h-[44px] px-3 rounded-xl bg-slate-950 border border-white/20 text-white font-mono text-xs outline-none"
          />
        </div>
      )}
      {/* Phase 6A-2: Mobile Spotlight Quick-Search Sheet (84+ Live Actions) */}
      {spotlightOpen && (
        <div
          data-testid="mobile-spotlight-sheet"
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-[12400] bg-[#060B16] text-slate-100 flex flex-col overflow-hidden overflow-x-hidden"
          style={{
            height: '100dvh',
            paddingTop: 'max(10px, env(safe-area-inset-top, 0px))',
            paddingBottom: 'max(12px, env(safe-area-inset-bottom, 0px))',
          }}
        >
          <div className="shrink-0 px-3 pb-2 border-b border-white/12 flex items-center gap-2">
            <div className="flex-1 min-w-0 relative flex items-center">
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke={meta.accentHex} strokeWidth="2" aria-hidden="true" className="absolute start-3 pointer-events-none">
                <circle cx="7" cy="7" r="4.5" />
                <path d="M10.5 10.5L14 14" strokeLinecap="round" />
              </svg>
              <input
                type="text"
                autoFocus
                value={spotlightQuery}
                onChange={(e) => setSpotlightQuery(e.target.value)}
                placeholder={isFa ? 'جستجوی بازی، سایت، ابزار یا راز...' : 'Search games, sites, tools or eggs...'}
                className="w-full min-h-[42px] ps-9 pe-3 rounded-xl bg-white/[0.08] border border-white/20 text-xs text-white placeholder:text-slate-400 outline-none focus:border-sky-400"
              />
            </div>
            <button
              type="button"
              onClick={() => setSpotlightOpen(false)}
              className="min-h-[42px] px-3 rounded-xl bg-white/10 border border-white/15 text-xs font-semibold shrink-0 cursor-pointer"
            >
              {isFa ? 'بستن' : 'Close'}
            </button>
          </div>

          <div className="shrink-0 px-3 py-2 border-b border-white/10 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {COMMAND_CATEGORIES.map((cat) => {
              const active = spotlightCat === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSpotlightCat(cat.id)}
                  className={`shrink-0 px-2.5 py-1.5 rounded-full text-[11px] font-semibold border cursor-pointer whitespace-nowrap ${
                    active ? 'bg-sky-500 border-white text-white' : 'bg-white/[0.06] border-white/12 text-slate-300'
                  }`}
                >
                  {isFa ? cat.labelFa : cat.labelEn}
                </button>
              );
            })}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2 space-y-1.5">
            {spotlightResults.map((item) => {
              const accent = item.accentHex ?? meta.accentHex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => executeMobileCommand(item)}
                  className="w-full p-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/10 flex items-center justify-between gap-2.5 text-start cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center border shrink-0"
                      style={{ borderColor: `${accent}66`, background: `${accent}24`, color: accent }}
                    >
                      {item.action.kind === 'switch-era' ? (
                        <EraWindowsLogo era={item.action.era} size={18} />
                      ) : item.appIcon ? (
                        <AppSpecificIcon id={item.appIcon} size={19} era={selectedEra} />
                      ) : (
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                          <circle cx="8" cy="8" r="5" />
                        </svg>
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{isFa ? item.titleFa : item.titleEn}</div>
                      <div className="text-[10px] text-slate-300/80 truncate">{isFa ? item.subtitleFa : item.subtitleEn}</div>
                    </div>
                  </div>
                  <span className="shrink-0 px-1.5 py-0.5 rounded bg-black/40 border border-white/15 text-[9px] font-mono text-slate-200">
                    {item.eraTag}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="shrink-0 px-3 pt-2 border-t border-white/12 flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-mono text-slate-400">{spotlightResults.length} items</span>
            <button
              type="button"
              data-testid="mobile-spotlight-surprise"
              onClick={() => {
                const pool = COMMAND_CATALOG.filter((c) => c.surprise);
                const pick = pool[Math.floor(Math.random() * pool.length)] ?? COMMAND_CATALOG[0];
                if (pick) executeMobileCommand(pick);
              }}
              className="min-h-[40px] px-4 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs cursor-pointer"
            >
              {isFa ? 'غافلگیرم کن!' : 'Surprise Me!'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
