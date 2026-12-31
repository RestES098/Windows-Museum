import React, { useEffect, useRef } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { BaselineIcon } from '../eras/baseline/icons';
import { MessageBoxOptions } from '../kernel/types';
import { useWindowManager } from '../kernel/windowManager';

interface AppWindowProps {
  windowId: string;
  props: Record<string, unknown>;
}

export const MessageBox: React.FC<AppWindowProps> = ({ windowId, props }) => {
  const resolveMessageBox = useWindowManager((s) => s.resolveMessageBox);
  const activeId = useWindowManager((s) => s.activeId);
  const opts = props as unknown as MessageBoxOptions;
  const buttons = opts.buttons && opts.buttons.length > 0 ? opts.buttons : ['OK'];
  const firstBtnRef = useRef<HTMLButtonElement>(null);
  const mountedAtRef = useRef(performance.now());
  const iconKind =
    opts.icon === 'error'
      ? 'msg-error'
      : opts.icon === 'warning'
        ? 'msg-warning'
        : opts.icon === 'question'
          ? 'msg-question'
          : 'msg-info';

  useEffect(() => {
    if (opts.icon === 'error') {
      soundEngine.playError();
    } else {
      soundEngine.playDing();
    }
  }, [opts.icon]);

  useEffect(() => {
    mountedAtRef.current = performance.now();
    const focusTimer = window.setTimeout(() => {
      firstBtnRef.current?.focus();
    }, 60);

    const onKeyDown = (e: KeyboardEvent) => {
      if (activeId !== windowId) return;
      if (performance.now() - mountedAtRef.current < 120) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        resolveMessageBox(windowId, buttons[0]);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        const cancelBtn =
          buttons.find((b) => b === 'Cancel' || b === 'No') ??
          buttons[buttons.length - 1];
        resolveMessageBox(windowId, cancelBtn);
      }
    };
    const keyTimer = window.setTimeout(() => {
      window.addEventListener('keydown', onKeyDown);
    }, 60);
    return () => {
      window.clearTimeout(focusTimer);
      window.clearTimeout(keyTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeId, windowId, buttons, resolveMessageBox]);

  return (
    <div className="flex flex-col justify-between h-full p-4 gap-3 text-xs">
      <div className="flex items-start gap-3">
        <BaselineIcon kind={iconKind} size={32} className="shrink-0" />
        <div className="whitespace-pre-wrap leading-relaxed select-text pt-0.5">
          {opts.message}
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        {buttons.map((btn, idx) => (
          <button
            key={btn}
            ref={idx === 0 ? firstBtnRef : undefined}
            type="button"
            onClick={(e) => {
              if (e.detail === 0 && performance.now() - mountedAtRef.current < 120) return;
              resolveMessageBox(windowId, btn);
            }}
            className="win-btn min-w-[72px] font-medium"
          >
            {btn}
          </button>
        ))}
      </div>
    </div>
  );
};
