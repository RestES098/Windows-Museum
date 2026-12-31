/**
 * Phase 5G-2A: Persistent IndexedDB Real-PC `Local Media Library`
 * - Shared client-side audio/video catalog for Winamp (5G-2A) & Windows Media Player (5G-2B)
 * - Persistent IndexedDB blob store (`windows_museum_media_v1` / `media_blobs`) with
 *   safe try/catch + automatic in-memory Map fallback (never dumps binary blobs into localStorage!)
 * - Pure-TypeScript ID3v1 & ID3v2.3/2.4 text-frame parser (TIT2, TPE1, TALB, TYER/TDRC)
 * - Unified catalog merging: 4 Built-in Synth Tracks + IndexedDB User PC Uploads +
 *   Shared VFS (C:\Music, C:\Videos, audio/video nodes) + Mounted Burned Drive D: Audio CD
 * - Real .M3U & .PLS parser/exporter (download + save to Shared VFS) & custom playlist CRUD
 * - Strictly cached immutable snapshot for `useSyncExternalStore` (zero infinite render loops!)
 * - Zero Unicode emojis.
 */
import { useSyncExternalStore } from 'react';
import { useVFS } from '../kernel/vfs';
import {
  MUSEUM_SYNTH_TRACKS,
  getMuseumTrackUrl,
  resolveVfsMediaSource,
} from './mediaDspEngine';
import {
  VFS_CHANGE_EVENT,
  VFS_MUSIC_ID,
  VFS_PARTITION_E_ID,
  VFS_VIDEOS_ID,
  createFile as vfsCreateFile,
  getBurnedCd,
} from './vfsStore';

export type MediaTrackSource = 'builtin' | 'local' | 'vfs' | 'cd';
export type MediaTrackKind = 'audio' | 'video';

export interface UnifiedMediaTrack {
  id: string;
  source: MediaTrackSource;
  kind: MediaTrackKind;
  title: string;
  artist: string;
  album: string;
  year: string;
  durationSec: number;
  bitrateKbps?: number;
  sampleRateHz?: number;
  fileSizeBytes?: number;
  fileName?: string;
  mimeType?: string;
  url: string;
  vfsId?: string;
  addedAt: number;
  playCount: number;
  rating: number;
}

export interface LocalMediaPlaylist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface ParsedId3Tags {
  title?: string;
  artist?: string;
  album?: string;
  year?: string;
}

export interface ParsedPlaylistEntry {
  title: string;
  pathOrUrl: string;
  durationSec?: number;
  matchedTrackId?: string;
}

export interface LocalMediaLibrarySnapshot {
  hydrated: boolean;
  storageMode: 'indexeddb' | 'memory';
  tracks: UnifiedMediaTrack[];
  playlists: LocalMediaPlaylist[];
  localCount: number;
  vfsCount: number;
  cdCount: number;
  builtinCount: number;
  version: number;
}

interface LocalMediaRecord {
  id: string;
  name: string;
  mimeType: string;
  kind: MediaTrackKind;
  title: string;
  artist: string;
  album: string;
  year: string;
  durationSec: number;
  fileSizeBytes: number;
  addedAt: number;
  blob: Blob;
}

interface TrackTagOverride {
  title?: string;
  artist?: string;
  album?: string;
  year?: string;
}

interface MediaMetaStore {
  playlists: LocalMediaPlaylist[];
  playCounts: Record<string, number>;
  ratings: Record<string, number>;
  tagOverrides: Record<string, TrackTagOverride>;
}

const DB_NAME = 'windows_museum_media_v1';
const DB_VERSION = 1;
const STORE_NAME = 'media_blobs';
const META_STORAGE_KEY = 'win_sim_media_meta_v1';

const AUDIO_EXT_RE = /\.(mp3|wav|ogg|flac|m4a|aac|mid|midi|wma)$/i;
const VIDEO_EXT_RE = /\.(mp4|webm|ogv|mov|mkv)$/i;

