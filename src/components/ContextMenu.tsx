import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Z_LAYERS } from '../kernel/zLayers';

export interface ContextMenuItem {
  label?: string;
  shortcut?: string;
  disabled?: boolean;
  checked?: boolean;
  separator?: boolean;
  submenu?: ContextMenuItem[];
  onSelect?: () => void;
}

interface ContextMenuProps {
  x: number;
  y: number;
  items: ContextMenuItem[];
  onClose: () => void;
}

const MenuList: React.FC<{
  items: ContextMenuItem[];
  x: number;
  y: number;
  onClose: () => void;
  depth?: number;
}> = ({ items, x, y, onClose, depth = 0 }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [flipSub, setFlipSub] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = x;
    let top = y;
    if (left + rect.width > vw - 4) {
      left = Math.max(4, vw - rect.width - 4);
    }
    if (top + rect.height > vh - 4) {
      top = Math.max(4, vh - rect.height - 4);
    }
    setPos({ left, top });
    setFlipSub(left + rect.width + 180 > vw);
  }, [x, y, items.length]);

  return (
    <div
      ref={ref}
      data-context-menu="true"
      className="win-menu fixed min-w-[180px] py-1 text-xs select-none"
      style={{
        left: pos.left,
        top: pos.top,
        zIndex: Z_LAYERS.contextMenu + depth,
        borderRadius: 'var(--radius)',
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      {items.map((item, idx) => {
        if (item.separator) {
          return (
            <div
              key={`sep-${idx}`}
              className="my-1 border-t border-black/20"
            />
          );
        }
        const hasSub = Boolean(item.submenu && item.submenu.length > 0);
        return (
          <div
            key={`${item.label}-${idx}`}
            data-disabled={item.disabled ? 'true' : 'false'}
            className="win-menu-item relative flex items-center justify-between gap-4 px-3 py-1 cursor-pointer"
            style={{
              opacity: item.disabled ? 0.45 : 1,
              cursor: item.disabled ? 'default' : 'pointer',
            }}
            onMouseEnter={() => setHoverIdx(idx)}
            onClick={() => {
              if (item.disabled || hasSub) return;
              item.onSelect?.();
              onClose();
            }}
          >
            <span className="flex items-center gap-2 truncate">
              <span className="w-3 inline-flex justify-center text-[10px]">
                {item.checked ? <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.1" className="inline-block" aria-hidden="true"><path d="M2 6.2L4.8 9 10 3" strokeLinecap="round" strokeLinejoin="round" /></svg> : ''}
              </span>
              <span>{item.label}</span>
            </span>
            <span className="flex items-center gap-1 opacity-75 text-[11px]">
              {item.shortcut && <span>{item.shortcut}</span>}
              {hasSub && <span>▸</span>}
            </span>

            {hasSub && hoverIdx === idx && !item.disabled && (
              <MenuList
                items={item.submenu!}
                x={flipSub ? pos.left - 180 : pos.left + (ref.current?.offsetWidth ?? 180) - 4}
                y={pos.top + idx * 24}
                onClose={onClose}
                depth={depth + 1}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

export const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, items, onClose }) => {
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest('[data-context-menu="true"]')) {
        return;
      }
      onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [onClose]);

  return <MenuList items={items} x={x} y={y} onClose={onClose} />;
};
