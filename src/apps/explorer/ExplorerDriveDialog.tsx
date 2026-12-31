/**
 * Phase 5A-F4: Authentic Era-Styled Drive Properties Modal with SVG Used-vs-Free Pie Chart & Disk Cleanup
 * Zero Unicode emojis — pure React, inline SVG & SystemSettingsStore wiring!
 */
import React, { useState } from 'react';
import { playHardwarePlugChime } from '../../browser/retroBrowserAudio';
import type { EraId } from '../../kernel/types';
import { Z_LAYERS } from '../../kernel/zLayers';
import { emitOsNotification } from '../../system/EraNotificationToast';
import { useSystemSettings } from '../../system/systemSettingsStore';
import type { EraStorageSpec } from './explorerDriveMeta';

export interface DrivePropsTarget {
  letter: 'A' | 'C' | 'D' | 'E' | 'F' | 'G';
  label: string;
}

export const ExplorerDriveDialog: React.FC<{
  era: EraId;
  target: DrivePropsTarget;
  spec: EraStorageSpec;
  darkMode: boolean;
  isFa: boolean;
  onClose: () => void;
}> = ({ era, target, spec, darkMode, isFa, onClose }) => {
  const { adjustStorageUsedGb } = useSystemSettings();
  const [labelDraft, setLabelDraft] = useState(target.label.replace(/\s*\([ACDEFG]:\)\s*$/i, ''));
  const [cleaning, setCleaning] = useState(false);
  const [cleanedMsg, setCleanedMsg] = useState<string | null>(null);

  const usedPct =
    target.letter === 'C'
      ? spec.cUsedPct
      : target.letter === 'D'
        ? spec.dUsedPct
        : target.letter === 'E'
          ? spec.hasHardDiskE
            ? spec.eUsedPct
            : spec.opticalUsedPct
          : target.letter === 'F'
            ? spec.opticalUsedPct
            : target.letter === 'G'
              ? spec.usbUsedPct
              : 42;

  const isOptical = target.letter === 'F' || (target.letter === 'E' && !spec.hasHardDiskE);
  const fsLabel = isOptical
    ? era === '3.1' || era === '95' || era === 'xp'
      ? 'CDFS'
      : 'UDF'
    : target.letter === 'A'
      ? 'FAT12'
      : target.letter === 'G'
        ? 'FAT32'
        : spec.fileSystem;

  const capLabel =
    target.letter === 'C'
      ? spec.cTotalLabel
      : target.letter === 'D'
        ? spec.dTotalLabel
        : target.letter === 'E'
          ? spec.hasHardDiskE
            ? spec.eTotalLabel
            : spec.opticalSizeLabel.split('/')[1]?.trim() ?? '650 MB'
          : target.letter === 'F'
            ? spec.opticalSizeLabel.split('/')[1]?.trim() ?? '4.7 GB'
            : target.letter === 'G'
              ? spec.usbSizeLabel
              : '1.44 MB';

  const usedLabel =
    target.letter === 'C'
      ? spec.cUsedLabel
      : target.letter === 'D'
        ? spec.dUsedLabel
        : target.letter === 'E'
          ? spec.hasHardDiskE
            ? spec.eUsedLabel
            : spec.opticalSizeLabel.split('/')[0]?.trim() ?? '580 MB'
          : target.letter === 'F'
            ? spec.opticalSizeLabel.split('/')[0]?.trim() ?? '3.8 GB'
            : target.letter === 'G'
              ? `${Math.round(usedPct)}%`
              : '612 KB';

  const freeLabel =
    target.letter === 'C'
      ? spec.cFreeLabel
      : target.letter === 'D'
        ? spec.dFreeLabel
        : target.letter === 'E'
          ? spec.hasHardDiskE
            ? spec.eFreeLabel
            : '0 bytes (Read-only)'
          : target.letter === 'F'
            ? '0 bytes (Read-only)'
            : target.letter === 'G'
              ? `${100 - usedPct}%`
              : '828 KB';

  // Real SVG Pie Chart Slice (Blue Used vs Magenta/Pink Free)
  const r = 46;
  const cx = 60;
  const cy = 60;
  const angle = Math.max(0.01, Math.min(0.99, usedPct / 100)) * Math.PI * 2;
  const xEnd = cx + r * Math.sin(angle);
  const yEnd = cy - r * Math.cos(angle);
  const largeArc = usedPct > 50 ? 1 : 0;
  const usedPath = `M ${cx} ${cy} L ${cx} ${cy - r} A ${r} ${r} 0 ${largeArc} 1 ${xEnd} ${yEnd} Z`;

  const runCleanup = () => {
    if (target.letter !== 'C' || cleaning) return;
    setCleaning(true);
    setCleanedMsg(null);
    window.setTimeout(() => {
      adjustStorageUsedGb(-5.6);
      setCleaning(false);
      const freedText = spec.cTotalMb < 1024 ? '18.4 MB' : spec.cTotalMb <= 4096 ? '220 MB' : '5.6 GB';
      setCleanedMsg(
        isFa
          ? `پاک‌سازی انجام شد: ${freedText} فضای موقت آزاد شد!`
          : `Disk Cleanup freed ${freedText} of temporary files!`,
      );
      playHardwarePlugChime(false);
      emitOsNotification({
        title: isFa ? 'پاک‌سازی دیسک (Disk Cleanup)' : 'Disk Cleanup Complete',
        body: isFa
          ? `${freedText} از فایل‌های موقت درایو C: با موفقیت پاک شد.`
          : `Freed ${freedText} on Local Disk (C:).`,
        appName: 'Disk Cleanup',
        iconKind: 'system',
      });
    }, 650);
  };

  const isClassic = era === '1.0' || era === '3.1' || era === '95';
  const isXP = era === 'xp';
  const isAero = era === 'vista' || era === '7';
  const isDarkModern = (era === '10' || era === '11') && darkMode;

  const boxClass = isClassic
    ? 'bg-[#C0C0C0] text-black border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] rounded-none shadow-[4px_4px_0_rgba(0,0,0,0.45)]'
    : isXP
      ? 'bg-[#ECE9D8] text-black border-2 border-[#0054E3] rounded-t-lg shadow-2xl'
      : isAero
        ? 'bg-[#F0F7FD]/96 text-slate-900 border border-[#7DA2CE] rounded-xl backdrop-blur-xl shadow-2xl'
        : era === '8'
          ? 'bg-white text-slate-900 border border-[#0072C6] rounded-none shadow-2xl'
          : isDarkModern
            ? `bg-[#202020] text-white border border-white/15 shadow-2xl ${era === '11' ? 'rounded-xl' : 'rounded-none'}`
            : `bg-[#F3F3F3] text-slate-900 border border-slate-300 shadow-2xl ${era === '11' ? 'rounded-xl' : 'rounded-none'}`;

  return (
    <div
      data-testid="explorer-drive-properties-dialog"
      dir={isFa ? 'rtl' : 'ltr'}
      className="fixed inset-0 bg-black/45 flex items-center justify-center p-3"
      style={{ zIndex: Z_LAYERS.uac + 10 }}
      onPointerDown={onClose}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`w-[380px] max-w-[94vw] max-h-[85dvh] overflow-y-auto text-xs select-none ${boxClass}`}
      >
        <div
          className="px-3.5 py-2 font-semibold flex items-center justify-between text-white"
          style={{
            background: isClassic
              ? '#000080'
              : isXP
                ? 'linear-gradient(180deg, #0058EE 0%, #0054E3 100%)'
                : isAero
                  ? 'linear-gradient(90deg, #1E6FA8, #0D4F6B)'
                  : '#0078D4',
          }}
        >
          <span>
            {labelDraft || target.letter} ({target.letter}:) — {isFa ? 'مشخصات' : 'Properties'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="w-5 h-5 rounded-xs hover:bg-red-600 flex items-center justify-center cursor-pointer"
          >
            ×
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold shrink-0">{isFa ? 'برچسب:' : 'Label:'}</span>
            <input
              type="text"
              value={labelDraft}
              onChange={(e) => setLabelDraft(e.target.value)}
              disabled={isOptical}
              className="flex-1 px-2 py-1 border border-slate-400 bg-white text-black text-[11px] rounded-xs outline-none disabled:opacity-60"
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5 border-y border-current/15 py-2 text-[11px]">
            <span className="opacity-75">{isFa ? 'نوع:' : 'Type:'}</span>
            <span className="font-semibold">
              {target.letter === 'C' || target.letter === 'D' || (target.letter === 'E' && spec.hasHardDiskE)
                ? 'Local Disk'
                : isOptical
                  ? 'Optical Disc Drive'
                  : target.letter === 'G'
                    ? 'Removable Disk (USB)'
                    : 'Floppy Disk Drive'}
            </span>
            <span className="opacity-75">{isFa ? 'فایل‌سیستم:' : 'File system:'}</span>
            <span className="font-mono font-bold text-sky-600">{fsLabel}</span>
          </div>

          <div className="flex items-center gap-4">
            <svg width="120" height="120" viewBox="0 0 120 120" className="shrink-0 drop-shadow">
              <circle cx={cx} cy={cy} r={r} fill="#EC4899" stroke="#9D174D" strokeWidth="1.2" />
              <path d={usedPath} fill="#2563EB" stroke="#1E3A8A" strokeWidth="1" />
              <circle cx={cx - 12} cy={cy - 14} r="10" fill="#FFFFFF" opacity="0.16" />
            </svg>
            <div className="space-y-1.5 text-[11px] flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#2563EB] inline-block" />
                  {isFa ? 'مصرف‌شده:' : 'Used:'}
                </span>
                <span className="font-mono font-semibold">{usedLabel}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#EC4899] inline-block" />
                  {isFa ? 'آزاد:' : 'Free:'}
                </span>
                <span className="font-mono font-semibold">{freeLabel}</span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-current/15 pt-1">
                <span className="opacity-75">{isFa ? 'ظرفیت:' : 'Capacity:'}</span>
                <span className="font-mono font-bold">{capLabel}</span>
              </div>
            </div>
          </div>

          {cleanedMsg && (
            <div className="p-2 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 text-[10.5px] font-semibold">
              {cleanedMsg}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-current/15">
            {target.letter === 'C' ? (
              <button
                type="button"
                data-testid="drive-props-cleanup-btn"
                disabled={cleaning}
                onClick={runCleanup}
                className="px-3 py-1.5 rounded-xs border border-current/30 bg-white/80 hover:bg-sky-100 text-slate-900 font-semibold cursor-pointer disabled:opacity-50"
              >
                {cleaning ? (isFa ? 'در حال پاک‌سازی...' : 'Cleaning...') : (isFa ? 'پاک‌سازی دیسک (Disk Cleanup)' : 'Disk Cleanup')}
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xs bg-[#0078D4] hover:bg-[#106EBE] text-white font-semibold cursor-pointer"
            >
              {isFa ? 'تأیید' : 'OK'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