const listeners = new Set<() => void>();
const memoryBlobStore = new Map<string, LocalMediaRecord>();
const objectUrlCache = new Map<string, string>();

let dbPromise: Promise<IDBDatabase | null> | null = null;
let storageMode: 'indexeddb' | 'memory' = 'indexeddb';
let hydrated = false;
let hydrationStarted = false;
let localRecords: LocalMediaRecord[] = [];
let version = 1;
let vfsListenerAttached = false;
let cachedSnapshot: LocalMediaLibrarySnapshot | null = null;

function loadMeta(): MediaMetaStore {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MediaMetaStore>;
      return {
        playlists: Array.isArray(parsed.playlists) ? parsed.playlists : [],
        playCounts: parsed.playCounts && typeof parsed.playCounts === 'object' ? parsed.playCounts : {},
        ratings: parsed.ratings && typeof parsed.ratings === 'object' ? parsed.ratings : {},
        tagOverrides: parsed.tagOverrides && typeof parsed.tagOverrides === 'object' ? parsed.tagOverrides : {},
      };
    }
  } catch {
    /* ignore */
  }
  return { playlists: [], playCounts: {}, ratings: {}, tagOverrides: {} };
}

let metaState: MediaMetaStore = loadMeta();

function saveMeta(): void {
  try {
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(metaState));
  } catch {
    /* ignore */
  }
}

function getOrCreateObjectUrl(id: string, blob: Blob): string {
  const existing = objectUrlCache.get(id);
  if (existing) return existing;
  try {
    const url = URL.createObjectURL(blob);
    objectUrlCache.set(id, url);
    return url;
  } catch {
    return '';
  }
}

function openMediaDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    storageMode = 'memory';
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          }
        } catch {
          /* ignore */
        }
      };
      req.onsuccess = () => {
        storageMode = 'indexeddb';
        resolve(req.result);
      };
      req.onerror = () => {
        storageMode = 'memory';
        resolve(null);
      };
      req.onblocked = () => {
        storageMode = 'memory';
        resolve(null);
      };
    } catch {
      storageMode = 'memory';
      resolve(null);
    }
  });
  return dbPromise;
}

async function idbGetAllRecords(): Promise<LocalMediaRecord[]> {
  const db = await openMediaDb();
  if (!db) {
    return Array.from(memoryBlobStore.values());
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const res = Array.isArray(req.result) ? (req.result as LocalMediaRecord[]) : [];
        resolve(res);
      };
      req.onerror = () => {
        storageMode = 'memory';
        resolve(Array.from(memoryBlobStore.values()));
      };
    } catch {
      storageMode = 'memory';
      resolve(Array.from(memoryBlobStore.values()));
    }
  });
}

async function idbPutRecord(record: LocalMediaRecord): Promise<void> {
  memoryBlobStore.set(record.id, record);
  const db = await openMediaDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => {
        storageMode = 'memory';
        resolve();
      };
    } catch {
      storageMode = 'memory';
      resolve();
    }
  });
}

async function idbDeleteRecord(id: string): Promise<void> {
  memoryBlobStore.delete(id);
  const db = await openMediaDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/* ============================================================================
 * PURE-TYPESCRIPT ID3v1 & ID3v2.3 / ID3v2.4 PARSER
 * ========================================================================== */

function cleanTagString(input: string): string {
  return input.replace(/\0+/g, '').trim();
}

function decodeLatin1(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === 0) break;
    out += String.fromCharCode(b);
  }
  return cleanTagString(out);
}

function decodeId3Text(payload: Uint8Array): string {
  if (payload.length < 2) return '';
  const encoding = payload[0];
  const body = payload.subarray(1);
  try {
    if (encoding === 0x03) {
      return cleanTagString(new TextDecoder('utf-8', { fatal: false }).decode(body));
    }
    if (encoding === 0x01) {
      if (body.length >= 2 && body[0] === 0xff && body[1] === 0xfe) {
        return cleanTagString(new TextDecoder('utf-16le', { fatal: false }).decode(body.subarray(2)));
      }
      if (body.length >= 2 && body[0] === 0xfe && body[1] === 0xff) {
        return cleanTagString(new TextDecoder('utf-16be', { fatal: false }).decode(body.subarray(2)));
      }
      return cleanTagString(new TextDecoder('utf-16le', { fatal: false }).decode(body));
    }
    if (encoding === 0x02) {
      return cleanTagString(new TextDecoder('utf-16be', { fatal: false }).decode(body));
    }
  } catch {
    /* fallback below */
  }
  return decodeLatin1(body);
}

