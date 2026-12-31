/**
 * Phase 5D-3: Pure TypeScript Standards-Compliant PKZIP (.ZIP) Reader & Writer
 * - Genuine IEEE 802.3 CRC-32 lookup table & checksum verification
 * - UTF-8 filename flag (0x0800) so Persian/Unicode paths work cleanly on Windows/macOS/Linux
 * - Writer: `createZipBytesSync` (Store, method 0) + `createZipBytes` (async DeflateRaw method 8
 *   via CompressionStream with automatic Store fallback when unavailable or >= raw)
 * - Reader: `parseZipArchive`, `extractZipEntry` (Store + DeflateRaw via DecompressionStream),
 *   and `verifyZipIntegrity` (recomputes real CRC-32 per entry)
 * - Runtime memory map for dropped `.zip` files > 1.5 MB so localStorage never overflows
 * - Zero external dependencies; zero Unicode emojis.
 */
import type { VFSNode } from '../kernel/types';

export interface ZipInputEntry {
  path: string;
  data: Uint8Array;
}

export interface ZipArchiveEntry {
  name: string;
  compressedSize: number;
  uncompressedSize: number;
  method: number; // 0 = Store, 8 = Deflate
  crc32: number;
  crc32Hex: string;
  isDir: boolean;
  localHeaderOffset: number;
}

export interface ZipIntegrityItem {
  name: string;
  ok: boolean;
  expectedCrc: string;
  actualCrc: string;
  message: string;
}

export const ZIP_DATA_PREFIX = 'data:application/zip;base64,';
export const RUNTIME_ZIP_PREFIX = '__RUNTIME_ZIP__:';
export const MAX_PERSISTED_ZIP_BYTES = 1_500_000;

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function crc32ToHex(val: number): string {
  return (val >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8', { fatal: false });

function normalizeEntryPath(raw: string): string {
  return raw.replace(/\\/g, '/').replace(/^\/+/, '').replace(/\/{2,}/g, '/');
}

function getDosDateTime(date = new Date()): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, date.getFullYear());
  const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  return { dosTime: dosTime & 0xffff, dosDate: dosDate & 0xffff };
}

function assembleZip(
  prepared: Array<{
    nameBytes: Uint8Array;
    rawSize: number;
    compressedData: Uint8Array;
    method: number;
    crc: number;
  }>,
): Uint8Array {
  const { dosTime, dosDate } = getDosDateTime();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const item of prepared) {
    const compSize = item.compressedData.length;
    // Local File Header (30 bytes + name)
    const lfh = new Uint8Array(30 + item.nameBytes.length);
    const ldv = new DataView(lfh.buffer);
    ldv.setUint32(0, 0x04034b50, true);
    ldv.setUint16(4, 20, true); // version needed
    ldv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    ldv.setUint16(8, item.method, true);
    ldv.setUint16(10, dosTime, true);
    ldv.setUint16(12, dosDate, true);
    ldv.setUint32(14, item.crc >>> 0, true);
    ldv.setUint32(18, compSize >>> 0, true);
    ldv.setUint32(22, item.rawSize >>> 0, true);
    ldv.setUint16(26, item.nameBytes.length, true);
    ldv.setUint16(28, 0, true);
    lfh.set(item.nameBytes, 30);

    localParts.push(lfh, item.compressedData);

    // Central Directory File Header (46 bytes + name)
    const cdh = new Uint8Array(46 + item.nameBytes.length);
    const cdv = new DataView(cdh.buffer);
    cdv.setUint32(0, 0x02014b50, true);
    cdv.setUint16(4, 20, true); // version made by
    cdv.setUint16(6, 20, true); // version needed
    cdv.setUint16(8, 0x0800, true); // UTF-8
    cdv.setUint16(10, item.method, true);
    cdv.setUint16(12, dosTime, true);
    cdv.setUint16(14, dosDate, true);
    cdv.setUint32(16, item.crc >>> 0, true);
    cdv.setUint32(20, compSize >>> 0, true);
    cdv.setUint32(24, item.rawSize >>> 0, true);
    cdv.setUint16(28, item.nameBytes.length, true);
    cdv.setUint16(30, 0, true);
    cdv.setUint16(32, 0, true);
    cdv.setUint16(34, 0, true);
    cdv.setUint16(36, 0, true);
    cdv.setUint32(38, 0, true);
    cdv.setUint32(42, offset >>> 0, true);
    cdh.set(item.nameBytes, 46);
    centralParts.push(cdh);

    offset += lfh.length + compSize;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const edv = new DataView(eocd.buffer);
  edv.setUint32(0, 0x06054b50, true);
  edv.setUint16(4, 0, true);
  edv.setUint16(6, 0, true);
  edv.setUint16(8, prepared.length, true);
  edv.setUint16(10, prepared.length, true);
  edv.setUint32(12, centralSize >>> 0, true);
  edv.setUint32(16, offset >>> 0, true);
  edv.setUint16(20, 0, true);

  const totalLen = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const p of localParts) {
    out.set(p, pos);
    pos += p.length;
  }
  for (const p of centralParts) {
    out.set(p, pos);
    pos += p.length;
  }
  out.set(eocd, pos);
  return out;
}

