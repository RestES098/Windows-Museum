import React, { useEffect, useRef, useState } from 'react';
import { BaselineIcon, BaselineIconKind } from '../eras/baseline/icons';
import { useLongPress } from '../hooks/useLongPress';
import { EraId, IconSizeVariant, VFSNode } from '../kernel/types';
import { detectSpecialFolderKind, EraFileIcon, EraSpecialFolderIcon } from './EraFileIcons';
import { AppSpecificIcon, resolveDesktopAppIconId } from './AppSpecificIcons';

interface DesktopIconProps {
  id: string;
  label: string;
  iconKind: BaselineIconKind;
  era?: EraId;
  vfsNode?: VFSNode;
  populated?: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  sizeVariant: IconSizeVariant;
  selected: boolean;
  renaming: boolean;
  cutGhosted?: boolean;
  dropTargetActive?: boolean;
  singleClickOpen?: boolean;
  lightSurface?: boolean;
  dragOffset?: { dx: number; dy: number } | null;
  onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onSingleClick?: () => void;
  onDoubleClick: () => void;
  onContextMenu: (e: React.MouseEvent<HTMLDivElement>) => void;
  onCommitRename: (nextName: string) => void;
  onCancelRename: () => void;
}

function formatSmartIconLabel(label: string, isDos83: boolean): React.ReactNode {
  if (isDos83) return label;
  const parts = label.split(/([_\-.\s]+)/);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (/^[_\-.\s]+$/.test(part)) {
      return (
        <React.Fragment key={idx}>
          {part}
          <wbr />
        </React.Fragment>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const DesktopIcon: React.FC<DesktopIconProps> = ({
  id,
  label,
  iconKind,
  era = '11',
  vfsNode,
  populated = false,
  x,
  y,
  w,
  h,
  sizeVariant,
  selected,
  renaming,
  cutGhosted = false,
  dropTargetActive = false,
  singleClickOpen = false,
  lightSurface = false,
  dragOffset,
  onPointerDown,
  onSingleClick,
  onDoubleClick,
  onContextMenu,
  onCommitRename,
  onCancelRename,
}) => {
  const [draft, setDraft] = useState(label);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (renaming) {
      setDraft(label);
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 0);
    }
  }, [renaming, label]);

  const iconPx = sizeVariant === 'small' ? 24 : sizeVariant === 'large' ? 44 : 32;
  const lp = useLongPress(
    (lx, ly) => {
      const fakeEvent = {
        preventDefault: () => {},
        stopPropagation: () => {},
        clientX: lx,
        clientY: ly,
        type: 'contextmenu',
      } as unknown as React.MouseEvent<HTMLDivElement>;
      onContextMenu(fakeEvent);
    },
    { delayMs: 480, moveThresholdPx: 10 },
  );

  return (
    <div
      data-desktop-icon={label}
      onPointerDown={onPointerDown}
      onTouchStart={lp.onTouchStart}
      onTouchMove={lp.onTouchMove}
      onTouchEnd={lp.onTouchEnd}
      onTouchCancel={lp.onTouchCancel}
      onClick={(e) => {
        if (lp.consumeLongPressClick()) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        if (singleClickOpen && onSingleClick) {
          e.stopPropagation();
          onSingleClick();
        }
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (!singleClickOpen) onDoubleClick();
      }}
      onContextMenu={onContextMenu}
      className="absolute flex flex-col items-center justify-start p-1 cursor-pointer select-none group"
      style={{
        left: x,
        top: y,
        width: w,
        height: h,
        transform: dragOffset ? `translate3d(${dragOffset.dx}px, ${dragOffset.dy}px, 0)` : undefined,
        zIndex: dragOffset ? 50 : selected ? 5 : 1,
        opacity: dragOffset ? 0.8 : cutGhosted ? 0.5 : 1,
      }}
    >
      <div
        className={`flex items-center justify-center rounded-sm p-0.5 ${dropTargetActive ? 'ring-2 ring-sky-400 bg-sky-500/35' : ''}`}
        style={{
          background: dropTargetActive ? 'rgba(14, 165, 233, 0.35)' : selected ? 'rgba(37, 99, 235, 0.35)' : 'transparent',
          outline: selected ? '1px dotted rgba(255,255,255,0.85)' : 'none',
        }}
      >
        {vfsNode && vfsNode.kind === 'folder' ? (
          <EraSpecialFolderIcon
            era={era}
            folderKind={detectSpecialFolderKind(vfsNode)}
            populated={populated}
            size={iconPx}
          />
        ) : vfsNode && vfsNode.kind === 'file' ? (
          <EraFileIcon era={era} node={vfsNode} size={iconPx} />
        ) : id === 'sys:documents' ? (
          <EraSpecialFolderIcon era={era} folderKind="documents" populated size={iconPx} />
        ) : resolveDesktopAppIconId(id) ? (
          <AppSpecificIcon id={resolveDesktopAppIconId(id)!} era={era} size={iconPx} />
        ) : (
          <BaselineIcon kind={iconKind} size={iconPx} />
        )}
      </div>

      {renaming ? (
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') {
              onCommitRename(draft);
            } else if (e.key === 'Escape') {
              onCancelRename();
            }
          }}
          onBlur={() => onCommitRename(draft)}
          className="mt-1 w-full px-1 py-0 text-center text-[11px] bg-white text-black border border-blue-600 outline-none"
        />
      ) : (
        (() => {
          const isDos83 = era === '1.0' || era === '3.1';
          const fg = selected
            ? '#FFFFFF'
            : lightSurface
              ? '#0F172A'
              : 'var(--desktop-fg)';
          const shadow = selected
            ? 'none'
            : lightSurface
              ? '0 1px 3px rgba(255,255,255,0.95), 0 0 8px rgba(255,255,255,0.85)'
              : '0 1px 3px rgba(0,0,0,0.92), 0 0 6px rgba(0,0,0,0.65)';
          return (
            <div
              className={`mt-1 px-1 text-center leading-tight max-w-full rounded-sm font-medium ${
                isDos83
                  ? 'text-[10px] tracking-tight whitespace-nowrap'
                  : 'text-[10.5px] break-words line-clamp-2'
              } ${singleClickOpen ? 'group-hover:underline' : ''}`}
              style={{
                color: fg,
                background: selected ? 'var(--accent)' : 'transparent',
                textShadow: shadow,
              }}
            >
              {formatSmartIconLabel(label, isDos83)}
            </div>
          );
        })()
      )}
    </div>
  );
};