function readSyncSafe32(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] & 0x7f) << 21) |
    ((bytes[offset + 1] & 0x7f) << 14) |
    ((bytes[offset + 2] & 0x7f) << 7) |
    (bytes[offset + 3] & 0x7f)
  );
}

function readBigEndian32(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] & 0xff) * 0x1000000) +
    ((bytes[offset + 1] & 0xff) << 16) +
    ((bytes[offset + 2] & 0xff) << 8) +
    (bytes[offset + 3] & 0xff)
  );
}

export function parseMp3Id3Tags(buffer: ArrayBuffer): ParsedId3Tags {
  const tags: ParsedId3Tags = {};
  if (!buffer || buffer.byteLength < 10) return tags;

  try {
    const bytes = new Uint8Array(buffer);

    // 1. ID3v2.3 / ID3v2.4 header check
    if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33 && bytes.length >= 10) {
      const majorVer = bytes[3];
      const tagSize = readSyncSafe32(bytes, 6);
      const limit = Math.min(bytes.length, 10 + Math.max(0, tagSize));
      const flags = bytes[5];
      let offset = 10;

      // Skip extended header if present
      if ((flags & 0x40) !== 0 && offset + 4 <= limit) {
        const extSize = majorVer === 4 ? readSyncSafe32(bytes, offset) : readBigEndian32(bytes, offset);
        offset += extSize + (majorVer === 4 ? 0 : 4);
      }

      while (offset + 10 <= limit) {
        if (bytes[offset] === 0) break;
        const frameId = String.fromCharCode(
          bytes[offset],
          bytes[offset + 1],
          bytes[offset + 2],
          bytes[offset + 3],
        );
        if (!/^[A-Z0-9]{4}$/.test(frameId)) break;
        const frameSize =
          majorVer === 4
            ? readSyncSafe32(bytes, offset + 4)
            : readBigEndian32(bytes, offset + 4);
        offset += 10;
        if (frameSize <= 0 || offset + frameSize > limit) break;

        if (frameId === 'TIT2' || frameId === 'TPE1' || frameId === 'TALB' || frameId === 'TYER' || frameId === 'TDRC') {
          const val = decodeId3Text(bytes.subarray(offset, offset + frameSize));
          if (val) {
            if (frameId === 'TIT2' && !tags.title) tags.title = val;
            else if (frameId === 'TPE1' && !tags.artist) tags.artist = val;
            else if (frameId === 'TALB' && !tags.album) tags.album = val;
            else if ((frameId === 'TYER' || frameId === 'TDRC') && !tags.year) tags.year = val.slice(0, 4);
          }
        }
        offset += frameSize;
      }
    }

    // 2. ID3v1 fallback (last 128 bytes starting with "TAG")
    if (bytes.length >= 128 && (!tags.title || !tags.artist || !tags.album || !tags.year)) {
      const start = bytes.length - 128;
      if (bytes[start] === 0x54 && bytes[start + 1] === 0x41 && bytes[start + 2] === 0x47) {
        if (!tags.title) tags.title = decodeLatin1(bytes.subarray(start + 3, start + 33)) || undefined;
        if (!tags.artist) tags.artist = decodeLatin1(bytes.subarray(start + 33, start + 63)) || undefined;
        if (!tags.album) tags.album = decodeLatin1(bytes.subarray(start + 63, start + 93)) || undefined;
        if (!tags.year) tags.year = decodeLatin1(bytes.subarray(start + 93, start + 97)) || undefined;
      }
    }
  } catch {
    /* ignore malformed MP3 tags */
  }
  return tags;
}

