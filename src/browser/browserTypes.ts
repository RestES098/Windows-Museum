import type React from 'react';
import type { UserProfileState } from '../data/eraAvatars';
import type { AppId } from '../kernel/types';

export type ClassicEraId = '1.0' | '3.1' | '95' | 'xp';

export type ClassicSiteId =
  | 'bbs85'
  | 'cern93'
  | 'yahoo98'
  | 'geocities99'
  | 'google03'
  | 'hotmail02'
  | 'download04'
  | 'about_blank'
  | 'about_mozilla'
  | 'dns_error';

export type ConnectionSpeedMode = '56k' | 'broadband';

export type XpLunaPalette = 'Luna Blue' | 'Olive Green' | 'Silver';

export interface BrowserHistoryEntry {
  url: string;
  siteId: ClassicSiteId;
  query?: string;
}

export interface BrowserBookmark {
  id: string;
  title: string;
  url: string;
  eraHint: ClassicEraId | 'all';
}

export interface Ie6ToolbarFlags {
  yahoo: boolean;
  google: boolean;
  smiley: boolean;
}

export interface ClassicSiteMeta {
  id: ClassicSiteId;
  url: string;
  title: string;
  titleFa: string;
  year: string;
  eraHint: ClassicEraId;
  keywords: string[];
  descriptionEn: string;
  descriptionFa: string;
  approxBytesKB: number;
}

export interface ClassicSiteRenderProps {
  url: string;
  siteId: ClassicSiteId;
  query?: string;
  era: ClassicEraId;
  win9xEdition: '95' | '98';
  xpTheme: XpLunaPalette;
  lang: 'fa' | 'en';
  isMuted: boolean;
  navigate: (targetUrl: string, query?: string) => void;
  triggerPopupTest: (sourceLabel?: string) => void;
  onLaunchApp?: (appId: AppId | 'floppy' | 'bios' | 'setup') => void;
  userProfile?: UserProfileState;
}

export type ClassicSiteRenderer = React.ComponentType<ClassicSiteRenderProps>;

export interface RetroBrowserShellProps {
  era: ClassicEraId;
  win9xEdition?: '95' | '98';
  xpTheme?: XpLunaPalette | string;
  lang: 'fa' | 'en';
  isMuted: boolean;
  initialUrl?: string;
  compactMobile?: boolean;
  userProfile?: UserProfileState;
  onLaunchApp?: (appId: AppId | 'floppy' | 'bios' | 'setup') => void;
  onTitleChange?: (pageTitle: string) => void;
  /** Plugin registry override for Phases 4C-2 and 4C-3 full interactive sites */
  siteRenderers?: Partial<Record<ClassicSiteId, ClassicSiteRenderer>>;
}
