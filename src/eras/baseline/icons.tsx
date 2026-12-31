import React from 'react';
import { EraIcon, EraIconKind } from '../icons';

export type BaselineIconKind = EraIconKind;

interface BaselineIconProps {
  kind: BaselineIconKind;
  size?: number;
  className?: string;
}

export const BaselineIcon: React.FC<BaselineIconProps> = ({ kind, size = 32, className }) => {
  return <EraIcon kind={kind} size={size} className={className} />;
};