/* ============================================================================
 * CATALOG BUILD & CACHED SNAPSHOT
 * ========================================================================== */

function stripExt(name: string): string {
  return name.replace(/\.[^.]+$/, '');
}

function classifyKind(fileName: string, mimeType = ''): MediaTrackKind | null {
  if (mimeType.startsWith('video/') || VIDEO_EXT_RE.test(fileName)) return 'video';
  if (mimeType.startsWith('audio/') || AUDIO_EXT_RE.test(fileName)) return 'audio';
  return null;
}

function buildCatalog(): LocalMediaLibrarySnapshot {
  const tracks: UnifiedMediaTrack[] = [];
  const seenIds = new Set<string>();

  // 1. Built-in Museum Synth Tracks
  let builtinCount = 0;
  for (const t of MUSEUM_SYNTH_TRACKS) {
    const id = `m-${t.id}`;
    seenIds.add(id);
    builtinCount += 1;
    tracks.push({
      id,
      source: 'builtin',
      kind: 'audio',
      title: t.title,
      artist: t.artist,
      album: 'Windows Museum · Collector\'s Edition',
      year: '1998',
      durationSec: t.durationSec,
      bitrateKbps: 128,
      sampleRateHz: 44100,
      fileName: t.fileName,
      mimeType: 'audio/wav',
      url: getMuseumTrackUrl(t.id),
      addedAt: 0,
      playCount: metaState.playCounts[id] ?? 0,
      rating: metaState.ratings[id] ?? 0,
    });
  }

  // 2. Real User PC Uploads (IndexedDB / Memory fallback)
  let localCount = 0;
  for (const rec of localRecords) {
    const id = rec.id;
    if (seenIds.has(id)) continue;
    seenIds.add(id);
    const url = getOrCreateObjectUrl(id, rec.blob);
    if (!url) continue;
    localCount += 1;
    tracks.push({
      id,
      source: 'local',
      kind: rec.kind,
      title: rec.title || stripExt(rec.name),
      artist: rec.artist || 'Local PC Upload',
      album: rec.album || 'My Local Library',
      year: rec.year || '',
      durationSec: rec.durationSec || 0,
      bitrateKbps: rec.fileSizeBytes && rec.durationSec > 0
        ? Math.max(64, Math.min(1411, Math.round((rec.fileSizeBytes * 8) / (rec.durationSec * 1000))))
        : 192,
      sampleRateHz: 44100,
      fileSizeBytes: rec.fileSizeBytes,
      fileName: rec.name,
      mimeType: rec.mimeType,
      url,
      addedAt: rec.addedAt,
      playCount: metaState.playCounts[id] ?? 0,
      rating: metaState.ratings[id] ?? 0,
    });
  }

  // 3. Shared VFS Media Nodes (C:\Music, C:\Videos, Sound Recorder .wav, Movie Maker .webm)
  let vfsCount = 0;
  try {
    const nodes = useVFS.getState().nodes ?? {};
    for (const node of Object.values(nodes)) {
      if (!node || node.kind !== 'file') continue;
      const inMediaFolder =
        node.parentId === VFS_MUSIC_ID ||
        node.parentId === VFS_VIDEOS_ID ||
        node.parentId === VFS_PARTITION_E_ID;
      const hasMediaExt = AUDIO_EXT_RE.test(node.name) || VIDEO_EXT_RE.test(node.name);
      if (!inMediaFolder && !hasMediaExt) continue;
      if (node.content?.startsWith('__MUSEUM_TRACK__:')) {
        const trackKey = node.content.slice('__MUSEUM_TRACK__:'.length).trim();
        if (seenIds.has(`m-${trackKey}`)) continue;
      }
      const resolved = resolveVfsMediaSource(node.content);
      if (!resolved.url) continue;
      const id = `vfs-${node.id}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);
      vfsCount += 1;
      tracks.push({
        id,
        source: 'vfs',
        kind: resolved.kind === 'video' || VIDEO_EXT_RE.test(node.name) ? 'video' : 'audio',
        title: resolved.title ?? stripExt(node.name),
        artist:
          node.parentId === VFS_VIDEOS_ID
            ? 'Shared VFS (C:\\Videos)'
            : node.parentId === VFS_PARTITION_E_ID
              ? 'Media Vault (E:\\)'
              : 'Shared VFS (C:\\Music)',
        album: 'Shared VFS',
        year: new Date(node.modifiedAt || Date.now()).getFullYear().toString(),
        durationSec: 0,
        bitrateKbps: 128,
        sampleRateHz: 44100,
        fileName: node.name,
        url: resolved.url,
        vfsId: node.id,
        addedAt: node.createdAt || 0,
        playCount: metaState.playCounts[id] ?? 0,
        rating: metaState.ratings[id] ?? 0,
      });
    }
  } catch {
    /* ignore */
  }

  // 4. Mounted Burned Drive D: Audio CD Tracks
  let cdCount = 0;
  try {
    const cd = getBurnedCd();
    if (cd && Array.isArray(cd.files)) {
      for (const f of cd.files) {
        if (!f || f.kind !== 'file') continue;
        if (cd.mode !== 'audio' && !AUDIO_EXT_RE.test(f.name) && !VIDEO_EXT_RE.test(f.name)) continue;
        const resolved = resolveVfsMediaSource(f.content);
        if (!resolved.url) continue;
        const id = `cd-${f.id}`;
        if (seenIds.has(id)) continue;
        seenIds.add(id);
        cdCount += 1;
        tracks.push({
          id,
          source: 'cd',
          kind: resolved.kind === 'video' ? 'video' : 'audio',
          title: resolved.title ?? stripExt(f.name),
          artist: `Optical F: ${cd.label}`,
          album: cd.label,
          year: new Date(cd.burnedAt).getFullYear().toString(),
          durationSec: 0,
          bitrateKbps: 1411,
          sampleRateHz: 44100,
          fileName: f.name,
          url: resolved.url,
          vfsId: f.id,
          addedAt: cd.burnedAt,
          playCount: metaState.playCounts[id] ?? 0,
          rating: metaState.ratings[id] ?? 0,
        });
      }
    }
  } catch {
    /* ignore */
  }

  const finalTracks = tracks.map((t) => {
    const ov = metaState.tagOverrides[t.id];
    if (!ov) return t;
    return {
      ...t,
      title: ov.title?.trim() || t.title,
      artist: ov.artist?.trim() || t.artist,
      album: ov.album?.trim() || t.album,
      year: ov.year?.trim() || t.year,
    };
  });

  return {
    hydrated,
    storageMode,
    tracks: finalTracks,
    playlists: metaState.playlists.map((p) => ({ ...p, trackIds: [...p.trackIds] })),
    localCount,
    vfsCount,
    cdCount,
    builtinCount,
    version,
  };
}

function rebuildAndNotify(): void {
  version += 1;
  cachedSnapshot = buildCatalog();
  listeners.forEach((cb) => cb());
}

function ensureAttachedAndHydrated(): void {
  if (typeof window !== 'undefined' && !vfsListenerAttached) {
    vfsListenerAttached = true;
    window.addEventListener(VFS_CHANGE_EVENT, () => {
      rebuildAndNotify();
    });
  }
  if (!hydrationStarted && typeof window !== 'undefined') {
    hydrationStarted = true;
    void idbGetAllRecords().then((records) => {
      localRecords = records.sort((a, b) => b.addedAt - a.addedAt);
      for (const r of localRecords) {
        getOrCreateObjectUrl(r.id, r.blob);
      }
      hydrated = true;
      rebuildAndNotify();
    });
  }
}

export function getLocalMediaLibrarySnapshot(): LocalMediaLibrarySnapshot {
  ensureAttachedAndHydrated();
  if (!cachedSnapshot) {
    cachedSnapshot = buildCatalog();
  }
  return cachedSnapshot;
}

export function subscribeLocalMediaLibrary(cb: () => void): () => void {
  ensureAttachedAndHydrated();
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useLocalMediaLibrary(): LocalMediaLibrarySnapshot {
  return useSyncExternalStore(
    subscribeLocalMediaLibrary,
    getLocalMediaLibrarySnapshot,
    getLocalMediaLibrarySnapshot,
  );
}

/* ============================================================================
 * INGESTION, DURATION PROBING & DELETE
 * ========================================================================== */

function probeDuration(url: string, kind: MediaTrackKind): Promise<number> {
  if (typeof document === 'undefined' || !url) return Promise.resolve(0);
  return new Promise((resolve) => {
    const el = document.createElement(kind === 'video' ? 'video' : 'audio');
    el.preload = 'metadata';
    let settled = false;
    const done = (val: number) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      el.removeAttribute('src');
      try {
        el.load();
      } catch {
        /* ignore */
      }
      resolve(Number.isFinite(val) && val > 0 ? val : 0);
    };
    const timeout = window.setTimeout(() => done(0), 3500);
    el.onloadedmetadata = () => done(el.duration || 0);
    el.onerror = () => done(0);
    el.src = url;
  });
}

export async function ingestLocalMediaFiles(files: FileList | File[]): Promise<UnifiedMediaTrack[]> {
  ensureAttachedAndHydrated();
  const list = Array.from(files ?? []);
  const imported: UnifiedMediaTrack[] = [];

  for (const file of list) {
    const kind = classifyKind(file.name, file.type);
    if (!kind) continue;

    let tags: ParsedId3Tags = {};
    if (/\.mp3$/i.test(file.name) || file.type === 'audio/mpeg') {
      try {
        const buf = await file.arrayBuffer();
        tags = parseMp3Id3Tags(buf);
      } catch {
        /* ignore */
      }
    }

    const id = `loc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const blob = file.slice(0, file.size, file.type || (kind === 'video' ? 'video/mp4' : 'audio/mpeg'));
    const tempUrl = getOrCreateObjectUrl(id, blob);
    const durationSec = await probeDuration(tempUrl, kind);

    const record: LocalMediaRecord = {
      id,
      name: file.name,
      mimeType: blob.type,
      kind,
      title: tags.title || stripExt(file.name),
      artist: tags.artist || 'Local PC Upload',
      album: tags.album || 'My Local Library',
      year: tags.year || new Date().getFullYear().toString(),
      durationSec,
      fileSizeBytes: file.size,
      addedAt: Date.now(),
      blob,
    };

    localRecords = [record, ...localRecords];
    await idbPutRecord(record);
    imported.push({
      id,
      source: 'local',
      kind,
      title: record.title,
      artist: record.artist,
      album: record.album,
      year: record.year,
      durationSec: record.durationSec,
      bitrateKbps: record.durationSec > 0
        ? Math.max(64, Math.min(1411, Math.round((record.fileSizeBytes * 8) / (record.durationSec * 1000))))
        : 192,
      sampleRateHz: 44100,
      fileSizeBytes: record.fileSizeBytes,
      fileName: record.name,
      mimeType: record.mimeType,
      url: tempUrl,
      addedAt: record.addedAt,
      playCount: 0,
      rating: 0,
    });
  }

  if (imported.length > 0) {
    rebuildAndNotify();
  }
  return imported;
}

export async function deleteLocalMediaTrack(id: string): Promise<boolean> {
  if (!id.startsWith('loc-')) return false;
  localRecords = localRecords.filter((r) => r.id !== id);
  const url = objectUrlCache.get(id);
  if (url) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      /* ignore */
    }
    objectUrlCache.delete(id);
  }
  metaState.playlists = metaState.playlists.map((p) => ({
    ...p,
    trackIds: p.trackIds.filter((tid) => tid !== id),
  }));
  delete metaState.playCounts[id];
  delete metaState.ratings[id];
  saveMeta();
  await idbDeleteRecord(id);
  rebuildAndNotify();
  return true;
}

