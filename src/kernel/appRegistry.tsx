import React from 'react';
import { Browser } from '../apps/browser/Browser';
import { Calculator } from '../apps/calculator/Calculator';
import { Explorer } from '../apps/explorer/Explorer';
import { MediaPlayer } from '../apps/mediaplayer/MediaPlayer';
import { Minesweeper } from '../apps/minesweeper/Minesweeper';
import { Notepad } from '../apps/notepad/Notepad';
import { Paint } from '../apps/paint/Paint';
import { ControlPanelApp } from '../apps/ControlPanelApp';
import { RegEdit } from '../apps/regedit/RegEdit';
import { Settings } from '../apps/settings/Settings';
import { Properties } from '../apps/system/Properties';
import { Winver } from '../apps/system/Winver';
import { TaskManager } from '../apps/taskmgr/TaskManager';
import { Terminal } from '../apps/terminal/Terminal';
import { UpgradeWizard } from '../apps/upgrade/UpgradeWizard';
import { DiskDefragmenter } from '../apps/DiskDefragmenter';
import { RetroCdBurner } from '../apps/RetroCdBurner';
import { WinampApp } from '../apps/WinampApp';
import { YahooMessenger } from '../apps/YahooMessenger';
import { FileDialog } from '../components/FileDialog';
import { MessageBox } from '../components/MessageBox';
import { RunDialog } from '../components/RunDialog';
import { AppId } from './types';

export interface AppComponentProps {
  windowId: string;
  props: Record<string, unknown>;
}

export const APP_COMPONENTS: Record<AppId, React.FC<AppComponentProps>> = {
  explorer: Explorer,
  notepad: Notepad,
  paint: Paint,
  calculator: Calculator,
  terminal: Terminal,
  browser: Browser,
  minesweeper: Minesweeper,
  mediaplayer: MediaPlayer,
  regedit: RegEdit,
  taskmgr: TaskManager,
  settings: Settings,
  controlpanel: ControlPanelApp,
  upgrade: UpgradeWizard,
  winver: Winver,
  properties: Properties,
  run: RunDialog,
  msgbox: MessageBox,
  filedialog: FileDialog,
  yahoo: YahooMessenger,
  defrag: DiskDefragmenter,
  winamp: WinampApp,
  cdburner: RetroCdBurner,
};
