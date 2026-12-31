import type React from 'react';
import type { UserProfileState } from '../data/eraAvatars';
import type { AppId } from '../kernel/types';
import type { ClassicSiteId } from './browserTypes';

export type ModernEraId = 'vista' | '7' | '8' | '10' | '11';

export type ModernSiteId =
  | 'youtube09'
  | 'facebook09'
  | 'wikipedia10'
  | 'twitter11'
  | 'instagram20'
  | 'github25'
  | 'aistudio26'
  | 'newtab'
  | 'dino'
  | 'offline'
  | 'classic_bridge';

export type NetworkProfile = 'fiber' | '4g' | '3g' | 'offline';

export interface ModernBrowserTab {
  id: string;
  title: string;
  url: string;
  siteId: ModernSiteId;
  classicSiteId?: ClassicSiteId;
  query?: string;
  history: string[];
  historyIndex: number;
  groupColor?: string;
  faviconKind: string;
  isPinned?: boolean;
}

export interface ModernBrowserExtensions {
  adBlock: boolean;
  blockedCount: number;
  darkReader: boolean;
}

export interface SslCertInfo {
  issuedTo: string;
  issuedBy: string;
  protocol: string;
  cipher: string;
  validPeriod: string;
  secure: boolean;
}

export interface ModernSiteMeta {
  id: ModernSiteId;
  url: string;
  title: string;
  titleFa: string;
  year: string;
  eraHint: ModernEraId;
  accentHex: string;
  keywords: string[];
  descriptionEn: string;
  descriptionFa: string;
  curatorNoteEn: string;
  curatorNoteFa: string;
  techStack: string;
  ssl: SslCertInfo;
}

export interface ModernSiteRenderProps {
  url: string;
  siteId: ModernSiteId;
  query?: string;
  era: ModernEraId;
  win8Edition: '8' | '8.1';
  darkMode: boolean;
  lang: 'fa' | 'en';
  isMuted: boolean;
  navigate: (targetUrl: string, openInNewTab?: boolean) => void;
  onLaunchApp?: (appId: AppId | 'floppy' | 'bios' | 'setup') => void;
  userProfile?: UserProfileState;
}

export type ModernSiteRenderer = React.ComponentType<ModernSiteRenderProps>;

export interface ModernBrowserShellProps {
  era: ModernEraId;
  win8Edition?: '8' | '8.1';
  darkMode?: boolean;
  lang: 'fa' | 'en';
  isMuted: boolean;
  initialUrl?: string;
  navNonce?: number;
  compactMobile?: boolean;
  userProfile?: UserProfileState;
  onLaunchApp?: (appId: AppId | 'floppy' | 'bios' | 'setup') => void;
  onTitleChange?: (pageTitle: string) => void;
  /** Plugin slot for Phases 4D-2 and 4D-3 full interactive modern sites */
  siteRenderers?: Partial<Record<ModernSiteId, ModernSiteRenderer>>;
}
