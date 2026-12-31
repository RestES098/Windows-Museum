import React from 'react';
import { useSystem } from '../kernel/system';
import { EraId } from '../kernel/types';
import { renderBespokeAppIcon } from './appIcons';
import { EraIconComponent, EraIconKind, EraIconProps } from './iconTypes';
import { VistaIcon } from './vista/icons';
import { Win1Icon } from './win1/icons';
import { Win10Icon } from './win10/icons';
import { Win11Icon } from './win11/icons';
import { Win31Icon } from './win31/icons';
import { Win7Icon } from './win7/icons';
import { Win8Icon } from './win8/icons';
import { Win95Icon } from './win95/icons';
import { WinXPIcon } from './winxp/icons';

export type { EraIconKind };

const ERA_ICON_PACKS: Record<EraId, EraIconComponent> = {
  '1.0': Win1Icon,
  '3.1': Win31Icon,
  '95': Win95Icon,
  xp: WinXPIcon,
  vista: VistaIcon,
  '7': Win7Icon,
  '8': Win8Icon,
  '10': Win10Icon,
  '11': Win11Icon,
};

export const EraIcon: React.FC<EraIconProps & { era?: EraId }> = ({
  kind,
  size = 32,
  className,
  era: explicitEra,
}) => {
  const currentEra = useSystem((s) => s.era);
  const targetEra = explicitEra ?? currentEra;
  const bespoke = renderBespokeAppIcon(targetEra, kind, size, className);
  if (bespoke) return bespoke;
  const Pack = ERA_ICON_PACKS[targetEra] ?? Win95Icon;
  return <Pack kind={kind} size={size} className={className} />;
};
