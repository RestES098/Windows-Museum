/**
 * Phase 5C-1: Pure HTML5 Canvas Paint Engine
 * - Stack-safe iterative scanline Flood-Fill with RGBA tolerance
 * - Retro Airbrush spray, 45-degree Calligraphy nib, Shape preview rasterizer
 * - Undoable Retro Filter Lab (8-Bit Pixelate, CRT Scanlines, 1-Bit Floyd-Steinberg Dither,
 *   Invert, Grayscale, Sepia, Emboss)
 * - Layer compositor (up to 3 layers for Windows 11 Paint)
 * - Canvas geometric transforms (Rotate 90, Flip H, Flip V) & Eyedropper
 * Zero external dependencies.
 */

export type PaintShapeTool =
  | 'line'
  | 'curve'
  | 'rect'
  | 'roundrect'
  | 'ellipse'
  | 'triangle'
  | 'star'
  | 'arrow';

export type PaintToolId =
  | 'pencil'
  | 'brush'
  | 'calligraphy'
  | 'airbrush'
  | 'eraser'
  | 'fill'
  | 'eyedropper'
  | 'select'
  | 'text'
  | 'magnifier'
  | PaintShapeTool;

export type ShapeFillMode = 'outline' | 'fill' | 'both';

export type PaintFilterId =
  | 'pixel8'
  | 'crt'
  | 'dither1bit'
  | 'invert'
  | 'grayscale'
  | 'sepia'
  | 'emboss';

export interface PaintLayerMeta {
  id: string;
  name: string;
  visible: boolean;
  opacity: number; // 0..1
  canvas: HTMLCanvasElement;
}

export interface ShapeDrawOptions {
  strokeColor: string;
  fillColor: string;
  lineWidth: number;
  fillMode: ShapeFillMode;
  curveCtrlX?: number;
  curveCtrlY?: number;
}

export function hexToRgba(hex: string): [number, number, number, number] {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [Number.isNaN(r) ? 0 : r, Number.isNaN(g) ? 0 : g, Number.isNaN(b) ? 0 : b, 255];
  }
  const num = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(num)) return [0, 0, 0, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 255];
}

export function rgbaToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function pickCanvasColor(ctx: CanvasRenderingContext2D, x: number, y: number): string {
  const px = Math.max(0, Math.min(ctx.canvas.width - 1, Math.floor(x)));
  const py = Math.max(0, Math.min(ctx.canvas.height - 1, Math.floor(y)));
  const d = ctx.getImageData(px, py, 1, 1).data;
  if (d[3] === 0) return '#FFFFFF';
  return rgbaToHex(d[0], d[1], d[2]);
}

/**
 * Stack-safe iterative scanline Flood-Fill with RGBA tolerance.
 * Uses flat Int32Array span stack + visited byte guard to prevent overflow or infinite loops.
 */
