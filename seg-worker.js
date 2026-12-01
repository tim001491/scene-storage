// seg-worker.js — 在背景跑去背 AI，畫面不會卡住。
let EP = null;
const now = () => performance.now();
function post(o, tr) { self.postMessage(o, tr || []); }

self.onmessage = async ev => {
  const m = ev.data, id = m.id;
  try {
    if (m.t === 'init') {
      if (!EP) EP = import('./seg-core.js?v=' + (m.v || '')).then(c => c.createEngine(m.cfg));
      const E = await EP;
      return post({ id, kind: E.kind, why: E.why || '' });
    }
    if (!EP) throw new Error('AI 還沒準備好');
    const E = await EP, t0 = now();
    if (m.t === 'image') {
      E.setImage(new ImageData(new Uint8ClampedArray(m.buf), m.w, m.h));
      return post({ id, ms: now() - t0 });
    }
    if (m.t === 'seg') {
      const u = E.segment(m.pos, m.neg);
      return post({ id, ms: now() - t0, mask: u.buffer }, [u.buffer]);
    }
    if (m.t === 'auto') {
      const b = E.auto(m.n);
      return b ? post({ id, ms: now() - t0, mask: b.u.buffer, x: b.x, y: b.y, s: b.s }, [b.u.buffer]) : post({ id, ms: now() - t0 });
    }
    throw new Error('unknown ' + m.t);
  } catch (e) {
    if (m.t === 'init') EP = null;
    post({ id, err: String((e && e.message) || e) });
  }
};
