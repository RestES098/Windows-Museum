import React from 'react';
import { useSystem } from '../kernel/system';
import { VistaShell } from './vista/Shell';
import { Win1Shell } from './win1/Shell';
import { Win10Shell } from './win10/Shell';
import { Win11Shell } from './win11/Shell';
import { Win31Shell } from './win31/Shell';
import { Win7Shell } from './win7/Shell';
import { Win8Shell } from './win8/Shell';
import { Win95Shell } from './win95/Shell';
import { WinXPShell } from './winxp/Shell';

export const EraShell: React.FC = () => {
  const era = useSystem((s) => s.era);
  switch (era) {
    case '1.0':
      return <Win1Shell />;
    case '3.1':
      return <Win31Shell />;
    case '95':
      return <Win95Shell />;
    case 'xp':
      return <WinXPShell />;
    case 'vista':
      return <VistaShell />;
    case '7':
      return <Win7Shell />;
    case '8':
      return <Win8Shell />;
    case '10':
      return <Win10Shell />;
    case '11':
    default:
      return <Win11Shell />;
  }
};