export function floodFillCanvas(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  fillHex: string,
  tolerance = 28,
): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (w <= 0 || h <= 0 || sx < 0 || sy < 0 || sx >= w || sy >= h) return;

  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;
  const [fr, fg, fb, fa] = hexToRgba(fillHex);

  const startOff = (sy * w + sx) * 4;
  const tr = data[startOff];
  const tg = data[startOff + 1];
  const tb = data[startOff + 2];
  const ta = data[startOff + 3];

  if (
    Math.abs(tr - fr) <= 1 &&
    Math.abs(tg - fg) <= 1 &&
    Math.abs(tb - fb) <= 1 &&
    Math.abs(ta - fa) <= 1
  ) {
    return;
  }

  const visited = new Uint8Array(w * h);
  const tol = Math.max(0, Math.min(255, tolerance));

  const matches = (idx: number): boolean => {
    if (visited[idx]) return false;
    const off = idx * 4;
    return (
      Math.abs(data[off] - tr) <= tol &&
      Math.abs(data[off + 1] - tg) <= tol &&
      Math.abs(data[off + 2] - tb) <= tol &&
      Math.abs(data[off + 3] - ta) <= tol
    );
  };

  // Pre-allocated typed stack for (x, y) pairs
  const maxEntries = w * h;
  const stackX = new Int32Array(Math.min(maxEntries, 262144));
  const stackY = new Int32Array(Math.min(maxEntries, 262144));
  let sp = 0;

  const push = (px: number, py: number) => {
    if (sp < stackX.length) {
      stackX[sp] = px;
      stackY[sp] = py;
      sp++;
    }
  };

  push(sx, sy);

  while (sp > 0) {
    sp--;
    let px = stackX[sp];
    const py = stackY[sp];
    let idx = py * w + px;
    if (!matches(idx)) continue;

    // Move left to span start
    while (px > 0 && matches(idx - 1)) {
      px--;
      idx--;
    }

    let spanUp = false;
    let spanDown = false;

    while (px < w && matches(idx)) {
      visited[idx] = 1;
      const off = idx * 4;
      data[off] = fr;
      data[off + 1] = fg;
      data[off + 2] = fb;
      data[off + 3] = fa;

      if (py > 0) {
        const upIdx = idx - w;
        if (!spanUp && matches(upIdx)) {
          push(px, py - 1);
          spanUp = true;
        } else if (spanUp && !matches(upIdx)) {
          spanUp = false;
        }
      }

      if (py < h - 1) {
        const dnIdx = idx + w;
        if (!spanDown && matches(dnIdx)) {
          push(px, py + 1);
          spanDown = true;
        } else if (spanDown && !matches(dnIdx)) {
          spanDown = false;
        }
      }

      px++;
      idx++;
    }
  }

  ctx.putImageData(img, 0, 0);
}

/**
 * Retro speckled spray mist (MS Paint Airbrush).
 */
export function drawAirbrush(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  density = 24,
): void {
  ctx.save();
  ctx.fillStyle = color;
  const r = Math.max(4, radius);
  for (let i = 0; i < density; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.sqrt(Math.random()) * r;
    const px = Math.round(x + Math.cos(angle) * dist);
    const py = Math.round(y + Math.sin(angle) * dist);
    ctx.fillRect(px, py, 1, 1);
  }
  ctx.restore();
}

/**
 * Crisp 45-degree angled Calligraphy nib stroke interpolated between two points.
 */
export function drawCalligraphyStroke(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  size: number,
  color: string,
): void {
  const half = Math.max(2, size * 1.15);
  const dx = half * 0.7071;
  const dy = -half * 0.7071;
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(dist));

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = x0 + (x1 - x0) * t;
    const cy = y0 + (y1 - y0) * t;
    ctx.moveTo(cx - dx, cy - dy);
    ctx.lineTo(cx + dx, cy + dy);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Crisp aliased pixel stroke (1985–XP Pencil feel).
 */