/* ============================================================================
 * METADATA & CUSTOM PLAYLIST CRUD
 * ========================================================================== */

export function recordTrackPlay(id: string): void {
  metaState.playCounts[id] = (metaState.playCounts[id] ?? 0) + 1;
  saveMeta();
  rebuildAndNotify();
}

export function setTrackRating(id: string, rating: number): void {
  metaState.ratings[id] = Math.max(0, Math.min(5, Math.round(rating)));
  saveMeta();
  rebuildAndNotify();
}

export async function updateTrackMetadata(
  id: string,
  patch: { title?: string; artist?: string; album?: string; year?: string; rating?: number },
): Promise<void> {
  const prev = metaState.tagOverrides[id] ?? {};
  metaState.tagOverrides[id] = {
    title: patch.title !== undefined ? patch.title.trim() : prev.title,
    artist: patch.artist !== undefined ? patch.artist.trim() : prev.artist,
    album: patch.album !== undefined ? patch.album.trim() : prev.album,
    year: patch.year !== undefined ? patch.year.trim() : prev.year,
  };
  if (patch.rating !== undefined) {
    metaState.ratings[id] = Math.max(0, Math.min(5, Math.round(patch.rating)));
  }
  saveMeta();
  if (id.startsWith('loc-')) {
    const idx = localRecords.findIndex((r) => r.id === id);
    if (idx >= 0) {
      const updated: LocalMediaRecord = {
        ...localRecords[idx],
        title: patch.title !== undefined ? patch.title.trim() || localRecords[idx].title : localRecords[idx].title,
        artist: patch.artist !== undefined ? patch.artist.trim() || localRecords[idx].artist : localRecords[idx].artist,
        album: patch.album !== undefined ? patch.album.trim() || localRecords[idx].album : localRecords[idx].album,
        year: patch.year !== undefined ? patch.year.trim() || localRecords[idx].year : localRecords[idx].year,
      };
      localRecords = localRecords.map((r, i) => (i === idx ? updated : r));
      await idbPutRecord(updated);
    }
  }
  rebuildAndNotify();
}