/** Synchronous PKZIP writer using Store (method 0) — safe for initial VFS seeding. */
export function createZipBytesSync(entries: ZipInputEntry[]): Uint8Array {
  const prepared = entries.map((e) => {
    const nameBytes = textEncoder.encode(normalizeEntryPath(e.path));
    return {
      nameBytes,
      rawSize: e.data.length,
      compressedData: e.data,
      method: 0,
      crc: crc32(e.data),
    };
  });
  return assembleZip(prepared);
}

async function tryDeflateRaw(data: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === 'undefined' || data.length < 32) return null;
  try {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    await writer.write(new Uint8Array(data));
    await writer.close();
    const buf = await new Response(cs.readable).arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Deflate decompression is not supported in this browser.');
  }
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  await writer.write(new Uint8Array(data));
  await writer.close();
  const buf = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(buf);
}

/** Async PKZIP writer preferring Deflate (method 8) with automatic Store fallback. */
export async function createZipBytes(entries: ZipInputEntry[]): Promise<Uint8Array> {
  const prepared: Array<{
    nameBytes: Uint8Array;
    rawSize: number;
    compressedData: Uint8Array;
    method: number;
    crc: number;
  }> = [];

  for (const e of entries) {
    const nameBytes = textEncoder.encode(normalizeEntryPath(e.path));
    const checksum = crc32(e.data);
    const deflated = await tryDeflateRaw(e.data);
    if (deflated && deflated.length < e.data.length) {
      prepared.push({
        nameBytes,
        rawSize: e.data.length,
        compressedData: deflated,
        method: 8,
        crc: checksum,
      });
    } else {
      prepared.push({
        nameBytes,
        rawSize: e.data.length,
        compressedData: e.data,
        method: 0,
        crc: checksum,
      });
    }
  }
  return assembleZip(prepared);
}

export async function createZipBlob(entries: ZipInputEntry[]): Promise<Blob> {
  const bytes = await createZipBytes(entries);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy], { type: 'application/zip' });
}