export function drawPixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  size: number,
  color: string,
): void {
  const ix0 = Math.round(x0);
  const iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const s = Math.max(1, Math.round(size));
  const half = Math.floor(s / 2);

  let x = ix0;
  let y = iy0;
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;

  ctx.save();
  ctx.fillStyle = color;
  for (let guard = 0; guard < 12000; guard++) {
    ctx.fillRect(x - half, y - half, s, s);
    if (x === ix1 && y === iy1) break;
    const e2 = err * 2;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
  ctx.restore();
}

/**
 * Rasterizes vector shapes onto a target 2D canvas context.
 */
export function drawShapePreview(
  ctx: CanvasRenderingContext2D,
  tool: PaintShapeTool,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  opts: ShapeDrawOptions,
): void {
  const { strokeColor, fillColor, lineWidth, fillMode, curveCtrlX, curveCtrlY } = opts;
  const left = Math.min(x0, x1);
  const top = Math.min(y0, y1);
  const width = Math.abs(x1 - x0);
  const height = Math.abs(y1 - y0);

  ctx.save();
  ctx.lineWidth = Math.max(1, lineWidth);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = fillColor;

  if (tool === 'line') {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (tool === 'curve') {
    const cx = curveCtrlX ?? (x0 + x1) / 2;
    const cy = curveCtrlY ?? (y0 + y1) / 2 - Math.min(90, Math.hypot(x1 - x0, y1 - y0) * 0.3);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  if (tool === 'rect') {
    ctx.rect(left, top, width, height);
  } else if (tool === 'roundrect') {
    const r = Math.min(18, width / 4, height / 4);
    ctx.moveTo(left + r, top);
    ctx.lineTo(left + width - r, top);
    ctx.quadraticCurveTo(left + width, top, left + width, top + r);
    ctx.lineTo(left + width, top + height - r);
    ctx.quadraticCurveTo(left + width, top + height, left + width - r, top + height);
    ctx.lineTo(left + r, top + height);
    ctx.quadraticCurveTo(left, top + height, left, top + height - r);
    ctx.lineTo(left, top + r);
    ctx.quadraticCurveTo(left, top, left + r, top);
    ctx.closePath();
  } else if (tool === 'ellipse') {
    ctx.ellipse(left + width / 2, top + height / 2, Math.max(0.5, width / 2), Math.max(0.5, height / 2), 0, 0, Math.PI * 2);
  } else if (tool === 'triangle') {
    ctx.moveTo(left + width / 2, top);
    ctx.lineTo(left + width, top + height);
    ctx.lineTo(left, top + height);
    ctx.closePath();
  } else if (tool === 'star') {
    const cx = left + width / 2;
    const cy = top + height / 2;
    const rx = Math.max(1, width / 2);
    const ry = Math.max(1, height / 2);
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const scale = i % 2 === 0 ? 1 : 0.42;
      const px = cx + Math.cos(ang) * rx * scale;
      const py = cy + Math.sin(ang) * ry * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (tool === 'arrow') {
    const midY = top + height / 2;
    const shaftH = height * 0.34;
    const headX = left + width * 0.6;
    ctx.moveTo(left, midY - shaftH / 2);
    ctx.lineTo(headX, midY - shaftH / 2);
    ctx.lineTo(headX, top);
    ctx.lineTo(left + width, midY);
    ctx.lineTo(headX, top + height);
    ctx.lineTo(headX, midY + shaftH / 2);
    ctx.lineTo(left, midY + shaftH / 2);
    ctx.closePath();
  }

  if (fillMode === 'fill' || fillMode === 'both') ctx.fill();
  if (fillMode === 'outline' || fillMode === 'both') ctx.stroke();
  ctx.restore();
}

/**
 * Undoable Retro & Artistic Filter Lab.
 */
export function applyCanvasFilter(ctx: CanvasRenderingContext2D, filterId: PaintFilterId): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  if (w <= 0 || h <= 0) return;

  if (filterId === 'pixel8') {
    const block = 8;
    const tmp = document.createElement('canvas');
    tmp.width = Math.max(1, Math.floor(w / block));
    tmp.height = Math.max(1, Math.floor(h / block));
    const tctx = tmp.getContext('2d');
    if (!tctx) return;
    tctx.imageSmoothingEnabled = false;
    tctx.drawImage(ctx.canvas, 0, 0, tmp.width, tmp.height);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(tmp, 0, 0, w, h);
    ctx.restore();
    return;
  }

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;

  if (filterId === 'crt') {
    for (let y = 0; y < h; y++) {
      const dim = y % 3 === 0 ? 0.62 : 1;
      for (let x = 0; x < w; x++) {
        const off = (y * w + x) * 4;
        // subtle phosphor RGB mask + scanline dim
        const sub = x % 3;
        d[off] = Math.min(255, Math.round(d[off] * dim * (sub === 0 ? 1.06 : 0.94)));
        d[off + 1] = Math.min(255, Math.round(d[off + 1] * dim * (sub === 1 ? 1.06 : 0.95)));
        d[off + 2] = Math.min(255, Math.round(d[off + 2] * dim * (sub === 2 ? 1.06 : 0.94)));
      }
    }
    ctx.putImageData(img, 0, 0);
    return;
  }

  if (filterId === 'dither1bit') {
    // Classic 1985 Floyd-Steinberg monochrome dithering
    const luma = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const off = i * 4;
      luma[i] = 0.299 * d[off] + 0.587 * d[off + 1] + 0.114 * d[off + 2];
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const oldVal = luma[i];
        const newVal = oldVal >= 128 ? 255 : 0;
        const err = oldVal - newVal;
        luma[i] = newVal;
        if (x + 1 < w) luma[i + 1] += err * (7 / 16);
        if (y + 1 < h) {
          if (x > 0) luma[i + w - 1] += err * (3 / 16);
          luma[i + w] += err * (5 / 16);
          if (x + 1 < w) luma[i + w + 1] += err * (1 / 16);
        }
        const off = i * 4;
        d[off] = newVal;
        d[off + 1] = newVal;
        d[off + 2] = newVal;
      }
    }
    ctx.putImageData(img, 0, 0);
    return;
  }

  if (filterId === 'emboss') {
    const src = new Uint8ClampedArray(d);
    const kernel = [-2, -1, 0, -1, 1, 1, 0, 1, 2];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        let r = 0;
        let g = 0;
        let b = 0;
        let k = 0;
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const off = ((y + ky) * w + (x + kx)) * 4;
            const wt = kernel[k++];
            r += src[off] * wt;
            g += src[off + 1] * wt;
            b += src[off + 2] * wt;
          }
        }
        const dst = (y * w + x) * 4;
        d[dst] = Math.max(0, Math.min(255, r + 128));
        d[dst + 1] = Math.max(0, Math.min(255, g + 128));
        d[dst + 2] = Math.max(0, Math.min(255, b + 128));
      }
    }
    ctx.putImageData(img, 0, 0);
    return;
  }

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    if (filterId === 'invert') {
      d[i] = 255 - r;
      d[i + 1] = 255 - g;
      d[i + 2] = 255 - b;
    } else if (filterId === 'grayscale') {
      const y = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
      d[i] = y;
      d[i + 1] = y;
      d[i + 2] = y;
    } else if (filterId === 'sepia') {
      d[i] = Math.min(255, Math.round(0.393 * r + 0.769 * g + 0.189 * b));
      d[i + 1] = Math.min(255, Math.round(0.349 * r + 0.686 * g + 0.168 * b));
      d[i + 2] = Math.min(255, Math.round(0.272 * r + 0.534 * g + 0.131 * b));
    }
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * Geometric canvas transform (preserves canvas size when flipping, swaps cleanly on 90deg rotate).
 */
