import React, { useEffect, useState } from 'react';
import { useRealismStore } from '../../components/realismStore';
import { EraIcon } from '../../eras/icons';
import { ERA_CONFIG, nextEra } from '../../kernel/eraConfig';
import { useSystem } from '../../kernel/system';
import { ERA_ORDER, EraId } from '../../kernel/types';
import { useWindowManager } from '../../kernel/windowManager';

interface AppWindowProps {
  windowId: string;
  props: Record<string, unknown>;
}

const COPY_FILES = [
  'KERNEL32.DLL',
  'NTDLL.DLL',
  'USER32.DLL',
  'GDI32.DLL',
  'SHELL32.DLL',
  'EXPLORER.EXE',
  'WIN32K.SYS',
  'UXTHEME.DLL',
];

export const UpgradeWizard: React.FC<AppWindowProps> = ({ windowId, props }) => {
  const currentEra = useSystem((s) => s.era);
  const switchEra = useSystem((s) => s.switchEra);
  const forceClose = useWindowManager((s) => s.forceClose);

  const defaultTarget =
    (typeof props.targetEra === 'string' ? (props.targetEra as EraId) : null) ??
    nextEra(currentEra) ??
    '11';

  const [targetEra, setTargetEra] = useState<EraId>(defaultTarget);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [acceptedEula, setAcceptedEula] = useState(false);
  const [keyParts, setKeyParts] = useState(['', '', '', '', '']);
  const [progress, setProgress] = useState(0);
  const [currentFile, setCurrentFile] = useState(COPY_FILES[0]);

  const targetCfg = ERA_CONFIG[targetEra];

  useEffect(() => {
    if (step !== 4) return;
    setProgress(5);
    const start = performance.now();
    const duration = 1700;

    const timer = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      const fileIdx = Math.min(
        COPY_FILES.length - 1,
        Math.floor((pct / 100) * COPY_FILES.length),
      );
      setCurrentFile(COPY_FILES[fileIdx]);

      if (pct >= 100) {
        window.clearInterval(timer);
        forceClose(windowId);
        useRealismStore.getState().setSetupWizardTarget(targetEra);
      }
    }, 60);

    return () => window.clearInterval(timer);
  }, [step, targetEra, forceClose, switchEra, windowId]);

  const keyValid = keyParts.every((p) => p.trim().length === 5);

  const autoFillKey = () => {
    setKeyParts(['TEMPO', 'HYPER', 'VISOR', 'WINOS', String(targetCfg.year).padEnd(5, 'X')]);
  };

  return (
    <div className="flex flex-col h-full text-xs select-none">
      {/* Setup Banner Header */}
      <div
        className="px-4 py-3 text-white flex items-center justify-between shrink-0"
        style={{ background: 'linear-gradient(90deg, #003399 0%, #1E6BE6 100%)' }}
      >
        <div>
          <div className="text-base font-bold">{targetCfg.label} Setup Wizard</div>
          <div className="text-[11px] opacity-85">
            In-Place Temporal Upgrade ({ERA_CONFIG[currentEra].label} → {targetCfg.label})
          </div>
        </div>
        <EraIcon kind="winver" size={30} era={targetEra} />
      </div>

      {/* Step Body */}
      <div className="flex-1 min-h-0 p-4 overflow-y-auto bg-white text-black space-y-3">
        {step === 1 && (
          <div className="space-y-3">
            <div className="text-sm font-bold text-[#003399]">
              <button
                type="button"
                onClick={() => {
                  forceClose(windowId);
                  useRealismStore.getState().setSetupWizardTarget(targetEra);
                }}
                className="mb-2 px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer block"
              >
                ▶ Launch Fullscreen {targetCfg.label} Setup Installer
              </button>
              Welcome to {targetCfg.label} ({targetCfg.year})
            </div>
            <p className="leading-relaxed text-neutral-700">
              This wizard upgrades your active operating system while preserving 100% of your files in{' '}
              <b>C:\</b>, desktop icons, Recycle Bin contents, and Registry preferences.
            </p>
            <div className="p-3 bg-blue-50 border border-blue-200 rounded space-y-1.5">
              <div className="font-semibold">Target Edition:</div>
              <select
                value={targetEra}
                onChange={(e) => setTargetEra(e.target.value as EraId)}
                className="w-full px-2 py-1 bg-white border border-blue-400"
              >
                {ERA_ORDER.map((id) => (
                  <option key={id} value={id}>
                    {ERA_CONFIG[id].label} ({ERA_CONFIG[id].year}) — {ERA_CONFIG[id].versionText}
                  </option>
                ))}
              </select>
              <div className="text-[11px] text-blue-900 pt-1">
                Design DNA: {targetCfg.designDNA.notes}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-2.5">
            <div className="font-bold text-sm">End-User License Agreement (EULA)</div>
            <div className="h-36 overflow-y-auto p-2.5 bg-neutral-50 border border-neutral-300 font-mono text-[11px] leading-relaxed select-text">
              MICROSOFT TEMPORAL HYPERVISOR SOFTWARE LICENSE TERMS{'\n\n'}
              1. GRANT OF TIME-TRAVEL CONTINUITY. All text documents, paintings, directories, and registry hives created in {ERA_CONFIG[currentEra].label} are guaranteed unbroken persistence upon migration to {targetCfg.label}.{'\n\n'}
              2. ZERO EXTERNAL ASSETS CLAUSE. All icons, shaders, and audio waves are synthesized locally inside your browser hypervisor.
            </div>
            <label className="flex items-center gap-2 pt-1 font-semibold cursor-pointer">
              <input
                type="checkbox"
                data-testid="upgrade-eula-checkbox"
                checked={acceptedEula}
                onChange={(e) => setAcceptedEula(e.target.checked)}
              />
              <span>I accept the license terms</span>
            </label>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <div className="font-bold text-sm">Enter Your 25-Character Product Key</div>
            <div className="text-neutral-600">
              Type your product key below or click Auto-Fill to insert your museum volume license key.
            </div>
            <div className="flex items-center gap-1.5 py-2">
              {keyParts.map((part, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="font-bold">-</span>}
                  <input
                    type="text"
                    maxLength={5}
                    value={part}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase();
                      setKeyParts((prev) => prev.map((p, i) => (i === idx ? val : p)));
                    }}
                    className="w-16 px-1.5 py-1 text-center font-mono font-bold border border-neutral-400 bg-white uppercase select-text"
                  />
                </React.Fragment>
              ))}
            </div>
            <button
              type="button"
              data-testid="upgrade-autofill-key"
              onClick={autoFillKey}
              className="win-btn font-semibold"
            >
              Auto-Fill Genuine Product Key
            </button>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4 py-4">
            <div className="font-bold text-sm">Installing {targetCfg.label}...</div>
            <div className="text-neutral-700">
              Your computer will automatically restart into {targetCfg.label} when file copying completes.
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between font-mono text-[11px]">
                <span>Copying: C:\System32\{currentFile}</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-5 bg-neutral-200 border border-neutral-400 p-0.5">
                <div
                  data-testid="upgrade-progress-bar"
                  className="h-full bg-[#0054E3] transition-all duration-75"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Wizard Footer */}
      <div className="px-4 py-2.5 border-t border-black/20 flex items-center justify-end gap-2 shrink-0">
        {step > 1 && step < 4 && (
          <button
            type="button"
            onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
            className="win-btn min-w-[74px]"
          >
            &lt; Back
          </button>
        )}

        {step < 3 && (
          <button
            type="button"
            data-testid="upgrade-next-btn"
            disabled={step === 2 && !acceptedEula}
            onClick={() => setStep((s) => (s + 1) as 2 | 3)}
            className="win-btn min-w-[78px] font-bold"
          >
            Next &gt;
          </button>
        )}

        {step === 3 && (
          <button
            type="button"
            data-testid="upgrade-install-btn"
            disabled={!keyValid}
            onClick={() => setStep(4)}
            className="win-btn min-w-[92px] font-bold"
          >
            Install Now
          </button>
        )}

        {step < 4 && (
          <button
            type="button"
            onClick={() => forceClose(windowId)}
            className="win-btn min-w-[74px]"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
};