export function parseZipArchive(bytes: Uint8Array): ZipArchiveEntry[] {
  if (bytes.length < 22) return [];
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  // Locate End of Central Directory (search backwards up to 64 KB comment window)
  const minPos = Math.max(0, bytes.length - 65557);
  let eocdPos = -1;
  for (let i = bytes.length - 22; i >= minPos; i--) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocdPos = i;
      break;
    }
  }
  if (eocdPos < 0) {
    throw new Error('Not a valid PKZIP archive (End of Central Directory missing).');
  }

  const totalEntries = dv.getUint16(eocdPos + 10, true);
  const cdOffset = dv.getUint32(eocdPos + 16, true);
  const entries: ZipArchiveEntry[] = [];
  let ptr = cdOffset;
  let guard = 0;

  while (guard++ < Math.min(totalEntries, 2000) && ptr + 46 <= bytes.length) {
    if (dv.getUint32(ptr, true) !== 0x02014b50) break;
    const method = dv.getUint16(ptr + 10, true);
    const crc = dv.getUint32(ptr + 16, true);
    const compressedSize = dv.getUint32(ptr + 20, true);
    const uncompressedSize = dv.getUint32(ptr + 24, true);
    const nameLen = dv.getUint16(ptr + 28, true);
    const extraLen = dv.getUint16(ptr + 30, true);
    const commentLen = dv.getUint16(ptr + 32, true);
    const localHeaderOffset = dv.getUint32(ptr + 42, true);

    if (ptr + 46 + nameLen > bytes.length) break;
    const name = textDecoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
    entries.push({
      name,
      compressedSize,
      uncompressedSize,
      method,
      crc32: crc >>> 0,
      crc32Hex: crc32ToHex(crc),
      isDir: name.endsWith('/'),
      localHeaderOffset,
    });
    ptr += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

export async function extractZipEntry(
  bytes: Uint8Array,
  entry: ZipArchiveEntry,
): Promise<Uint8Array> {
  if (entry.isDir) return new Uint8Array(0);
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const off = entry.localHeaderOffset;
  if (off + 30 > bytes.length || dv.getUint32(off, true) !== 0x04034b50) {
    throw new Error(`Corrupt local header for "${entry.name}".`);
  }
  const nameLen = dv.getUint16(off + 26, true);
  const extraLen = dv.getUint16(off + 28, true);
  const dataStart = off + 30 + nameLen + extraLen;
  const dataEnd = dataStart + entry.compressedSize;
  if (dataEnd > bytes.length) {
    throw new Error(`Truncated payload for "${entry.name}".`);
  }
  const slice = bytes.subarray(dataStart, dataEnd);
  if (entry.method === 0) {
    return new Uint8Array(slice);
  }
  if (entry.method === 8) {
    return inflateRaw(slice);
  }
  throw new Error(`Unsupported compression method (${entry.method}) for "${entry.name}".`);
}

export async function extractZipEntries(
  bytes: Uint8Array,
): Promise<Array<{ entry: ZipArchiveEntry; data: Uint8Array }>> {
  const entries = parseZipArchive(bytes);
  const out: Array<{ entry: ZipArchiveEntry; data: Uint8Array }> = [];
  for (const entry of entries) {
    if (entry.isDir) continue;
    const data = await extractZipEntry(bytes, entry);
    out.push({ entry, data });
  }
  return out;
}

export async function verifyZipIntegrity(bytes: Uint8Array): Promise<ZipIntegrityItem[]> {
  const entries = parseZipArchive(bytes);
  const results: ZipIntegrityItem[] = [];
  for (const entry of entries) {
    if (entry.isDir) continue;
    try {
      const data = await extractZipEntry(bytes, entry);
      const actual = crc32ToHex(crc32(data));
      const ok = actual === entry.crc32Hex;
      results.push({
        name: entry.name,
        ok,
        expectedCrc: entry.crc32Hex,
        actualCrc: actual,
        message: ok ? 'OK — CRC-32 matches' : `MISMATCH (expected ${entry.crc32Hex}, got ${actual})`,
      });
    } catch (err) {
      results.push({
        name: entry.name,
        ok: false,
        expectedCrc: entry.crc32Hex,
        actualCrc: 'ERR',
        message: err instanceof Error ? err.message : 'Failed to extract',
      });
    }
  }
  return results;
}

// =========================================================================
// Base64 & Session-Memory Helpers (LocalStorage Quota Safe)
// =========================================================================

export function bytesToBase64(bytes: Uint8Array): string {
  const chunk = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunk) {
    const sub = bytes.subarray(i, i + chunk);
    binary += String.fromCharCode(...sub);
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/\s+/g, '');
  const binary = atob(clean);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function bytesToZipDataUrl(bytes: Uint8Array): string {
  return `${ZIP_DATA_PREFIX}${bytesToBase64(bytes)}`;
}

const runtimeZipStore = new Map<string, Uint8Array>();

export function registerRuntimeZip(bytes: Uint8Array): string {
  const id = `zip-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  runtimeZipStore.set(id, bytes);
  return id;
}

export function getRuntimeZipBytes(id: string): Uint8Array | null {
  return runtimeZipStore.get(id) ?? null;
}

export function resolveZipNodeBytes(node: Pick<VFSNode, 'content'> | undefined): Uint8Array | null {
  const raw = node?.content ?? '';
  if (!raw) return null;
  if (raw.startsWith(RUNTIME_ZIP_PREFIX)) {
    return getRuntimeZipBytes(raw.slice(RUNTIME_ZIP_PREFIX.length));
  }
  if (raw.startsWith(ZIP_DATA_PREFIX)) {
    try {
      return base64ToBytes(raw.slice(ZIP_DATA_PREFIX.length));
    } catch {
      return null;
    }
  }
  const idx = raw.indexOf(';base64,');
  if (idx > 0 && raw.startsWith('data:')) {
    try {
      return base64ToBytes(raw.slice(idx + 8));
    } catch {
      return null;
    }
  }
  return null;
}

export function decodeUtf8Bytes(data: Uint8Array): string {
  return textDecoder.decode(data);
}

export function encodeUtf8Bytes(text: string): Uint8Array {
  return textEncoder.encode(text);
}
