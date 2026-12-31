import React from 'react';

export type EraIconKind =
  | 'computer'
  | 'drive-c'
  | 'drive-d'
  | 'folder'
  | 'recycle-empty'
  | 'recycle-full'
  | 'documents'
  | 'pictures'
  | 'text'
  | 'exe'
  | 'system'
  | 'image'
  | 'notepad'
  | 'paint'
  | 'calculator'
  | 'terminal'
  | 'browser'
  | 'minesweeper'
  | 'mediaplayer'
  | 'regedit'
  | 'taskmgr'
  | 'settings'
  | 'upgrade'
  | 'winver'
  | 'properties'
  | 'run'
  | 'msgbox'
  | 'filedialog'
  | 'msg-error'
  | 'msg-warning'
  | 'msg-info'
  | 'msg-question'
  | 'yahoo'
  | 'defrag'
  | 'winamp'
  | 'cdburner'
  | 'archive';

export interface EraIconProps {
  kind: EraIconKind;
  size?: number;
  className?: string;
}

export type EraIconComponent = React.FC<EraIconProps>;