export function createPlaylist(name: string, initialTrackIds: string[] = []): LocalMediaPlaylist {
  const now = Date.now();
  const pl: LocalMediaPlaylist = {
    id: `pl-${now}-${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || 'Untitled Playlist',
    trackIds: [...initialTrackIds],
    createdAt: now,
    updatedAt: now,
  };
  metaState.playlists = [...metaState.playlists, pl];
  saveMeta();
  rebuildAndNotify();
  return pl;
}

export function renamePlaylist(id: string, name: string): void {
  metaState.playlists = metaState.playlists.map((p) =>
    p.id === id ? { ...p, name: name.trim() || p.name, updatedAt: Date.now() } : p,
  );
  saveMeta();
  rebuildAndNotify();
}

export function deletePlaylist(id: string): void {
  metaState.playlists = metaState.playlists.filter((p) => p.id !== id);
  saveMeta();
  rebuildAndNotify();
}

export function setPlaylistTrackIds(id: string, trackIds: string[]): void {
  metaState.playlists = metaState.playlists.map((p) =>
    p.id === id ? { ...p, trackIds: [...trackIds], updatedAt: Date.now() } : p,
  );
  saveMeta();
  rebuildAndNotify();
}

/* ============================================================================
 * .M3U & .PLS PARSER & EXPORTER
 * ========================================================================== */

export function parsePlaylistFile(
  text: string,
  fileName: string,
  catalog: UnifiedMediaTrack[] = getLocalMediaLibrarySnapshot().tracks,
): ParsedPlaylistEntry[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const entries: ParsedPlaylistEntry[] = [];
  const lowerName = fileName.toLowerCase();

  const matchTrack = (title: string, pathOrUrl: string): string | undefined => {
    const tLow = title.toLowerCase();
    const baseName = pathOrUrl.split(/[\\/]/).pop()?.toLowerCase() ?? '';
    const baseNoExt = stripExt(baseName);
    const found = catalog.find(
      (tr) =>
        tr.title.toLowerCase() === tLow ||
        (tr.fileName && tr.fileName.toLowerCase() === baseName) ||
        (baseNoExt && tr.title.toLowerCase().includes(baseNoExt)),
    );
    return found?.id;
  };

  if (lowerName.endsWith('.pls') || lines[0]?.toLowerCase() === '[playlist]') {
    const files: Record<number, string> = {};
    const titles: Record<number, string> = {};
    const lengths: Record<number, number> = {};
    for (const line of lines) {
      const m = /^(file|title|length)(\d+)\s*=\s*(.+)$/i.exec(line);
      if (!m) continue;
      const key = m[1].toLowerCase();
      const idx = Number(m[2]);
      if (key === 'file') files[idx] = m[3].trim();
      else if (key === 'title') titles[idx] = m[3].trim();
      else if (key === 'length') lengths[idx] = Number(m[3]) || 0;
    }
    Object.keys(files)
      .map(Number)
      .sort((a, b) => a - b)
      .forEach((idx) => {
        const pathOrUrl = files[idx];
        const title = titles[idx] || stripExt(pathOrUrl.split(/[\\/]/).pop() || `Track ${idx}`);
        entries.push({
          title,
          pathOrUrl,
          durationSec: lengths[idx] > 0 ? lengths[idx] : undefined,
          matchedTrackId: matchTrack(title, pathOrUrl),
        });
      });
    return entries;
  }

  // Default: M3U / EXTM3U
  let pendingTitle = '';
  let pendingDur: number | undefined;
  for (const line of lines) {
    if (line.startsWith('#EXTM3U')) continue;
    if (line.startsWith('#EXTINF:')) {
      const m = /^#EXTINF:\s*(-?\d+)\s*,\s*(.*)$/i.exec(line);
      if (m) {
        const sec = Number(m[1]);
        pendingDur = sec > 0 ? sec : undefined;
        pendingTitle = m[2].trim();
      }
      continue;
    }
    if (line.startsWith('#')) continue;
    const title = pendingTitle || stripExt(line.split(/[\\/]/).pop() || line);
    entries.push({
      title,
      pathOrUrl: line,
      durationSec: pendingDur,
      matchedTrackId: matchTrack(title, line),
    });
    pendingTitle = '';
    pendingDur = undefined;
  }
  return entries;
}

export function exportPlaylistM3U(tracks: UnifiedMediaTrack[], name = 'WindowsMuseum'): string {
  const safeName = name.replace(/[\r\n]/g, ' ');
  const out = ['#EXTM3U', `#PLAYLIST:${safeName}`];
  for (const t of tracks) {
    const dur = Math.round(t.durationSec || 0);
    out.push(`#EXTINF:${dur},${t.artist} - ${t.title}`);
    out.push(t.fileName || `${t.title}.mp3`);
  }
  return out.join('\n');
}

export function exportPlaylistPLS(tracks: UnifiedMediaTrack[], _name = 'WindowsMuseum'): string {
  const out = ['[playlist]'];
  tracks.forEach((t, idx) => {
    const n = idx + 1;
    out.push(`File${n}=${t.fileName || `${t.title}.mp3`}`);
    out.push(`Title${n}=${t.artist} - ${t.title}`);
    out.push(`Length${n}=${Math.round(t.durationSec || -1)}`);
  });
  out.push(`NumberOfEntries=${tracks.length}`);
  out.push('Version=2');
  return out.join('\n');
}

export function downloadPlaylistFile(content: string, fileName: string): void {
  try {
    const blob = new Blob([content], { type: 'audio/x-mpegurl;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    /* ignore */
  }
}

export function savePlaylistToVfs(content: string, fileName: string): string | null {
  try {
    const node = vfsCreateFile(VFS_MUSIC_ID, fileName, content, 'text');
    return node ? node.name : null;
  } catch {
    return null;
  }
}
