import React, { useEffect, useRef, useState } from 'react';
import { BaselineIcon } from '../eras/baseline/icons';
import { runCommand } from '../kernel/commands';
import { useRegistry } from '../kernel/registry';
import { useVFS } from '../kernel/vfs';
import { getPath } from '../kernel/vfs';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';

interface AppWindowProps {
  windowId: string;
  props: Record<string, unknown>;
}

export const RunDialog: React.FC<AppWindowProps> = ({ windowId }) => {
  const getRunMRU = useRegistry((s) => s.getRunMRU);
  const mru = getRunMRU();
  const [value, setValue] = useState<string>(mru[0] ?? 'notepad');
  const inputRef = useRef<HTMLInputElement>(null);
  const enterDownRef = useRef(false);
  const close = useWindowManager((s) => s.close);
  const showFileDialog = useWindowManager((s) => s.showFileDialog);

  useEffect(() => {
    setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 0);
  }, []);

  const submit = () => {
    const cmd = value.trim();
    if (!cmd) return;
    void close(windowId);
    runCommand(cmd);
  };

  const browse = async () => {
    const res = await showFileDialog({
      mode: 'open',
      title: 'Browse',
      filter: 'all',
    });
    if (res.action === 'confirm' && res.nodeId) {
      const nodes = useVFS.getState().nodes;
      const era = useSystem.getState().era;
      setValue(getPath(nodes, res.nodeId, era));
    }
  };

  return (
    <div className="flex flex-col justify-between h-full p-3.5 gap-3 text-xs">
      <div className="flex items-start gap-3">
        <BaselineIcon kind="run" size={32} className="shrink-0" />
        <div className="leading-snug">
          Type the name of a program, folder, document, or Internet resource, and Windows will open it for you.
        </div>
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor="run-input" className="shrink-0">
          Open:
        </label>
        <input
          id="run-input"
          ref={inputRef}
          list="run-mru-list"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              e.stopPropagation();
              enterDownRef.current = true;
            }
            if (e.key === 'Escape') {
              e.preventDefault();
              e.stopPropagation();
              void close(windowId);
            }
          }}
          onKeyUp={(e) => {
            if (e.key === 'Enter' && enterDownRef.current) {
              e.preventDefault();
              e.stopPropagation();
              enterDownRef.current = false;
              submit();
            }
          }}
          className="flex-1 px-2 py-1 bg-white text-black border border-black/40 outline-none select-text"
        />
        <datalist id="run-mru-list">
          {mru.map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
      </div>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={submit} className="win-btn min-w-[70px] font-medium">
          OK
        </button>
        <button type="button" onClick={() => void close(windowId)} className="win-btn min-w-[70px]">
          Cancel
        </button>
        <button type="button" onClick={() => void browse()} className="win-btn min-w-[70px]">
          Browse...
        </button>
      </div>
    </div>
  );
};
