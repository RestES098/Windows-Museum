import React from 'react';
import { MinesweeperApp } from '../games/MinesweeperApp';

interface AppWindowProps {
  windowId: string;
  props: Record<string, unknown>;
}

export const Minesweeper: React.FC<AppWindowProps> = () => {
  return <MinesweeperApp />;
};