export function transformCanvas(
  canvas: HTMLCanvasElement,
  op: 'rotate90' | 'flipH' | 'flipV',
): void {
  const w = canvas.width;
  const h = canvas.height;
  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const tctx = tmp.getContext('2d');
  const ctx = canvas.getContext('2d');
  if (!tctx || !ctx) return;
  tctx.drawImage(canvas, 0, 0);

  if (op === 'rotate90') {
    canvas.width = h;
    canvas.height = w;
    ctx.save();
    ctx.translate(h, 0);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(tmp, 0, 0);
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.clearRect(0, 0, w, h);
  if (op === 'flipH') {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  } else {
    ctx.translate(0, h);
    ctx.scale(1, -1);
  }
  ctx.drawImage(tmp, 0, 0);
  ctx.restore();
}

/**
 * Composite visible layers bottom-to-top onto a destination 2D context.
 */
export function compositeLayers(
  targetCtx: CanvasRenderingContext2D,
  layers: PaintLayerMeta[],
  fillWhiteBase = true,
): void {
  const { width, height } = targetCtx.canvas;
  targetCtx.save();
  targetCtx.globalAlpha = 1;
  targetCtx.clearRect(0, 0, width, height);
  if (fillWhiteBase) {
    targetCtx.fillStyle = '#FFFFFF';
    targetCtx.fillRect(0, 0, width, height);
  }
  for (const layer of layers) {
    if (!layer.visible) continue;
    targetCtx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
    targetCtx.drawImage(layer.canvas, 0, 0);
  }
  targetCtx.restore();
}
