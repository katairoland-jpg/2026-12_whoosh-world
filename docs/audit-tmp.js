(() => {
  // src/spans.js
  var REACH = 230;
  var SLOPE = 0.075;
  var MANY = 22;
  var fade = (n) => Math.max(90, Math.min(REACH, n * 22));
  var ss = (a, b, x) => {
    x = (x - a) / (b - a);
    x = x < 0 ? 0 : x > 1 ? 1 : x;
    return x * x * (3 - 2 * x);
  };
  var U = 4096;
  var LO = -900;
  var HI = U + 900;
  var ROOM = (c) => c === "rail" ? 6.6 : /path|track|transit/.test(c) ? 4 : 5.7;
  function clip(g) {
    const out = [];
    let cur = null;
    for (let i = 1; i < g.length; i++) {
      const a = g[i - 1], b = g[i], dx = b.x - a.x, dy = b.y - a.y;
      let t0 = 0, t1 = 1, ok = true;
      for (const [p, q] of [[-dx, a.x], [dx, U - a.x], [-dy, a.y], [dy, U - a.y]]) {
        if (!p) {
          if (q < 0) {
            ok = false;
            break;
          }
          continue;
        }
        const r = q / p;
        if (p < 0) {
          if (r > t1) {
            ok = false;
            break;
          }
          if (r > t0) t0 = r;
        } else {
          if (r < t0) {
            ok = false;
            break;
          }
          if (r < t1) t1 = r;
        }
      }
      if (!ok || t1 <= t0) {
        cur = null;
        continue;
      }
      const P = (t) => t <= 0 ? a : t >= 1 ? b : { x: a.x + dx * t, y: a.y + dy * t };
      if (!cur || t0 > 0) {
        cur = [P(t0)];
        out.push(cur);
      }
      cur.push(P(t1));
      if (t1 < 1) cur = null;
    }
    return out.filter((l) => l.length > 1);
  }
  var near = (a, b, x, y) => {
    const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return [Math.hypot(a.x + dx * t - x, a.y + dy * t - y), t];
  };
  var NONE = { any: false, has: () => false, top: () => null, lift: () => 0, piers: () => [], bridges: 0 };
  async function planSpans({ load, height: height2, mk, wide, known }) {
    const isBr = (f) => f.p.brunnel === "bridge" && f.L > 0, tiles = /* @__PURE__ */ new Map(), L = [], BR = [], K = (a, b) => a + "," + b;
    const ids = /* @__PURE__ */ new Map(), seam = /* @__PURE__ */ new Map();
    let nid = 0;
    const onEdge = (q) => Math.abs(q.x / U - Math.round(q.x / U)) * U < 0.02 || Math.abs(q.y / U - Math.round(q.y / U)) * U < 0.02, sk = (q) => K(Math.floor(q.x / 16), Math.floor(q.y / 16)), fk = (q) => q.x.toFixed(2) + "," + q.y.toFixed(2);
    const pair = (ls, t) => {
      const mine2 = /* @__PURE__ */ new Map(), P = [];
      for (const l of ls) for (const q of l.g) if (onEdge(q)) {
        const k = l.c + fk(q);
        if (!mine2.has(k)) mine2.set(k, { x: q.x, y: q.y, c: l.c, t, i: -1 });
      }
      for (const e of mine2.values()) {
        const u = Math.floor(e.x / 16), v = Math.floor(e.y / 16);
        for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const o of seam.get(K(u + a, v + b)) || []) if (o.c === e.c && !o.m) {
          const d = Math.hypot(o.x - e.x, o.y - e.y);
          if (d < 8) P.push([d, e, o]);
        }
      }
      P.sort((a, b) => a[0] - b[0]);
      for (const [, e, o] of P) if (e.i < 0 && !o.m) {
        e.i = o.i;
        e.m = o.m = true;
      }
      for (const e of mine2.values()) {
        if (e.i < 0) e.i = nid++;
        const k = sk(e);
        let a = seam.get(k);
        if (!a) seam.set(k, a = []);
        a.push(e);
      }
      return mine2;
    };
    const id = (q, c, mine2) => {
      const e = onEdge(q) && mine2.get(c + fk(q));
      if (e) return e.i;
      const k = (Math.round(q.x) + 2097152) * 4194304 + Math.round(q.y) + 2097152;
      let i = ids.get(k);
      if (i === void 0) ids.set(k, i = nid++);
      return i;
    };
    const touch = /* @__PURE__ */ new Map(), land = /* @__PURE__ */ new Set();
    const take = async (dx, dy) => {
      const k = K(dx, dy);
      if (tiles.has(k)) return;
      tiles.set(k, null);
      let fs = null;
      try {
        fs = await load(dx, dy);
      } catch (e) {
      }
      tiles.set(k, { ok: !!fs, fs, dx, dy });
    };
    const enter = (dx, dy) => {
      const k = K(dx, dy), t = tiles.get(k);
      if (!t || t.in) return;
      t.in = 1;
      const ls = [];
      for (const f of t.fs || []) {
        if (f.t !== 2 || f.p.brunnel === "tunnel" || !known(f.p.class)) continue;
        const br = isBr(f), c = f.p.class;
        for (const g0 of f.g) for (const p of clip(g0)) {
          const g = dx || dy ? p.map((q) => ({ x: q.x + dx * U, y: q.y + dy * U })) : p, l = { br, c, g, t: k, dx, dy, w: wide(f) * 0.55, layer: +f.p.layer || 0, x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
          for (const q of g) {
            if (q.x < l.x0) l.x0 = q.x;
            if (q.x > l.x1) l.x1 = q.x;
            if (q.y < l.y0) l.y0 = q.y;
            if (q.y > l.y1) l.y1 = q.y;
          }
          ls.push(l);
        }
      }
      const mine2 = pair(ls, k);
      for (const l of ls) {
        l.n = l.g.map((q) => id(q, l.c, mine2));
        L.push(l);
        if (l.br) {
          l.k = BR.length;
          BR.push(l);
          for (const i of /* @__PURE__ */ new Set([l.n[0], l.n[l.n.length - 1]])) {
            let a = touch.get(i);
            if (!a) touch.set(i, a = []);
            a.push(l);
          }
        } else if (l.c !== "path") for (const i of l.n) land.add(i);
      }
      t.fs = null;
    };
    const ring = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
    await Promise.all(ring.map((a) => take(...a)));
    for (const a of ring) enter(...a);
    const inBox = (l) => l.x1 > LO && l.x0 < HI && l.y1 > LO && l.y0 < HI;
    if (!BR.some(inBox)) return NONE;
    const ends = (l) => [[l.n[0], l.g[0]], [l.n[l.n.length - 1], l.g[l.g.length - 1]]];
    const joint = (i, q, me) => {
      for (const l of BR) {
        if (l === me || q.x < l.x0 - 3 || q.x > l.x1 + 3 || q.y < l.y0 - 3 || q.y > l.y1 + 3) continue;
        for (let k = 1; k < l.g.length; k++) if (near(l.g[k - 1], l.g[k], q.x, q.y)[0] < 2.5) return [l, k];
      }
      return null;
    };
    let comps = [];
    for (let round = 0; round < 60; round++) {
      comps = [];
      const seen = /* @__PURE__ */ new Set(), want = /* @__PURE__ */ new Set();
      for (const l0 of BR) {
        if (seen.has(l0) || !inBox(l0)) continue;
        const C2 = { l: [], t: /* @__PURE__ */ new Set(), join: /* @__PURE__ */ new Map(), open: [] }, Q = [l0];
        seen.add(l0);
        while (Q.length) {
          const l = Q.pop();
          C2.l.push(l);
          C2.t.add(l.t);
          const go = (m) => {
            if (!seen.has(m)) {
              seen.add(m);
              Q.push(m);
            }
          };
          for (const [i, q] of ends(l)) {
            if (land.has(i)) continue;
            const a = touch.get(i);
            for (const m of a) go(m);
            if (a.length < 2) {
              const j = joint(i, q, l);
              if (j) {
                C2.join.set(i, j);
                go(j[0]);
                continue;
              }
              const sx = Math.abs(q.x - l.dx * U) < 0.05 ? -1 : Math.abs(q.x - l.dx * U - U) < 0.05 ? 1 : 0, sy = Math.abs(q.y - l.dy * U) < 0.05 ? -1 : Math.abs(q.y - l.dy * U - U) < 0.05 ? 1 : 0;
              if (sx || sy) {
                const k = K(l.dx + sx, l.dy + sy);
                if (!tiles.has(k)) C2.open.push([l.dx + sx, l.dy + sy]);
                else if (!tiles.get(k).ok) (C2.cut ??= /* @__PURE__ */ new Set()).add(i);
              }
            }
          }
          for (const m of BR) if (!seen.has(m) && m.x1 > l.x0 - 3 && m.x0 < l.x1 + 3 && m.y1 > l.y0 - 3 && m.y0 < l.y1 + 3) {
            for (const [i, q] of ends(m)) if (!land.has(i) && touch.get(i).length < 2 && l.g.some((p, k) => k && near(l.g[k - 1], p, q.x, q.y)[0] < 2.5)) {
              C2.join.set(i, joint(i, q, m));
              go(m);
              break;
            }
          }
        }
        C2.mega = C2.t.size > MANY;
        comps.push(C2);
        if (!C2.mega) for (const o of C2.open) want.add(K(...o));
      }
      if (!want.size) break;
      const w = [...want].map((k) => k.split(",").map(Number));
      await Promise.all(w.map((a) => take(...a)));
      for (const a of w) enter(...a);
    }
    const HT = /* @__PURE__ */ new Map(), need = new Set(ring.map((a) => K(...a)));
    for (const C2 of comps) if (!C2.mega) for (const l of C2.l) need.add(l.t);
    await Promise.all([...need].map(async (k) => {
      try {
        const h = await height2(...k.split(",").map(Number));
        if (h) HT.set(k, h);
      } catch (e) {
      }
    }));
    const h0 = HT.get("0,0") || (() => 0), gh = (x, y) => (HT.get(K(Math.floor(x / U), Math.floor(y / U))) || h0)(x, y);
    const calm = (x, y) => {
      let s = 0;
      const e = 110 / mk;
      for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) s += gh(x + a * e, y + b * e);
      return s / 9;
    };
    const over = (o, base, ends2) => {
      const n = Math.max(1, Math.ceil(o.len / 6)), E = new Float64Array(n + 1), st = o.len / n;
      let k = 0, any2 = 0;
      for (const [m, d] of o.parts) {
        const l = m.g.length;
        for (let q = 1; q < l; q++) {
          const i = d ? q : l - q, a = m.at[d ? i - 1 : i], b = m.at[d ? i : i - 1];
          while (k <= n && k * st <= b + 1e-6) {
            const t = b > a ? (k * st - a) / (b - a) : 0, p = m.g[d ? i - 1 : i], e = m.g[d ? i : i - 1], x = p.x + (e.x - p.x) * t, y = p.y + (e.y - p.y) * t;
            if (!o.C.mega || x > LO && x < HI && y > LO && y < HI) {
              const b0 = base(k * st, x, y);
              const g0 = gh(x, y);
              let v = g0 + 0.03 - b0;
              {
                const W = (m.w + 0.6) / mk / (Math.hypot(e.x - p.x, e.y - p.y) || 1), c = ss(0, 10, Math.min(k * st, o.len - k * st));
                if (c > 0) for (const u of [-1, -0.5, 0.5, 1]) {
                  const d2 = gh(x - (e.y - p.y) * W * u, y + (e.x - p.x) * W * u) - g0;
                  if (d2 > 0) v = Math.max(v, g0 + Math.min(d2, 8) * c + 0.3 - b0);
                }
              }
              if (ends2) {
                const [A, Z] = ends2;
                v = Math.max(v, Math.min(8, (A > Z ? A - SLOPE * 1.1 * k * st : Z - SLOPE * 1.1 * (o.len - k * st)) - b0));
              }
              if (v > 0.05) {
                E[k] = v;
                any2 = 1;
              }
            }
            k++;
          }
        }
      }
      if (any2) {
        for (let i = 1; i <= n; i++) E[i] = Math.max(E[i], E[i - 1] - SLOPE * st);
        for (let i = n - 1; i >= 0; i--) E[i] = Math.max(E[i], E[i + 1] - SLOPE * st);
        const S0 = new Float64Array(n + 2);
        for (let i = 0; i <= n; i++) S0[i + 1] = S0[i] + E[i];
        for (let i = 1; i < n; i++) {
          const w = Math.min(8, i, n - i);
          E[i] = (S0[i + w + 1] - S0[i - w]) / (2 * w + 1);
        }
      }
      o.end = any2 ? [[o.a, E[0]], [o.b, E[n]]] : [];
      o.bump = any2 ? (s) => {
        const u = Math.max(0, Math.min(n - 1e-6, s / st)), i = u | 0;
        return E[i] + (E[Math.min(n, i + 1)] - E[i]) * (u - i);
      } : null;
    };
    const B = [], H = /* @__PURE__ */ new Map();
    for (const C2 of comps) {
      const used = /* @__PURE__ */ new Set(), nodeOff = /* @__PURE__ */ new Map(), mine2 = [];
      const walk = (l, i) => {
        const o = [];
        let cur = l, at2 = i;
        for (; ; ) {
          const n = touch.get(at2);
          if (land.has(at2) || n.length !== 2 || C2.mega && n[0].layer !== n[1].layer) break;
          const m = n[0] === cur ? n[1] : n[0];
          if (m === cur || used.has(m) || m.c !== l.c) break;
          used.add(m);
          const f = m.n[0] === at2;
          o.push([m, f]);
          at2 = f ? m.n[m.n.length - 1] : m.n[0];
          cur = m;
        }
        return [o, at2];
      };
      for (const l of C2.l) {
        if (used.has(l)) continue;
        used.add(l);
        const [f, b] = walk(l, l.n[l.n.length - 1]), [k, a] = walk(l, l.n[0]), parts = [...k.map(([m, d]) => [m, !d]).reverse(), [l, true], ...f], o = { a, b, C: C2, c: l.c, layer: l.layer || 1, parts, len: 0 };
        for (const [m, d] of parts) {
          m.o = o;
          m.at = [];
          const g = d ? m.g : [...m.g].reverse();
          let s = o.len;
          const v = [s];
          for (let i = 1; i < g.length; i++) v.push(s += Math.hypot(g[i].x - g[i - 1].x, g[i].y - g[i - 1].y) * mk);
          m.at = d ? v : v.reverse();
          o.len = s;
          o.w = m.w;
        }
        mine2.push(o);
      }
      const place = (j, x, y) => {
        const [l, k] = j, t = near(l.g[k - 1], l.g[k], x, y)[1];
        return [l.o, l.at[k - 1] + (l.at[k] - l.at[k - 1]) * t];
      };
      const spot = /* @__PURE__ */ new Map();
      for (const l of C2.l) for (const [i, q] of ends(l)) spot.set(i, q);
      for (const o of mine2) for (const i of [o.a, o.b]) if (!H.has(i)) {
        const q = spot.get(i);
        H.set(i, gh(q.x, q.y));
      }
      if (C2.mega) {
        const off = (n) => 2.6 + 6.6 * Math.min(4, Math.max(1, n));
        for (const o of mine2) for (const i of [o.a, o.b]) {
          const v = land.has(i) ? 0 : touch.get(i).length < 2 && !C2.join.has(i) ? off(o.layer) : Math.min(nodeOff.get(i) ?? 99, off(C2.join.has(i) ? C2.join.get(i)[0].layer || 1 : o.layer));
          nodeOff.set(i, v);
        }
        for (let k = 0; k < 40; k++) {
          let mv = 0;
          for (const o of mine2) for (const [i, j] of [[o.a, o.b], [o.b, o.a]]) {
            const v = nodeOff.get(j) + SLOPE * o.len;
            if (v < nodeOff.get(i) - 0.01) {
              nodeOff.set(i, v);
              mv = 1;
            }
          }
          if (!mv) break;
        }
        for (const o of mine2) {
          const own = off(o.layer), A = nodeOff.get(o.a), Z = nodeOff.get(o.b);
          o.base = (s, x, y) => {
            const g = gh(x, y), v = Math.min(own, A + SLOPE * s, Z + SLOPE * (o.len - s)), k = ss(0, 6, v);
            return calm(x, y) * k + g * (1 - k) + v;
          };
          over(o, o.base, null);
        }
      } else {
        const air = [], loose = [];
        for (const i of spot.keys()) {
          if (land.has(i)) continue;
          const n = mine2.filter((o) => o.a === i || o.b === i), j = C2.join.get(i);
          if (j) {
            const q = spot.get(i);
            air.push([i, null, place(j, q.x, q.y)]);
          } else if (C2.cut?.has(i)) H.set(i, H.get(i) + 9);
          else if (n.length > 1) air.push([i, n]);
          else if (n.length) loose.push([i, n]);
        }
        const settle = () => {
          const fix = [...H].filter(([i]) => spot.has(i) && !air.some((a) => a[0] === i));
          if (!air.length || !fix.length) return;
          const m = fix.reduce((s, a) => s + a[1], 0) / fix.length;
          for (const a of air) H.set(a[0], m);
          for (let k = 0; k < 400; k++) {
            let mv = 0;
            for (const [i, n, j] of air) {
              let v;
              if (j) {
                const [o, s] = j;
                v = H.get(o.a) + (H.get(o.b) - H.get(o.a)) * s / o.len;
              } else {
                let s = 0, w = 0;
                for (const o of n) {
                  const e = o.a === i ? o.b : o.a;
                  if (e === i) continue;
                  s += H.get(e) / o.len;
                  w += 1 / o.len;
                }
                if (!w) continue;
                v = s / w;
              }
              mv = Math.max(mv, Math.abs(v - H.get(i)));
              H.set(i, v);
            }
            if (mv < 4e-3) break;
          }
        };
        settle();
        {
          const up2 = loose.filter(([i, [o]]) => {
            const e = o.a === i ? o.b : o.a;
            return e !== i && Math.abs(H.get(e) - H.get(i)) > 0.12 * o.len;
          });
          if (up2.length && [...spot.keys()].some((i) => land.has(i))) {
            for (const u of up2) air.push(u);
            settle();
          }
        }
        for (let k = 0; k < 40; k++) {
          let mv = 0;
          for (const [i, n] of air) if (n) for (const o of n) {
            const e = o.a === i ? o.b : o.a, v = H.get(e) - 0.1 * o.len;
            if (e !== i && v > H.get(i) + 0.02) {
              H.set(i, v);
              mv = 1;
            }
          }
          if (!mv) break;
        }
        for (const o of mine2) {
          const A = H.get(o.a), Z = H.get(o.b), arch = land.has(o.a) && land.has(o.b) ? Math.min(5, o.len * 0.02) : 0, line = (s) => A + (Z - A) * s / o.len + arch * Math.sin(Math.PI * s / o.len);
          over(o, line, land.has(A < Z ? o.a : o.b) ? [A, Z] : null);
          o.base = (s, x, y) => line(s) + 0.3 * ss(0, 14, Math.min(s, o.len - s));
        }
      }
      B.push(...mine2);
    }
    const up = /* @__PURE__ */ new Map(), at = /* @__PURE__ */ new Map();
    const Nr = L.filter((l) => l.x1 > LO - 300 && l.x0 < HI + 300 && l.y1 > LO - 300 && l.y0 < HI + 300 && (!l.br || l.o)), dem = [], pt = (l, i, t) => [l.g[i - 1].x + (l.g[i].x - l.g[i - 1].x) * t, l.g[i - 1].y + (l.g[i].y - l.g[i - 1].y) * t], sAt = (l, i, t) => l.at[i - 1] + (l.at[i] - l.at[i - 1]) * t, rough = (l, i, t) => {
      let h = l.o?.bump ? l.o.bump(sAt(l, i, t)) : 0;
      const a = up.get(l.n[i - 1]), b = up.get(l.n[i]);
      if (a || b) {
        const w = Math.hypot(l.g[i].x - l.g[i - 1].x, l.g[i].y - l.g[i - 1].y) * mk, p = pt(l, i, t), g = l.o ? l.o.base(sAt(l, i, t), ...p) : gh(...p), v = (d, e) => {
          h = Math.max(h, Math.min(d.need * (1 - ss(0, fade(d.need), e)), d.z + e * 0.03 - g));
        };
        for (const [d, e] of a || []) v(d, e + w * t);
        for (const [d, e] of b || []) v(d, e + w * (1 - t));
      }
      return h;
    }, baseAt = (l, i, t) => {
      const p = pt(l, i, t);
      return (l.o ? l.o.base(sAt(l, i, t), ...p) : gh(...p)) + rough(l, i, t);
    };
    const same = (p, q) => Math.abs(p.x - q.x) < 1.6 && Math.abs(p.y - q.y) < 1.6;
    for (const l of Nr) {
      if (!l.br || !inBox(l) || l.o.len < 14) continue;
      for (const h of Nr) {
        if (h === l || h.x1 < l.x0 || h.x0 > l.x1 || h.y1 < l.y0 || h.y0 > l.y1 || h.br && (h.o.len < 14 || h.k < l.k && inBox(h))) continue;
        for (let j = 1; j < l.g.length; j++) {
          const m = l.g[j - 1], e = l.g[j], vx = e.x - m.x, vy = e.y - m.y, ax = Math.min(m.x, e.x), bx = Math.max(m.x, e.x), ay = Math.min(m.y, e.y), by = Math.max(m.y, e.y);
          for (let i = 1; i < h.g.length; i++) {
            const p = h.g[i - 1], q = h.g[i];
            if (p.x < ax && q.x < ax || p.x > bx && q.x > bx || p.y < ay && q.y < ay || p.y > by && q.y > by) continue;
            const ux = q.x - p.x, uy = q.y - p.y, D = vx * uy - vy * ux;
            if (Math.abs(D) < 0.26 * Math.hypot(vx, vy) * Math.hypot(ux, uy) || !D) continue;
            const t = ((p.x - m.x) * uy - (p.y - m.y) * ux) / D, u = ((p.x - m.x) * vy - (p.y - m.y) * vx) / D;
            if (t < 0 || t > 1 || u < 0 || u > 1 || same(p, m) || same(p, e) || same(q, m) || same(q, e)) continue;
            const X = m.x + vx * t, Y = m.y + vy * t;
            if (X < LO || Y < LO || X > HI || Y > HI) continue;
            let hi = [l, j, t], lo = [h, i, u];
            const s = sAt(l, j, t);
            if (!h.br && (s < 3 || s > l.o.len - 3)) continue;
            if (h.br) {
              const dl = l.layer && h.layer ? l.layer - h.layer : 0, dh = baseAt(l, j, t) - baseAt(h, i, u);
              if (dl < 0 || !dl && (dh < -0.5 || dh <= 0.5 && (l.o.len < h.o.len - 0.5 || Math.abs(l.o.len - h.o.len) <= 0.5 && l.x0 + l.y0 < h.x0 + h.y0))) [hi, lo] = [lo, hi];
            }
            dem.push({ hi, lo, hw: lo[0].w + 1.5, room: ROOM(lo[0].c) + (lo[0].br ? 0.6 : 0), need: 0 });
          }
        }
      }
    }
    const lay = (l) => l.layer || (l.br ? 1 : 0);
    for (const l of Nr) {
      if (!l.br || l.o.len < 40) continue;
      for (const h of Nr) {
        if (h === l || h.c === "path" || lay(h) >= lay(l) || h.br && h.o.len < 40 || h.x1 < l.x0 - 30 || h.x0 > l.x1 + 30 || h.y1 < l.y0 - 30 || h.y0 > l.y1 + 30) continue;
        const side = Math.max(l.w, h.w) * 0.75 / mk;
        for (let j = 1; j < l.g.length; j++) {
          const m = l.g[j - 1], e = l.g[j], w = Math.hypot(e.x - m.x, e.y - m.y), n = Math.max(1, Math.ceil(w * mk / 30));
          if (w < 0.5) continue;
          for (let k = 0; k < n; k++) {
            const t = (k + 0.5) / n, X = m.x + (e.x - m.x) * t, Y = m.y + (e.y - m.y) * t;
            if (X < LO || Y < LO || X > HI || Y > HI) continue;
            const s = sAt(l, j, t);
            if (!h.br && (s < 25 || s > l.o.len - 25)) continue;
            let b = null, md = side;
            for (let i = 1; i < h.g.length; i++) {
              const p = h.g[i - 1], q = h.g[i];
              if (Math.min(p.x, q.x) > X + md || Math.max(p.x, q.x) < X - md || Math.min(p.y, q.y) > Y + md || Math.max(p.y, q.y) < Y - md) continue;
              const [d, u] = near(p, q, X, Y), v = Math.hypot(q.x - p.x, q.y - p.y);
              if (d < md && v > 0.01 && Math.abs((e.x - m.x) * (q.y - p.y) - (e.y - m.y) * (q.x - p.x)) < 0.26 * w * v) {
                md = d;
                b = [h, i, u];
              }
            }
            if (b) dem.push({ hi: [l, j, t], lo: b, hw: 16, room: ROOM(h.c) + (h.br ? 0.6 : 0), need: 0, st: 1 });
          }
        }
      }
    }
    const bumps = [];
    for (const o of B) for (const [i, v] of o.end || []) if (v > 0.2) {
      let q = null;
      for (const [l] of o.parts) for (const e of ends(l)) if (e[0] === i) q = e[1];
      bumps.push({ o, i, need: v, z: o.base(i === o.a ? 0 : o.len, q.x, q.y) + v });
    }
    if (dem.length || bumps.length) {
      const E = /* @__PURE__ */ new Map(), link = (i, j, w) => {
        let e = E.get(i);
        if (!e) E.set(i, e = []);
        e.push([j, w]);
      };
      for (const l of Nr) if (l.c !== "path") for (let i = 1; i < l.n.length; i++) {
        const w = Math.hypot(l.g[i].x - l.g[i - 1].x, l.g[i].y - l.g[i - 1].y) * mk;
        link(l.n[i - 1], l.n[i], w);
        link(l.n[i], l.n[i - 1], w);
      }
      for (const C2 of comps) for (const [i, j] of C2.join) {
        if (!j) continue;
        const [l, k] = j;
        let q = null;
        for (const m of touch.get(i) || []) for (const e of ends(m)) if (e[0] === i) q = e[1];
        if (!q) continue;
        const t = near(l.g[k - 1], l.g[k], q.x, q.y)[1], w = Math.hypot(l.g[k].x - l.g[k - 1].x, l.g[k].y - l.g[k - 1].y) * mk;
        link(i, l.n[k - 1], w * t);
        link(l.n[k - 1], i, w * t);
        link(i, l.n[k], w * (1 - t));
        link(l.n[k], i, w * (1 - t));
      }
      const flood = (D, Q, max) => {
        while (Q.length) {
          Q.sort((a, b) => b[0] - a[0]);
          const [e, n] = Q.pop();
          if (e > D.get(n)) continue;
          for (const [m, v] of E.get(n) || []) {
            const f = e + v;
            if (f < max && f < (D.get(m) ?? 1e9)) {
              D.set(m, f);
              Q.push([f, m]);
            }
          }
        }
        return D;
      };
      for (const d of bumps) for (const [n, e] of flood(/* @__PURE__ */ new Map([[d.i, 0]]), [[0, d.i]], fade(d.need))) {
        let a = up.get(n);
        if (!a) up.set(n, a = []);
        a.push([d, e]);
      }
      dem.forEach((d, k) => {
        const [l, i, t] = d.hi, w = Math.hypot(l.g[i].x - l.g[i - 1].x, l.g[i].y - l.g[i - 1].y) * mk, max = REACH + d.hw, D = /* @__PURE__ */ new Map(), Q = [];
        for (const [n, e] of [[l.n[i - 1], w * t], [l.n[i], w * (1 - t)]]) if (e < max && e < (D.get(n) ?? 1e9)) {
          D.set(n, e);
          Q.push([e, n]);
        }
        flood(D, Q, max);
        if (d.st) {
          if (D.has(d.lo[0].n[d.lo[1] - 1]) || D.has(d.lo[0].n[d.lo[1]])) {
            d.off = 1;
            return;
          }
          l.o.st = 1;
        }
        for (const [n, e] of D) {
          let a = at.get(n);
          if (!a) at.set(n, a = []);
          a.push([k, e]);
        }
        ((l.dm ??= /* @__PURE__ */ new Map()).get(i) || l.dm.set(i, []).get(i)).push([k, t]);
      });
    }
    const field = (l, i, t) => {
      if (!dem.length) return 0;
      const w = Math.hypot(l.g[i].x - l.g[i - 1].x, l.g[i].y - l.g[i - 1].y) * mk;
      let h = 0;
      const v = (k, e) => {
        const d = dem[k];
        if (d.need > 0) h = Math.max(h, d.need * (1 - ss(0, fade(d.need), Math.max(0, e - d.hw))));
      };
      for (const [k, e] of at.get(l.n[i - 1]) || []) v(k, e + w * t);
      for (const [k, e] of at.get(l.n[i]) || []) v(k, e + w * (1 - t));
      for (const [k, q] of l.dm?.get(i) || []) v(k, Math.abs(q - t) * w);
      return h;
    };
    for (let p = 0; p < 6; p++) {
      let mv = 0;
      for (const d of dem) {
        if (d.off) continue;
        const m = baseAt(...d.lo) + field(...d.lo) + d.room - baseAt(...d.hi) - field(...d.hi);
        if (m > 0.02) {
          d.need = Math.min(24, d.need + m);
          mv = 1;
        }
      }
      if (!mv) break;
    }
    const cell = /* @__PURE__ */ new Map(), put = (l, i) => {
      const a = l.g[i - 1], b = l.g[i], m = Math.max(4, (l.w + 3) / mk);
      for (let u = Math.floor((Math.min(a.x, b.x) - m) / 128); u <= Math.floor((Math.max(a.x, b.x) + m) / 128); u++) for (let v = Math.floor((Math.min(a.y, b.y) - m) / 128); v <= Math.floor((Math.max(a.y, b.y) + m) / 128); v++) {
        const k = u * 100003 + v;
        let e = cell.get(k);
        if (!e) cell.set(k, e = []);
        e.push([l, i]);
      }
    };
    let any = false;
    for (const l of Nr) {
      if (l.x1 < -200 || l.x0 > U + 200 || l.y1 < -200 || l.y0 > U + 200) continue;
      if (l.br) {
        if (l.o.len >= 14) for (let i = 1; i < l.g.length; i++) put(l, i);
      } else if (l.c !== "path") for (let i = 1; i < l.g.length; i++) {
        put(l, i);
        if (at.has(l.n[i - 1]) || at.has(l.n[i]) || up.has(l.n[i - 1]) || up.has(l.n[i])) any = true;
      }
    }
    const find = (c, br, x, y) => {
      let b = null, m = 4;
      for (const [l, i] of cell.get(Math.floor(x / 128) * 100003 + Math.floor(y / 128)) || []) {
        if (l.br !== br || l.c !== c) continue;
        const [d, t] = near(l.g[i - 1], l.g[i], x, y);
        if (d < m - 1e-3) {
          m = d;
          b = [l, i, t];
        }
      }
      return b;
    };
    const mine = BR.filter((l) => l.t === "0,0" && l.o), memo = /* @__PURE__ */ new Map(), of = (f, g) => {
      if (!isBr(f)) return null;
      if (memo.has(g)) return memo.get(g);
      let r = [];
      for (const p of clip(g)) {
        const a = p[0], b = p[p.length - 1], eq = (q, e) => Math.abs(q.x - e.x) < 0.3 && Math.abs(q.y - e.y) < 0.3;
        let l = mine.find((l2) => l2.c === f.p.class && l2.g.length === p.length && eq(l2.g[0], a) && eq(l2.g[l2.g.length - 1], b));
        if (!l) {
          const k = p.length >> 1, e = find(f.p.class, true, (p[k - 1].x + p[k].x) / 2, (p[k - 1].y + p[k].y) / 2);
          l = e && e[0];
        }
        if (l && l.o.len >= 14) {
          let s = 0, b2 = 0, m = 1e9;
          for (let i = 1; i < g.length; i++) {
            const [d, t] = near(g[i - 1], g[i], a.x, a.y), w = Math.hypot(g[i].x - g[i - 1].x, g[i].y - g[i - 1].y);
            if (d < m - 0.01) {
              m = d;
              b2 = s + w * t;
            }
            s += w;
          }
          const c = [0];
          for (let i = 1; i < l.g.length; i++) c.push(c[i - 1] + Math.hypot(l.g[i].x - l.g[i - 1].x, l.g[i].y - l.g[i - 1].y));
          r.push([l, b2, c]);
        }
      }
      if (!r.length) r = null;
      memo.set(g, r);
      return r;
    };
    const deck = (l, i, t) => baseAt(l, i, t) + field(l, i, t);
    return {
      any,
      bridges: B.length,
      comps,
      dem,
      has: (f, g) => !!of(f, g),
      // is there another deck right below?
      slim: (f, g) => !!of(f, g)?.some((r) => r[0].o.st),
      // height of the deck at a point of the line, or null where this square has nothing to draw
      // s: metres from the start of the line, so a spiral that crosses itself keeps its levels apart
      top(f, g) {
        const r = of(f, g);
        if (!r) return null;
        return (x, y, s) => {
          let b = null, m = 1e9;
          for (const [l, s0, c] of r) for (let i = 1; i < l.g.length; i++) {
            let [d, t] = near(l.g[i - 1], l.g[i], x, y);
            if (s !== void 0) d += Math.abs(s0 + c[i - 1] + (c[i] - c[i - 1]) * t - s / mk) * 0.05;
            if (d < m - 1e-6) {
              m = d;
              b = [l, i, t];
            }
          }
          if (m > 3) {
            for (const o of new Set(r.map((l) => l[0].o))) for (const [l] of o.parts) if (x > l.x0 - 40 && x < l.x1 + 40 && y > l.y0 - 40 && y < l.y1 + 40) for (let i = 1; i < l.g.length; i++) {
              const [d, t] = near(l.g[i - 1], l.g[i], x, y);
              if (d < m - 2) {
                m = d;
                b = [l, i, t];
              }
            }
          }
          return deck(...b);
        };
      },
      why(f, g, x, y) {
        const r = of(f, g);
        let b = null, m = 1e9;
        for (const [l2] of r) for (let i2 = 1; i2 < l2.g.length; i2++) {
          const [d, t2] = near(l2.g[i2 - 1], l2.g[i2], x, y);
          if (d < m) {
            m = d;
            b = [l2, i2, t2];
          }
        }
        const [l, i, t] = b;
        return "base " + l.o.base(sAt(l, i, t), x, y).toFixed(1) + " rough " + rough(l, i, t).toFixed(1) + " field " + field(l, i, t).toFixed(1) + " s " + sAt(l, i, t).toFixed(0) + "/" + l.o.len.toFixed(0) + (l.o.C.mega ? " mega" : "") + (land.has(l.o.a) ? " La" : "") + (land.has(l.o.b) ? " Lb" : "");
      },
      // how much a road on the ground is lifted at one of its points
      lift(f, x, y) {
        if (!any || f.p.class === "path") return 0;
        const e = find(f.p.class, false, x, y);
        return e ? field(...e) + rough(...e) : 0;
      },
      // free ground beside a ramp: metres from the middle of the road to the edge of the next road, on the left (-1) and the right (1). h: height of the ramp
      beside(f, x, y, dx, dy, reach, h) {
        const o = [reach, reach], e = find(f.p.class, false, x, y), me = e && e[0], R = reach / mk;
        for (let u = Math.floor((x - R) / 128); u <= Math.floor((x + R) / 128); u++) for (let v = Math.floor((y - R) / 128); v <= Math.floor((y + R) / 128); v++) for (const [l, i] of cell.get(u * 100003 + v) || []) {
          if (l === me) continue;
          const a = l.g[i - 1], b = l.g[i], t = near(a, b, x, y)[1], px = (a.x + (b.x - a.x) * t - x) * mk, py = (a.y + (b.y - a.y) * t - y) * mk, al = px * dx + py * dy, si = -px * dy + py * dx, q = Math.abs(si);
          if (Math.abs(al) > 5 || q < 1 || l.c === "rail" && f.p.class !== "rail" && q < wide(f) * 0.5 || q - l.w > reach || l.br && deck(l, i, t) > h + 3) continue;
          const k = si > 0 ? 1 : 0;
          o[k] = Math.min(o[k], Math.max(0.3, q - l.w));
        }
        return o;
      },
      // where pillars stand: [x, y, direction, top, ground, half width]. Evenly spread over the whole bridge, so every square has its own share.
      // A pillar steps aside for a road, a track or a lower bridge below
      piers() {
        const out = [], spot = (o, s) => {
          for (const [l] of o.parts) {
            const lo = Math.min(l.at[0], l.at[l.at.length - 1]), hi = Math.max(l.at[0], l.at[l.at.length - 1]);
            if (s < lo || s > hi) continue;
            for (let i = 1; i < l.g.length; i++) {
              const a = l.at[i - 1], b = l.at[i];
              if ((s - a) * (s - b) > 0 || a === b) continue;
              return [l, i, (s - a) / (b - a)];
            }
          }
          return null;
        };
        const free = (o, x, y, h) => !(cell.get(Math.floor(x / 128) * 100003 + Math.floor(y / 128)) || []).some(([l, i]) => {
          if (l.o === o) return false;
          const [d, t] = near(l.g[i - 1], l.g[i], x, y);
          return d * mk < l.w + 1.6 && (!l.br || deck(l, i, t) < h - 2);
        });
        for (const o of B) {
          if (o.len < 30) continue;
          const n = Math.max(1, Math.round(o.len / (o.len > 1e3 ? 115 : o.len > 300 ? 62 : 36)));
          for (let k = 0; k < n; k++) for (const e of [0, 6, -6, 12, -12, 17, -17]) {
            const s = o.len * (k + 0.5) / n + e;
            if (s < 6 || s > o.len - 6) continue;
            const r = spot(o, s);
            if (!r) continue;
            const [l, i] = r, p = pt(...r);
            if (p[0] < -90 || p[1] < -90 || p[0] > U + 90 || p[1] > U + 90) break;
            const h = deck(...r);
            if (!free(o, ...p, h)) {
              if (o.st && e === 0) {
                const a = l.g[i - 1], b = l.g[i], v = Math.hypot(b.x - a.x, b.y - a.y) || 1, z = (l.w + 0.2) / mk;
                for (const k2 of [-1, 1]) {
                  const X = p[0] - (b.y - a.y) / v * z * k2, Y = p[1] + (b.x - a.x) / v * z * k2;
                  if (X >= 0 && Y >= 0 && X < U && Y < U && free(o, X, Y, h)) out.push([X, Y, Math.atan2(b.y - a.y, b.x - a.x), h, gh(X, Y), 1]);
                }
              }
              continue;
            }
            if (p[0] >= 0 && p[1] >= 0 && p[0] < U && p[1] < U) out.push([p[0], p[1], Math.atan2(l.g[i].y - l.g[i - 1].y, l.g[i].x - l.g[i - 1].x), h, gh(...p), l.w]);
            break;
          }
        }
        return out;
      }
    };
  }

  // node_modules/@mapbox/point-geometry/index.js
  function Point(x, y) {
    this.x = x;
    this.y = y;
  }
  Point.prototype = {
    /**
     * Clone this point, returning a new point that can be modified
     * without affecting the old one.
     * @return {Point} the clone
     */
    clone() {
      return new Point(this.x, this.y);
    },
    /**
     * Add this point's x & y coordinates to another point,
     * yielding a new point.
     * @param {Point} p the other point
     * @return {Point} output point
     */
    add(p) {
      return this.clone()._add(p);
    },
    /**
     * Subtract this point's x & y coordinates to from point,
     * yielding a new point.
     * @param {Point} p the other point
     * @return {Point} output point
     */
    sub(p) {
      return this.clone()._sub(p);
    },
    /**
     * Multiply this point's x & y coordinates by point,
     * yielding a new point.
     * @param {Point} p the other point
     * @return {Point} output point
     */
    multByPoint(p) {
      return this.clone()._multByPoint(p);
    },
    /**
     * Divide this point's x & y coordinates by point,
     * yielding a new point.
     * @param {Point} p the other point
     * @return {Point} output point
     */
    divByPoint(p) {
      return this.clone()._divByPoint(p);
    },
    /**
     * Multiply this point's x & y coordinates by a factor,
     * yielding a new point.
     * @param {number} k factor
     * @return {Point} output point
     */
    mult(k) {
      return this.clone()._mult(k);
    },
    /**
     * Divide this point's x & y coordinates by a factor,
     * yielding a new point.
     * @param {number} k factor
     * @return {Point} output point
     */
    div(k) {
      return this.clone()._div(k);
    },
    /**
     * Rotate this point around the 0, 0 origin by an angle a,
     * given in radians
     * @param {number} a angle to rotate around, in radians
     * @return {Point} output point
     */
    rotate(a) {
      return this.clone()._rotate(a);
    },
    /**
     * Rotate this point around p point by an angle a,
     * given in radians
     * @param {number} a angle to rotate around, in radians
     * @param {Point} p Point to rotate around
     * @return {Point} output point
     */
    rotateAround(a, p) {
      return this.clone()._rotateAround(a, p);
    },
    /**
     * Multiply this point by a 4x1 transformation matrix
     * @param {[number, number, number, number]} m transformation matrix
     * @return {Point} output point
     */
    matMult(m) {
      return this.clone()._matMult(m);
    },
    /**
     * Calculate this point but as a unit vector from 0, 0, meaning
     * that the distance from the resulting point to the 0, 0
     * coordinate will be equal to 1 and the angle from the resulting
     * point to the 0, 0 coordinate will be the same as before.
     * @return {Point} unit vector point
     */
    unit() {
      return this.clone()._unit();
    },
    /**
     * Compute a perpendicular point, where the new y coordinate
     * is the old x coordinate and the new x coordinate is the old y
     * coordinate multiplied by -1
     * @return {Point} perpendicular point
     */
    perp() {
      return this.clone()._perp();
    },
    /**
     * Return a version of this point with the x & y coordinates
     * rounded to integers.
     * @return {Point} rounded point
     */
    round() {
      return this.clone()._round();
    },
    /**
     * Return the magnitude of this point: this is the Euclidean
     * distance from the 0, 0 coordinate to this point's x and y
     * coordinates.
     * @return {number} magnitude
     */
    mag() {
      return Math.sqrt(this.x * this.x + this.y * this.y);
    },
    /**
     * Judge whether this point is equal to another point, returning
     * true or false.
     * @param {Point} other the other point
     * @return {boolean} whether the points are equal
     */
    equals(other) {
      return this.x === other.x && this.y === other.y;
    },
    /**
     * Calculate the distance from this point to another point
     * @param {Point} p the other point
     * @return {number} distance
     */
    dist(p) {
      return Math.sqrt(this.distSqr(p));
    },
    /**
     * Calculate the distance from this point to another point,
     * without the square root step. Useful if you're comparing
     * relative distances.
     * @param {Point} p the other point
     * @return {number} distance
     */
    distSqr(p) {
      const dx = p.x - this.x, dy = p.y - this.y;
      return dx * dx + dy * dy;
    },
    /**
     * Get the angle from the 0, 0 coordinate to this point, in radians
     * coordinates.
     * @return {number} angle
     */
    angle() {
      return Math.atan2(this.y, this.x);
    },
    /**
     * Get the angle from this point to another point, in radians
     * @param {Point} b the other point
     * @return {number} angle
     */
    angleTo(b) {
      return Math.atan2(this.y - b.y, this.x - b.x);
    },
    /**
     * Get the angle between this point and another point, in radians
     * @param {Point} b the other point
     * @return {number} angle
     */
    angleWith(b) {
      return this.angleWithSep(b.x, b.y);
    },
    /**
     * Find the angle of the two vectors, solving the formula for
     * the cross product a x b = |a||b|sin(θ) for θ.
     * @param {number} x the x-coordinate
     * @param {number} y the y-coordinate
     * @return {number} the angle in radians
     */
    angleWithSep(x, y) {
      return Math.atan2(
        this.x * y - this.y * x,
        this.x * x + this.y * y
      );
    },
    /** @param {[number, number, number, number]} m */
    _matMult(m) {
      const x = m[0] * this.x + m[1] * this.y, y = m[2] * this.x + m[3] * this.y;
      this.x = x;
      this.y = y;
      return this;
    },
    /** @param {Point} p */
    _add(p) {
      this.x += p.x;
      this.y += p.y;
      return this;
    },
    /** @param {Point} p */
    _sub(p) {
      this.x -= p.x;
      this.y -= p.y;
      return this;
    },
    /** @param {number} k */
    _mult(k) {
      this.x *= k;
      this.y *= k;
      return this;
    },
    /** @param {number} k */
    _div(k) {
      this.x /= k;
      this.y /= k;
      return this;
    },
    /** @param {Point} p */
    _multByPoint(p) {
      this.x *= p.x;
      this.y *= p.y;
      return this;
    },
    /** @param {Point} p */
    _divByPoint(p) {
      this.x /= p.x;
      this.y /= p.y;
      return this;
    },
    _unit() {
      this._div(this.mag());
      return this;
    },
    _perp() {
      const y = this.y;
      this.y = this.x;
      this.x = -y;
      return this;
    },
    /** @param {number} angle */
    _rotate(angle) {
      const cos = Math.cos(angle), sin = Math.sin(angle), x = cos * this.x - sin * this.y, y = sin * this.x + cos * this.y;
      this.x = x;
      this.y = y;
      return this;
    },
    /**
     * @param {number} angle
     * @param {Point} p
     */
    _rotateAround(angle, p) {
      const cos = Math.cos(angle), sin = Math.sin(angle), x = p.x + cos * (this.x - p.x) - sin * (this.y - p.y), y = p.y + sin * (this.x - p.x) + cos * (this.y - p.y);
      this.x = x;
      this.y = y;
      return this;
    },
    _round() {
      this.x = Math.round(this.x);
      this.y = Math.round(this.y);
      return this;
    },
    constructor: Point
  };
  Point.convert = function(p) {
    if (p instanceof Point) {
      return (
        /** @type {Point} */
        p
      );
    }
    if (Array.isArray(p)) {
      return new Point(+p[0], +p[1]);
    }
    if (p.x !== void 0 && p.y !== void 0) {
      return new Point(+p.x, +p.y);
    }
    throw new Error("Expected [x, y] or {x, y} point format");
  };

  // node_modules/@mapbox/vector-tile/index.js
  var VectorTileFeature = class {
    /**
     * @param {PbfReader} pbf
     * @param {number} end
     * @param {number} extent
     * @param {string[]} keys
     * @param {(number | string | boolean)[]} values
     */
    constructor(pbf, end, extent, keys, values) {
      this.properties = /* @__PURE__ */ Object.create(null);
      this.extent = extent;
      this.type = 0;
      this.id = void 0;
      this._pbf = pbf;
      this._geometry = -1;
      this._keys = keys;
      this._values = values;
      while (pbf.pos < end) {
        const tag = pbf.readVarint();
        if (tag === 8) this.id = pbf.readVarint();
        else if (tag === 18) {
          const tagsEnd = pbf.readVarint() + pbf.pos;
          while (pbf.pos < tagsEnd) {
            const key = keys[pbf.readVarint()];
            const value = values[pbf.readVarint()];
            this.properties[key] = value;
          }
        } else if (tag === 24) this.type = /** @type {0 | 1 | 2 | 3} */
        pbf.readVarint();
        else if (tag === 34) {
          this._geometry = pbf.pos;
          pbf.skip(tag);
        } else pbf.skip(tag);
      }
    }
    loadGeometry() {
      if (this._geometry < 0) throw new Error("feature has no geometry");
      const pbf = this._pbf;
      pbf.pos = this._geometry;
      const end = pbf.readVarint() + pbf.pos;
      const lines = [];
      let line;
      let cmd = 1;
      let length = 0;
      let x = 0;
      let y = 0;
      while (pbf.pos < end) {
        if (length <= 0) {
          const cmdLen = pbf.readVarint();
          cmd = cmdLen & 7;
          length = cmdLen >> 3;
          if (length === 0) continue;
        }
        length--;
        if (cmd === 1) {
          x += pbf.readSVarint();
          y += pbf.readSVarint();
          if (line) lines.push(line);
          line = [new Point(x, y)];
        } else if (cmd === 2) {
          x += pbf.readSVarint();
          y += pbf.readSVarint();
          if (line) line.push(new Point(x, y));
        } else if (cmd === 7) {
          if (line) {
            line.push(line[0].clone());
          }
        } else {
          throw new Error(`unknown command ${cmd}`);
        }
      }
      if (line) lines.push(line);
      return lines;
    }
    bbox() {
      if (this._geometry < 0) throw new Error("feature has no geometry");
      const pbf = this._pbf;
      pbf.pos = this._geometry;
      const end = pbf.readVarint() + pbf.pos;
      let cmd = 1, length = 0, x = 0, y = 0, x1 = Infinity, x2 = -Infinity, y1 = Infinity, y2 = -Infinity;
      while (pbf.pos < end) {
        if (length <= 0) {
          const cmdLen = pbf.readVarint();
          cmd = cmdLen & 7;
          length = cmdLen >> 3;
          if (length === 0) continue;
        }
        length--;
        if (cmd === 1 || cmd === 2) {
          x += pbf.readSVarint();
          y += pbf.readSVarint();
          if (x < x1) x1 = x;
          if (x > x2) x2 = x;
          if (y < y1) y1 = y;
          if (y > y2) y2 = y;
        } else if (cmd !== 7) {
          throw new Error(`unknown command ${cmd}`);
        }
      }
      return [x1, y1, x2, y2];
    }
    /**
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @return {Feature}
     */
    toGeoJSON(x, y, z) {
      const size = this.extent * Math.pow(2, z), x0 = this.extent * x, y0 = this.extent * y, vtCoords = this.loadGeometry();
      function projectPoint(p) {
        return [
          (p.x + x0) * 360 / size - 180,
          360 / Math.PI * Math.atan(Math.exp((1 - (p.y + y0) * 2 / size) * Math.PI)) - 90
        ];
      }
      function projectLine(line) {
        return line.map(projectPoint);
      }
      let geometry;
      if (this.type === 1) {
        const points = [];
        for (const line of vtCoords) {
          points.push(line[0]);
        }
        const coordinates = projectLine(points);
        geometry = points.length === 1 ? { type: "Point", coordinates: coordinates[0] } : { type: "MultiPoint", coordinates };
      } else if (this.type === 2) {
        const coordinates = vtCoords.map(projectLine);
        geometry = coordinates.length === 1 ? { type: "LineString", coordinates: coordinates[0] } : { type: "MultiLineString", coordinates };
      } else if (this.type === 3) {
        const polygons = classifyRings(vtCoords);
        const coordinates = [];
        for (const polygon of polygons) {
          coordinates.push(polygon.map(projectLine));
        }
        geometry = coordinates.length === 1 ? { type: "Polygon", coordinates: coordinates[0] } : { type: "MultiPolygon", coordinates };
      } else {
        throw new Error("unknown feature type");
      }
      const result = {
        type: "Feature",
        geometry,
        properties: this.properties
      };
      if (this.id != null) {
        result.id = this.id;
      }
      return result;
    }
  };
  VectorTileFeature.types = ["Unknown", "Point", "LineString", "Polygon"];
  function classifyRings(rings) {
    const len = rings.length;
    if (len <= 1) return [rings];
    const polygons = [];
    let polygon, ccw;
    for (let i = 0; i < len; i++) {
      const area = signedArea(rings[i]);
      if (area === 0) continue;
      if (ccw === void 0) ccw = area < 0;
      if (ccw === area < 0) {
        if (polygon) polygons.push(polygon);
        polygon = [rings[i]];
      } else if (polygon) {
        polygon.push(rings[i]);
      }
    }
    if (polygon) polygons.push(polygon);
    return polygons;
  }
  function signedArea(ring) {
    let sum = 0;
    for (let i = 0, len = ring.length, j = len - 1, p1, p2; i < len; j = i++) {
      p1 = ring[i];
      p2 = ring[j];
      sum += (p2.x - p1.x) * (p1.y + p2.y);
    }
    return sum;
  }
  var VectorTileLayer = class {
    /**
     * @param {PbfReader} pbf
     * @param {number} [end]
     */
    constructor(pbf, end) {
      this.version = 1;
      this.name = "";
      this.extent = 4096;
      this.length = 0;
      this._pbf = pbf;
      this._keys = [];
      this._values = [];
      this._features = [];
      if (end === void 0) end = pbf.length;
      while (pbf.pos < end) {
        const tag = pbf.readVarint();
        if (tag === 10) this.name = pbf.readString();
        else if (tag === 18) {
          this._features.push(pbf.pos);
          pbf.skip(tag);
        } else if (tag === 26) this._keys.push(pbf.readString());
        else if (tag === 34) this._values.push(readValueMessage(pbf));
        else if (tag === 40) this.extent = pbf.readVarint();
        else if (tag === 120) this.version = pbf.readVarint();
        else pbf.skip(tag);
      }
      this.length = this._features.length;
    }
    /** return feature `i` from this layer as a `VectorTileFeature`
     * @param {number} i
     */
    feature(i) {
      if (i < 0 || i >= this._features.length) throw new Error("feature index out of bounds");
      this._pbf.pos = this._features[i];
      const end = this._pbf.readVarint() + this._pbf.pos;
      return new VectorTileFeature(this._pbf, end, this.extent, this._keys, this._values);
    }
  };
  function readValueMessage(pbf) {
    let value = null;
    const end = pbf.readVarint() + pbf.pos;
    while (pbf.pos < end) {
      const tag = pbf.readVarint();
      value = tag === 10 ? pbf.readString() : tag === 21 ? pbf.readFloat() : tag === 25 ? pbf.readDouble() : tag === 32 ? pbf.readVarint(true) : tag === 40 ? pbf.readVarint() : tag === 48 ? pbf.readSVarint() : tag === 56 ? pbf.readBoolean() : (pbf.skip(tag), null);
    }
    if (value == null) {
      throw new Error("unknown feature value");
    }
    return value;
  }
  var VectorTile = class {
    /**
     * @param {PbfReader} pbf
     * @param {number} [end]
     */
    constructor(pbf, end = pbf.length) {
      const layers = /* @__PURE__ */ Object.create(null);
      while (pbf.pos < end) {
        const tag = pbf.readVarint();
        if (tag === 26) {
          const layer = new VectorTileLayer(pbf, pbf.readVarint() + pbf.pos);
          if (layer.length) layers[layer.name] = layer;
        } else pbf.skip(tag);
      }
      this.layers = layers;
    }
  };

  // node_modules/pbf/index.js
  var SHIFT_LEFT_32 = (1 << 16) * (1 << 16);
  var SHIFT_RIGHT_32 = 1 / SHIFT_LEFT_32;
  var TEXT_DECODER_MIN_LENGTH = 12;
  var TEXT_DECODER_MIN_LENGTH_NON_ASCII = 32;
  var utf8TextDecoder = new TextDecoder();
  var PBF_VARINT = 0;
  var PBF_FIXED64 = 1;
  var PBF_BYTES = 2;
  var PBF_FIXED32 = 5;
  var PbfReader = class {
    /**
     * @param {Uint8Array | ArrayBuffer} buf
     */
    constructor(buf) {
      this.buf = ArrayBuffer.isView(buf) ? buf : new Uint8Array(buf);
      this.dataView = new DataView(this.buf.buffer, this.buf.byteOffset, this.buf.byteLength);
      this.pos = 0;
      this.type = 0;
      this._valueStart = -1;
      this.length = this.buf.length;
    }
    /**
     * @template T
     * @param {(tag: number, result: T, pbf: PbfReader) => void} readField
     * @param {T} result
     * @param {number} [end]
     */
    readFields(readField, result, end = this.length) {
      let field;
      while (field = this.nextField(end)) {
        readField(field, result, this);
      }
      return result;
    }
    /**
     * @template T
     * @param {(tag: number, result: T, pbf: PbfReader) => void} readField
     * @param {T} result
     */
    readMessage(readField, result) {
      return this.readFields(readField, result, this.readVarint() + this.pos);
    }
    readFixed32() {
      const val = this.dataView.getUint32(this.pos, true);
      this.pos += 4;
      return val;
    }
    readSFixed32() {
      const val = this.dataView.getInt32(this.pos, true);
      this.pos += 4;
      return val;
    }
    // 64-bit int handling is based on github.com/dpw/node-buffer-more-ints (MIT-licensed)
    readFixed64() {
      const val = this.dataView.getUint32(this.pos, true) + this.dataView.getUint32(this.pos + 4, true) * SHIFT_LEFT_32;
      this.pos += 8;
      return val;
    }
    readSFixed64() {
      const val = this.dataView.getUint32(this.pos, true) + this.dataView.getInt32(this.pos + 4, true) * SHIFT_LEFT_32;
      this.pos += 8;
      return val;
    }
    readFloat() {
      const val = this.dataView.getFloat32(this.pos, true);
      this.pos += 4;
      return val;
    }
    readDouble() {
      const val = this.dataView.getFloat64(this.pos, true);
      this.pos += 8;
      return val;
    }
    /**
     * @param {boolean} [isSigned]
     */
    readVarint(isSigned) {
      const buf = this.buf;
      const b0 = buf[this.pos++];
      if (b0 < 128) return b0;
      let val = b0 & 127, b;
      b = buf[this.pos++];
      val |= (b & 127) << 7;
      if (b < 128) return val;
      b = buf[this.pos++];
      val |= (b & 127) << 14;
      if (b < 128) return val;
      b = buf[this.pos++];
      val |= (b & 127) << 21;
      if (b < 128) return val;
      b = buf[this.pos];
      val |= (b & 15) << 28;
      return readVarintRemainder(val, isSigned, this);
    }
    readSVarint() {
      const num = this.readVarint();
      if (num < 4294967296) return num >>> 1 ^ -(num & 1);
      return num % 2 === 1 ? (num + 1) / -2 : num / 2;
    }
    readBoolean() {
      return Boolean(this.readVarint());
    }
    readString() {
      const end = this.readVarint() + this.pos;
      const pos = this.pos;
      this.pos = end;
      const len = end - pos;
      if (len >= (this.buf[pos] < 128 ? TEXT_DECODER_MIN_LENGTH : TEXT_DECODER_MIN_LENGTH_NON_ASCII)) {
        return utf8TextDecoder.decode(this.buf.subarray(pos, end));
      }
      return readUtf8(this.buf, pos, end);
    }
    readBytes() {
      const end = this.readVarint() + this.pos, buffer = this.buf.subarray(this.pos, end);
      this.pos = end;
      return buffer;
    }
    // verbose for performance reasons; doesn't affect gzipped size
    /**
     * @param {number[]} [arr]
     * @param {boolean} [isSigned]
     */
    readPackedVarint(arr = [], isSigned) {
      const end = this.readPackedEnd();
      const buf = this.buf;
      let pos = this.pos;
      while (pos < end) {
        const b0 = buf[pos];
        if (b0 < 128) {
          arr.push(b0);
          pos++;
          continue;
        }
        const b1 = buf[pos + 1];
        if (b1 < 128) {
          arr.push(b0 & 127 | b1 << 7);
          pos += 2;
          continue;
        }
        this.pos = pos;
        arr.push(this.readVarint(isSigned));
        pos = this.pos;
      }
      this.pos = pos;
      return arr;
    }
    /** @param {number[]} [arr] */
    readPackedSVarint(arr = []) {
      const end = this.readPackedEnd();
      while (this.pos < end) arr.push(this.readSVarint());
      return arr;
    }
    /** @param {boolean[]} [arr] */
    readPackedBoolean(arr = []) {
      const end = this.readPackedEnd();
      while (this.pos < end) arr.push(this.readBoolean());
      return arr;
    }
    /** @param {number[]} [arr] */
    readPackedFloat(arr = []) {
      const end = this.readPackedEnd();
      while (this.pos < end) arr.push(this.readFloat());
      return arr;
    }
    /** @param {number[]} [arr] */
    readPackedDouble(arr = []) {
      const end = this.readPackedEnd();
      while (this.pos < end) arr.push(this.readDouble());
      return arr;
    }
    /** @param {number[]} [arr] */
    readPackedFixed32(arr = []) {
      const end = this.readPackedEnd();
      while (this.pos < end) arr.push(this.readFixed32());
      return arr;
    }
    /** @param {number[]} [arr] */
    readPackedSFixed32(arr = []) {
      const end = this.readPackedEnd();
      while (this.pos < end) arr.push(this.readSFixed32());
      return arr;
    }
    /** @param {number[]} [arr] */
    readPackedFixed64(arr = []) {
      const end = this.readPackedEnd();
      while (this.pos < end) arr.push(this.readFixed64());
      return arr;
    }
    /** @param {number[]} [arr] */
    readPackedSFixed64(arr = []) {
      const end = this.readPackedEnd();
      while (this.pos < end) arr.push(this.readSFixed64());
      return arr;
    }
    readPackedEnd() {
      return this.type === PBF_BYTES ? this.readVarint() + this.pos : this.pos + 1;
    }
    /**
     * Advance to the next field. Returns the field number, or 0 at end-of-message.
     * @param {number} [end]
     */
    nextField(end = this.length) {
      if (this.pos === this._valueStart) this.skip(this.type);
      if (this.pos >= end) return 0;
      const tag = this.readVarint();
      this.type = tag & 7;
      this._valueStart = this.pos;
      return tag >>> 3;
    }
    /** @param {number} val */
    skip(val) {
      const type = val & 7;
      if (type === PBF_VARINT) while (this.buf[this.pos++] > 127) {
      }
      else if (type === PBF_BYTES) this.pos = this.readVarint() + this.pos;
      else if (type === PBF_FIXED32) this.pos += 4;
      else if (type === PBF_FIXED64) this.pos += 8;
      else throw new Error(`Unimplemented type: ${type}`);
    }
  };
  function readVarintRemainder(l, s, p) {
    const buf = p.buf;
    let h, b;
    b = buf[p.pos++];
    h = (b & 112) >> 4;
    if (b < 128) return toNum(l, h, s);
    b = buf[p.pos++];
    h |= (b & 127) << 3;
    if (b < 128) return toNum(l, h, s);
    b = buf[p.pos++];
    h |= (b & 127) << 10;
    if (b < 128) return toNum(l, h, s);
    b = buf[p.pos++];
    h |= (b & 127) << 17;
    if (b < 128) return toNum(l, h, s);
    b = buf[p.pos++];
    h |= (b & 127) << 24;
    if (b < 128) return toNum(l, h, s);
    b = buf[p.pos++];
    h |= (b & 1) << 31;
    if (b < 128) return toNum(l, h, s);
    throw new Error("Expected varint not more than 10 bytes");
  }
  function toNum(low, high, isSigned) {
    return isSigned ? high * 4294967296 + (low >>> 0) : (high >>> 0) * 4294967296 + (low >>> 0);
  }
  function readUtf8(buf, pos, end) {
    let str = "";
    for (let i = pos; i < end; i++) {
      let c = buf[i];
      if (c > 127) {
        const b1 = buf[i + 1] ^ 128;
        const b2 = buf[i + 2] ^ 128;
        if (c >= 194 && c < 224 && b1 < 64 && i + 1 < end) {
          c = (c & 31) << 6 | b1;
          i++;
        } else if ((c & 240) === 224 && b1 < 64 && b2 < 64 && i + 2 < end && (c = (c & 15) << 12 | b1 << 6 | b2) >= 2048 && (c < 55296 || c > 57343)) {
          i += 2;
        } else {
          return utf8TextDecoder.decode(buf.subarray(pos, end));
        }
      }
      str += String.fromCharCode(c);
    }
    return str;
  }

  // ../../../tmp/aud/audit.js
  var N = 16384;
  var ROAD = { motorway: 17, trunk: 14, primary: 12, secondary: 10, tertiary: 9, minor: 7, service: 4.5, track: 3, path: 2.4, rail: 4, transit: 3, busway: 7, raceway: 9 };
  var C = 400301736e-1;
  var EX = 1.35;
  var tj = fetch("https://tiles.openfreemap.org/planet").then((r) => r.json()).then((j) => j.tiles[0]);
  var TT = /* @__PURE__ */ new Map();
  var EE = /* @__PURE__ */ new Map();
  var net = (x, y) => {
    const k = x + "/" + y;
    if (!TT.has(k)) TT.set(k, (async () => {
      const r = await fetch((await tj).replace("{z}", 14).replace("{x}", x).replace("{y}", y)), b = await r.arrayBuffer(), a = [];
      if (!b.byteLength) return a;
      const l = new VectorTile(new PbfReader(new Uint8Array(b))).layers.transportation;
      if (!l) return a;
      const s = 4096 / l.extent;
      for (let i = 0; i < l.length; i++) {
        const f = l.feature(i);
        if (f.type !== 2) continue;
        const p = f.properties, g = f.loadGeometry().map((r2) => r2.map((q) => ({ x: q.x * s, y: q.y * s })));
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, L = 0;
        for (const r2 of g) r2.forEach((q, i2) => {
          x0 = Math.min(x0, q.x);
          x1 = Math.max(x1, q.x);
          y0 = Math.min(y0, q.y);
          y1 = Math.max(y1, q.y);
          if (i2) L += Math.hypot(q.x - r2[i2 - 1].x, q.y - r2[i2 - 1].y);
        });
        const o = { t: 2, p: { class: p.class, brunnel: p.brunnel, layer: p.layer }, g, x0, y0, x1, y1 };
        if (p.brunnel === "bridge" && !/path|track|pier/.test(p.class)) o.L = L;
        a.push(o);
      }
      return a;
    })());
    return TT.get(k);
  };
  var el = (x, y) => {
    const k = x + "/" + y;
    if (!EE.has(k)) EE.set(k, (async () => {
      const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/${x}/${y}.png`);
      if (!r.ok) return null;
      const im = await createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" }), c = new OffscreenCanvas(256, 256), g = c.getContext("2d");
      g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, 256, 256).data, h = new Float32Array(65536);
      for (let i = 0; i < 65536; i++) h[i] = Math.max(0, d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768);
      return h;
    })());
    return EE.get(k);
  };
  var height = async (X, Y) => {
    const ex = X >> 2, ey = Y >> 2, h = await el(ex, ey);
    if (!h) return null;
    return (mx, my) => {
      let u = (mx * 4096 - ex) * 256 - 0.5, v = (my * 4096 - ey) * 256 - 0.5;
      u = Math.max(0, Math.min(254.999, u));
      v = Math.max(0, Math.min(254.999, v));
      const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * 256 + i;
      return ((h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + 256] * (1 - a) + h[o + 257] * a) * b) * EX;
    };
  };
  var mod = (a) => (a % N + N) % N;
  window.auditAt = async (la, lo, rad = 1) => {
    const X = Math.floor((lo + 180) / 360 * N), r = la * Math.PI / 180, Y = Math.floor((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * N), mk = C * Math.cos(r) / N / 4096, P = /* @__PURE__ */ new Map();
    let ms = 0, big = 0;
    const plan = async (x, y) => {
      const t = performance.now(), own = await net(mod(x), y);
      await Promise.all([-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => net(mod(x + a), y + b))));
      let cpu = performance.now();
      const p = await planSpans({ mk, wide: (f) => ROAD[f.p.class] || 7, known: (c) => ROAD[c], load: (a, b) => net(mod(x + a), y + b), height: async (a, b) => {
        const H = await height(mod(x + a), y + b);
        return H && ((px, py) => H((x + px / 4096) / N, (y + py / 4096) / N));
      } });
      cpu = performance.now() - cpu;
      ms = Math.max(ms, cpu);
      for (const c of p.comps || []) if (c.t.size > big) big = c.t.size;
      return { own, p };
    };
    for (let b = -rad; b <= rad; b++) for (let a = -rad; a <= rad; a++) P.set(a + "," + b, await plan(X + a, Y + b));
    let br = 0, seams = 0, worst = 0, steep = 0, ste = 0, holes = 0, low = 0, dem = 0, joint = 0, piers = 0, wAt = null, jw = 0, sAt = "";
    const hs = /* @__PURE__ */ new Map();
    for (const k of P.keys()) {
      const [a, b] = k.split(",").map(Number);
      hs.set(k, await height(mod(X + a), Y + b) || (() => 0));
    }
    for (const [k, { own, p }] of P) {
      const [a, b] = k.split(",").map(Number);
      piers += p.piers().length;
      for (const d of p.dem || []) dem++;
      for (const f of own) {
        if (!f.L) continue;
        for (const g of f.g) for (const l of clip(g)) {
          let len = 0, S0 = 0;
          {
            let s = 0, m = 1e9;
            for (let i = 1; i < g.length; i++) {
              const A = g[i - 1], dx = g[i].x - A.x, dy = g[i].y - A.y, t2 = Math.max(0, Math.min(1, ((l[0].x - A.x) * dx + (l[0].y - A.y) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(A.x + dx * t2 - l[0].x, A.y + dy * t2 - l[0].y), w = Math.hypot(dx, dy);
              if (d < m - 0.01) {
                m = d;
                S0 = s + w * t2;
              }
              s += w;
            }
            S0 *= mk;
          }
          for (let i = 1; i < l.length; i++) len += Math.hypot(l[i].x - l[i - 1].x, l[i].y - l[i - 1].y) * mk;
          const t = p.top(f, g);
          if (!t) {
            if (len >= 16 && ROAD[f.p.class]) holes++;
            continue;
          }
          br++;
          let ph = null, SS = S0;
          for (let i = 1; i < l.length; i++) {
            const w = Math.hypot(l[i].x - l[i - 1].x, l[i].y - l[i - 1].y) * mk, n = Math.max(1, Math.ceil(w / 8));
            for (let q = 0; q <= n; q++) {
              const h = t(l[i - 1].x + (l[i].x - l[i - 1].x) * q / n, l[i - 1].y + (l[i].y - l[i - 1].y) * q / n, SS + w * q / n);
              if (ph !== null && q && w / n > 2) {
                const s = Math.abs(h - ph) / (w / n);
                if (s > 0.2) ste++;
                if (s > steep) {
                  steep = s;
                  const x = l[i - 1].x + (l[i].x - l[i - 1].x) * q / n, y = l[i - 1].y + (l[i].y - l[i - 1].y) * q / n, H2 = hs.get(k);
                  sAt = [f.p.class, k, Math.round(x), Math.round(y), "len " + Math.round(len), "h " + ph.toFixed(1) + ">" + h.toFixed(1), "gh " + H2((X + a + x / 4096) / N, (Y + b + y / 4096) / N).toFixed(1), (w / n).toFixed(1) + "m", p.why(f, g, x - (l[i].x - l[i - 1].x) / n, y - (l[i].y - l[i - 1].y) / n), "|", p.why(f, g, x, y)].join(" ");
                }
              }
              ph = h;
            }
            SS += w;
          }
          for (const [e, z] of [[l[0], 1], [l[l.length - 1], 0]]) {
            const sx = e.x < 0.02 ? -1 : e.x > 4095.98 ? 1 : 0, sy = e.y < 0.02 ? -1 : e.y > 4095.98 ? 1 : 0;
            if (!sx && !sy) continue;
            const o = P.get(a + sx + "," + (b + sy));
            if (!o) continue;
            const h = t(e.x, e.y), qx = e.x - sx * 4096, qy = e.y - sy * 4096;
            let best = null, m = 8;
            for (const f2 of o.own) if (f2.L && f2.p.class === f.p.class) for (const g2 of f2.g) for (const l2 of clip(g2)) for (const e2 of [l2[0], l2[l2.length - 1]]) {
              const d = Math.hypot(e2.x - qx, e2.y - qy);
              if (d < m) {
                m = d;
                best = [f2, g2, e2];
              }
            }
            if (!best) continue;
            const t2 = o.p.top(best[0], best[1]);
            if (!t2) continue;
            seams++;
            const df = Math.abs(t2(best[2].x, best[2].y) - h);
            if (df > worst) {
              worst = df;
              wAt = [f.p.class, a + "," + b, Math.round(h), Math.round(t2(best[2].x, best[2].y))].join(" ");
            }
            if (df > 0.6) low++;
          }
        }
      }
      const ends = /* @__PURE__ */ new Map();
      for (const f of own) if (f.L) for (const g of f.g) {
        const t = p.top(f, g);
        if (t) {
          for (const e of [g[0], g[g.length - 1]]) if (e.x > 1 && e.y > 1 && e.x < 4095 && e.y < 4095) ends.set(Math.round(e.x) + "," + Math.round(e.y), t(e.x, e.y));
        }
      }
      const H = await height(mod(X + a), Y + b);
      for (const f of own) if (!f.L && f.p.brunnel !== "tunnel" && ROAD[f.p.class] && f.p.class !== "path") for (const g of f.g) for (const e of [g[0], g[g.length - 1]]) {
        const h = ends.get(Math.round(e.x) + "," + Math.round(e.y));
        if (h === void 0 || !H) continue;
        const d = Math.abs(h - (H((X + a + e.x / 4096) / N, (Y + b + e.y / 4096) / N) + p.lift(f, e.x, e.y)));
        if (d > jw) jw = d;
        if (d > 0.6) joint++;
      }
    }
    return { br, holes, seams, seamWorst: +worst.toFixed(2), seamBad: low, at: worst > 0.6 ? wAt : void 0, steepest: +(steep * 100).toFixed(0), over20: ste, sAt, jointBad: joint, jointWorst: +jw.toFixed(1), dem, piers, squares: big, ms: Math.round(ms) };
  };
  window.planAt = async (la, lo) => {
    const X = Math.floor((lo + 180) / 360 * N), r = la * Math.PI / 180, Y = Math.floor((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * N), mk = C * Math.cos(r) / N / 4096, own = await net(mod(X), Y), H0 = await height(mod(X), Y);
    const p = await planSpans({ mk, wide: (f) => ROAD[f.p.class] || 7, known: (c) => ROAD[c], load: (a, b) => net(mod(X + a), Y + b), height: async (a, b) => {
      const H = await height(mod(X + a), Y + b);
      return H && ((px, py) => H((X + px / 4096) / N, (Y + py / 4096) / N));
    } });
    return { p, own, X, Y, mk, gh: (px, py) => H0((X + px / 4096) / N, (Y + py / 4096) / N) };
  };
})();
