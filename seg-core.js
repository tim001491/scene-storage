// seg-core.js — 去背 AI 核心。平常在背景 worker 裡跑，畫面不會卡；worker 不行時才在主畫面跑。
// 新版 AI（v2）：一張照片只做一次「看照片」(setImage)，之後每次點選都很快。
// 舊版 AI（v1）：新版載不起來時的備用，每次點選都要重算整張。
const inWorker = typeof document === 'undefined';
const now = () => performance.now();
const em = e => String((e && e.message) || e);

export async function createEngine(cfg) {
  const E = cfg.fakeUrl ? await (await import(cfg.fakeUrl)).createFake(cfg) : await createReal(cfg);
  E.auto = n => autoPick(E, n);
  return E;
}

async function createReal(cfg) {
  const L = await import(cfg.mp + '/vision_bundle.mjs');
  const fs = await L.FilesetResolver.forVisionTasks(cfg.mp + '/wasm', inWorker);
  let why = '';
  if (!cfg.legacyOnly) {
    try { await prime(fs); return v2(await L.InteractiveSegmenter.createFromModelPath(fs, cfg.model)); }
    catch (e) { why = em(e); }
  }
  try {
    await prime(fs);
    const E = v1(await L.InteractiveSegmenterLegacy.createFromOptions(fs, {
      baseOptions: { modelAssetPath: cfg.legacy }, outputConfidenceMasks: true, outputCategoryMask: false }));
    E.why = why;
    return E;
  } catch (e) { throw new Error((why ? why + '；' : '') + em(e)); }
}

// module worker 裡同一個 wasm 載入檔只會執行一次；第二次建立 AI 時要自己補上 ModuleFactory。
async function prime(fs) {
  if (!inWorker || self.ModuleFactory) return;
  try { const m = await import(fs.wasmLoaderPath); if (!self.ModuleFactory && m && m.default) self.ModuleFactory = m.default; } catch (_) {}
}

function v2(seg) {
  const E = { kind: 'v2', W: 0, H: 0,
    setImage(im) { E.W = im.width; E.H = im.height; seg.setImage(im); },
    segment(pos, neg) {
      if (!E.W) throw new Error('還沒有照片');
      const S = [];
      for (const p of pos) S.push({ brushMode: 1, point: [{ x: p.x, y: p.y }], isCompleted: true });
      for (const p of neg) S.push({ brushMode: 2, point: [{ x: p.x, y: p.y }], isCompleted: true });
      const m = seg.segment(S);
      try { return toU8(m, E.W, E.H); } finally { try { m.close(); } catch (_) {} }
    } };
  return E;
}

function v1(seg) {
  let IMG = null;
  const E = { kind: 'v1', W: 0, H: 0,
    setImage(im) { E.W = im.width; E.H = im.height; IMG = im; },
    segment(pos, neg) {
      if (!IMG) throw new Error('還沒有照片');
      const roi = pos.length > 1 ? { scribble: pos.map(p => ({ x: p.x, y: p.y })) } : { keypoint: { x: pos[0].x, y: pos[0].y } };
      const r = seg.segment(IMG, roi);
      let u;
      try {
        const ms = (r && r.confidenceMasks) || [], m = ms[ms.length - 1];
        if (!m) throw new Error('沒有圈選結果');
        u = toU8(m, E.W, E.H);
      } finally { try { r && r.close && r.close(); } catch (_) {} }
      for (const p of neg) cut(u, E.W, E.H, p);
      return u;
    } };
  return E;
}

