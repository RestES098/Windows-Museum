export type EraId = '1.0' | '3.1' | '95' | 'xp' | 'vista' | '7' | '8' | '10' | '11';

export const ERA_ORDER: EraId[] = ['1.0', '3.1', '95', 'xp', 'vista', '7', '8', '10', '11'];

export type VFSNodeKind = 'folder' | 'file' | 'drive';
export type VFSFileType = 'text' | 'image' | 'exe' | 'system';

export interface VFSNode {
  id: string;
  name: string;
  kind: VFSNodeKind;
  fileType?: VFSFileType;
  parentId: string | null;
  content?: string;
  createdAt: number;
  modifiedAt: number;
  deletedFrom?: string;
  deletedAt?: number;
  systemFolder?: boolean;
  props?: Record<string, unknown>;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type SnapZone =
  | 'left'
  | 'right'
  | 'top'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';
export type SnapLayoutId = '50-50' | '66-33' | '3col' | '4quad';

export type AppId =
  | 'explorer'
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
  | 'controlpanel'
  | 'upgrade'
  | 'winver'
  | 'properties'
  | 'run'
  | 'msgbox'
  | 'filedialog'
  | 'yahoo'
  | 'defrag'
  | 'winamp'
  | 'cdburner';

export interface WindowState {
  id: string;
  appId: AppId;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minimized: boolean;
  maximized: boolean;
  z: number;
  snapped: SnapZone | 'slot' | null;
  restoreBounds: Rect | null;
  virtualDesktopId?: number;
  props: Record<string, unknown>;
}

export type IconSizeVariant = 'small' | 'medium' | 'large';
export type SortField = 'name' | 'size' | 'type' | 'modified';

export interface MessageBoxOptions {
  title: string;
  message: string;
  icon: 'error' | 'warning' | 'info' | 'question';
  buttons: string[];
}

export interface FileDialogOptions {
  mode: 'open' | 'save';
  title?: string;
  initialDirId?: string;
  defaultFileName?: string;
  filter?: 'all' | 'text' | 'image' | 'exe';
}

export interface FileDialogResult {
  action: 'confirm' | 'cancel';
  nodeId?: string;
  parentId?: string;
  fileName?: string;
}