// 遮罩轉成跟照片一樣大小的 0–255（雙線性縮放，邊緣比較平順）
function toU8(m, W, H) {
  const mw = m.width, mh = m.height;
  let a;
  if ((m.hasFloat32Array && m.hasFloat32Array()) || !(m.hasUint8Array && m.hasUint8Array())) a = m.getAsFloat32Array();
  else {
    const u = m.getAsUint8Array(); let mx = 0;
    for (let i = 0; i < u.length; i++) if (u[i] > mx) mx = u[i];
    const k = mx <= 1 ? 1 : 1 / 255; a = new Float32Array(u.length);
    for (let i = 0; i < u.length; i++) a[i] = u[i] * k;
  }
  const o = new Uint8Array(W * H);
  if (mw === W && mh === H) { for (let i = 0; i < o.length; i++) { const v = a[i]; o[i] = v <= 0 ? 0 : v >= 1 ? 255 : v * 255 + 0.5; } return o; }
  for (let y = 0; y < H; y++) {
    const fy = Math.max(0, Math.min(mh - 1, (y + 0.5) * mh / H - 0.5)), y0 = fy | 0, y1 = Math.min(mh - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < W; x++) {
      const fx = Math.max(0, Math.min(mw - 1, (x + 0.5) * mw / W - 0.5)), x0 = fx | 0, x1 = Math.min(mw - 1, x0 + 1), tx = fx - x0;
      const v = (a[y0 * mw + x0] * (1 - tx) + a[y0 * mw + x1] * tx) * (1 - ty) + (a[y1 * mw + x0] * (1 - tx) + a[y1 * mw + x1] * tx) * ty;
      o[y * W + x] = v <= 0 ? 0 : v >= 1 ? 255 : v * 255 + 0.5;
    }
  }
  return o;
}

function cut(u, W, H, p) {
  const cx = p.x * W, cy = p.y * H, r = Math.max(6, W / 14);
  for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(H, Math.ceil(cy + r)); y++)
    for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(W, Math.ceil(cx + r)); x++)
      if ((x - cx) ** 2 + (y - cy) ** 2 < r * r) u[y * W + x] = 0;
}

// 自動去背：在照片中間附近試幾個點，挑「最像一樣東西」的那個結果：
// 在中間、不貼著照片四邊、大小合理、AI 很確定。
const GRID = [[.5, .5], [.5, .4], [.5, .6], [.4, .5], [.6, .5], [.4, .4], [.6, .4], [.4, .6], [.6, .6]];
function autoPick(E, n) {
  const t0 = now(); let best = null;
  for (let k = 0; k < Math.min(n, GRID.length); k++) {
    const [x, y] = GRID[k]; let u;
    try { u = E.segment([{ x, y }], []); } catch (e) { if (k === 0) throw e; continue; }
    const s = score(u, E.W, E.H, x, y);
    if (!best || s > best.s) best = { s, u, x, y };
    if (k >= 2 && now() - t0 > 4000) break;
  }
  return best && best.s > 0.02 ? best : null;
}

export function score(u, W, H, px, py) {
  const st = Math.max(1, Math.round(Math.max(W, H) / 160));
  let n = 0, on = 0, sx = 0, sy = 0, c = 0, bn = 0, bo = 0;
  for (let y = 0; y < H; y += st) {
    const ey = y < st || y + st >= H;
    for (let x = 0; x < W; x += st) {
      const v = u[y * W + x], f = v > 127; n++; c += Math.abs(v - 127.5);
      if (f) { on++; sx += x; sy += y; }
      if (ey || x < st || x + st >= W) { bn++; if (f) bo++; }
    }
  }
  if (!on) return 0;
  const a = on / n; if (a < 0.008 || a > 0.93) return 0;
  const b = bo / bn, d = Math.hypot(sx / on / W - 0.5, sy / on / H - 0.5) / 0.7072, cf = c / n / 127.5;
  const fa = a < 0.04 ? a / 0.04 : a > 0.75 ? Math.max(0, (0.93 - a) / 0.18) : 1;
  const inside = u[Math.min(H - 1, (py * H) | 0) * W + Math.min(W - 1, (px * W) | 0)] > 127 ? 1 : 0.3;
  return (1 - b) * (1 - b) * (1 - 0.6 * d) * cf * fa * inside;
}
