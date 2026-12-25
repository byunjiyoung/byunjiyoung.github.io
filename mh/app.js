// 영종 진아레히 입체 집(12/26). plans.js를 읽어 직접 그린다. 필요할 때만 다시 그림(배터리 절약).
import * as T from './three.module.min.js';
import PLANS from './plans.js';
const K = .0115, H = 2.3, EYE = 1.5, R = 17, S = 4;   // 1점 길이(m, 짐작값), 천장, 눈높이, 몸 반지름(점), 길찾기 칸(점)
const $ = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const root = document.getElementById('mh');
const OPP = { n: 's', s: 'n', e: 'w', w: 'e' };

/* ---------- 화면 틀 ---------- */
root.innerHTML = '';
const bar = $('div', 'mh-bar'), stage = $('div', 'mh-stage'), foot = $('div', 'mh-foot');
root.append(bar, stage, foot);
const btn = (p, txt, fn, c = '') => { const b = $('button', c, txt); b.type = 'button'; b.onclick = fn; p.append(b); return b; };
const gT = $('div', 'mh-seg'), gM = $('div', 'mh-seg');
gT.setAttribute('role', 'group'); gT.setAttribute('aria-label', '타입 고르기'); gM.setAttribute('role', 'group'); gM.setAttribute('aria-label', '보는 방법');
bar.append(gT, gM);
const bT = {};
for (const n of ['A', 'B', 'C']) bT[n] = btn(gT, '84' + n, () => { if (st.type === n) return; st.type = n; st.room = 0; st.az = null; walk = null; build(); if (st.mode === 'in') goRoom(0); });
const bTop = btn(gM, '위에서 보기', () => setMode('top')), bIn = btn(gM, '안에서 보기', () => setMode('in'));
const labels = $('div', 'mh-labels'), hint = $('div', 'mh-hint'), fade = $('div', 'mh-fade'), map = $('canvas', 'mh-map'), tools = $('div', 'mh-tools'), here = $('div', 'mh-here');
map.setAttribute('aria-hidden', 'true');
const bBig = btn(tools, '크게', () => big(!root.classList.contains('big')));
const bPlus = btn(tools, '＋', () => zoom(.82)), bMinus = btn(tools, '－', () => zoom(1.22));
bPlus.setAttribute('aria-label', '가까이 보기'); bMinus.setAttribute('aria-label', '멀리 보기');
const chips = $('div', 'mh-chips'), opts = $('div', 'mh-opts'); chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', '방 고르기');
foot.append(chips, opts);
const bFurn = btn(opts, '', () => { st.furn = !st.furn; walk = null; build(); });
const bFlip = btn(opts, '', () => { st.flip = !st.flip; walk = null; st.x = PLANS[st.type].size[0] - st.x; st.yaw = -st.yaw; if (st.az != null) st.az = -st.az; st.tx = -st.tx; build(); });

const st = { type: 'A', mode: 'top', furn: true, flip: false, room: 0, az: null, el: 1.02, dist: 20, tx: 0, tz: 0, x: 0, y: 0, yaw: 0, pitch: 0, fov: 1 };
const hs = /84?([ABC])/i.exec(location.hash); if (hs) st.type = hs[1].toUpperCase();
const pick = s => { const h = /^#84([ABC])$/i.exec(s); if (h) { bT[h[1].toUpperCase()].click(); root.scrollIntoView({ block: 'start' }); } return h; };
addEventListener('hashchange', () => pick(location.hash));
addEventListener('click', e => { const a = e.target.closest?.('a[href^="#84"]'); if (a && pick(a.getAttribute('href'))) e.preventDefault(); });   // 쪽 안의 '84B 입체로 보기' 단추
let walk = null, last = 0, pend = 0;
const keys = new Set();
const dirty = () => { if (!pend) pend = requestAnimationFrame(draw); };
root.mh = { st, busy: () => !!(walk || pend) };

let gl;
try { gl = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' }); }
catch (e) { root.innerHTML = '<p class="mh-err">이 기기에서는 입체 화면이 열리지 않아요. 다른 휴대폰이나 컴퓨터에서 열어 주세요.</p>'; throw e; }
gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
const cv = gl.domElement; cv.tabIndex = 0; cv.setAttribute('role', 'img');
stage.append(cv, labels, map, here, hint, tools, fade);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .05, 120);
const hemi = new T.HemisphereLight(0xffffff, 0xcfc6b8, 2), sun = new T.DirectionalLight(0xfff3df, 1.6);
const fill = new T.DirectionalLight(0xffffff, .35), fill2 = new T.DirectionalLight(0xffffff, .2);
fill.position.set(5, 3, 2); fill2.position.set(-2, 1, -5);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 });
scene.add(hemi, sun, sun.target, fill, fill2);

/* ---------- 무늬(그림 파일 없이 직접 그림) ---------- */
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function tex(w, hh, mx, my, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = hh; paint(c.getContext('2d'), w, hh);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / mx, 1 / my); t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); return t;
}
const wood = tex(1024, 1024, 2.4, 1.44, (g, w, hh) => {
  const r = rng(7), row = hh / 12, len = w / 2;
  for (let i = 0; i < 12; i++) {
    const off = Math.floor(r() * len);
    for (let j = 0; j < 2; j++) {
      const l = 74 + r() * 7, x0 = off + j * len, two = [x0, x0 - w];
      g.fillStyle = `hsl(${33 + (l % 1) * 4},${20 + (l % 1) * 6}%,${l}%)`;
      for (const x of two) g.fillRect(x, i * row, len, row);
      g.save(); g.beginPath(); for (const x of two) g.rect(x, i * row, len, row); g.clip();
      for (let k = 0; k < 9; k++) {
        const y = i * row + r() * row, a = .04 + r() * .07, d = (r() - .5) * 10; g.strokeStyle = `rgba(105,80,52,${a})`; g.lineWidth = 1 + (k % 3) * .6;
        for (const x of two) { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len * .3, y + d, x + len * .6, y - d, x + len, y + d * .5); g.stroke(); }
      }
      g.restore(); g.fillStyle = 'rgba(80,60,40,.30)'; for (const x of two) g.fillRect(x, i * row, 1.5, row);
    }
    g.fillStyle = 'rgba(80,60,40,.26)'; g.fillRect(0, i * row, w, 1.5);
  }
});
const tiles = (seed, base, nx, ny, mx, my, line) => tex(512, 512, mx, my, (g, w, hh) => {
  const r = rng(seed), a = w / nx, b = hh / ny;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { g.fillStyle = `hsl(35,4%,${base + r() * 3}%)`; g.fillRect(i * a, j * b, a, b); }
  g.fillStyle = line; for (let i = 0; i < nx; i++) g.fillRect(i * a, 0, 2, hh); for (let j = 0; j < ny; j++) g.fillRect(0, j * b, w, 2);
});
const M = {
  solid: new T.MeshLambertMaterial({ vertexColors: true }),
  wood: new T.MeshLambertMaterial({ map: wood }),
  tile: new T.MeshLambertMaterial({ map: tiles(3, 66, 4, 4, 1.2, 1.2, 'rgba(255,255,255,.55)') }),
  wtile: new T.MeshLambertMaterial({ map: tiles(5, 84, 2, 4, 1.2, 1.2, 'rgba(120,115,108,.45)') }),
  glass: new T.MeshBasicMaterial({ color: 0xcfe6f2, transparent: true, opacity: .2, depthWrite: false }),
  ceil: new T.MeshLambertMaterial({ color: 0xfaf8f4 }),
  lamp: new T.MeshBasicMaterial({ color: 0xffffff }),
};
M.lid = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: T.DoubleSide });
const ground = new T.Mesh(new T.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: .16 }));
ground.position.y = -.02; ground.receiveShadow = true; scene.add(ground);
const sky = (() => {
  const g = new T.SphereGeometry(55, 24, 24), p = g.attributes.position, c = [], o = new T.Color();
  const a = new T.Color(0x9cc7ea), b = new T.Color(0xf2f6f7), d = new T.Color(0xc9cfc4);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 55; if (y > 0) o.lerpColors(b, a, Math.min(1, y * 1.8)); else o.lerpColors(b, d, Math.min(1, -y * 5)); c.push(o.r, o.g, o.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })); scene.add(m); return m;
})();
const PAPER = new T.Color(0xefeae0);

/* ---------- 상자 모으개: 상자를 한 덩어리로 합쳐 가볍게 ---------- */
const memo = {}, C = c => memo[c] || (memo[c] = new T.Color(c));
class Bag {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  v(x, y, z, a, b, c, col, k = 1) { this.p.push(x, y, z); this.n.push(a, b, c); this.c.push(col.r * k, col.g * k, col.b * k); this.u.push(a ? z : x, b ? z : y); }
  box(x0, y0, z0, x1, y1, z1, color, cap, low = 1) {   // cap = 윗면 색, low = 옆면 아래쪽 밝기
    const col = C(color), tc = cap == null ? col : C(cap);
    const f = (a, q, cc, k) => { for (const i of [0, 1, 2, 0, 2, 3]) this.v(...q[i], ...a, cc, q[i][1] === y0 ? k : 1); };
    f([1, 0, 0], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], col, low);
    f([-1, 0, 0], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], col, low);
    f([0, 0, 1], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], col, low);
    f([0, 0, -1], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], col, low);
    f([0, 1, 0], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], tc, 1);
    f([0, -1, 0], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], col, 1);
  }
  geo(g, m, color) {
    const col = C(color), q = g.toNonIndexed().applyMatrix4(m), p = q.attributes.position, n = q.attributes.normal;
    for (let i = 0; i < p.count; i++) this.v(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), col);
  }
  mesh(mat, cast = true, recv = true) {
    const g = new T.BufferGeometry(), a = (n, v, k) => g.setAttribute(n, new T.Float32BufferAttribute(v, k));
    a('position', this.p, 3); a('normal', this.n, 3); a('color', this.c, 3); a('uv', this.u, 2);
    const m = new T.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = recv; return m;
  }
}
const put = (x, y, z, sx, sy, sz) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion(), new T.Vector3(sx, sy, sz));

/* ---------- 평면 자료(좌우 바꾸기 포함) ---------- */
function getPlan(n, flip) {
  const p = PLANS[n], W = p.size[0]; if (!flip) return p;
  const r = a => [W - a[2], a[1], W - a[0], a[3], ...a.slice(4)], d = { e: 'w', w: 'e' };
  const it = a => { const o = [a[0], W - a[3], a[2], W - a[1], a[4]]; if (a[5]) o.push(d[a[5]] || a[5]); if (a.length > 6) o.push(...a.slice(6).map(v => 'ns'.includes(a[5]) ? W - v : v)); return o; };
  return {
    size: p.size, out: p.out.map(q => [W - q[0], q[1]]), walls: p.walls.map(r), wins: p.wins.map(r), tiles: p.tiles.map(r), fix: p.fix.map(it), furn: p.furn.map(it),
    doors: p.doors.map(a => { const o = r(a); if (a.length > 4) { o[4] = W - a[4]; o[6] = W - a[6]; } return o; }),
    rooms: p.rooms.map(a => [a[0], W - a[1], a[2], W - a[3], a[4]]),
  };
}
const inPoly = (x, y, q) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [a, b] = q[i], [d, e] = q[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const hit = (rs, x, y) => rs.some(b => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]);

/* ---------- 집 짓기 ---------- */
let P = null, house = null, solids = [], mask, GW, GH, lampG, ceilM;
const X = x => (x - P.size[0] / 2) * K, Z = y => (y - P.size[1] / 2) * K, PX = x => x / K + P.size[0] / 2, PY = z => z / K + P.size[1] / 2;
const WALL = 0xf0ece4, CAP = 0x5d6169, TRIM = 0xfbfaf7;
function flat(up) {   // 집 모양 바닥(up)·천장
  const p = P.out.map(q => new T.Vector2(X(q[0]), Z(q[1]))), g = new T.BufferGeometry(), pos = [], uv = [], nor = [], idx = [];
  for (const v of p) { pos.push(v.x, 0, v.y); uv.push(v.x, v.y); nor.push(0, up ? 1 : -1, 0); }
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(p, [])) {
    const s = (p[b].x - p[a].x) * (p[c].y - p[a].y) - (p[b].y - p[a].y) * (p[c].x - p[a].x);   // s>0이면 위에서 볼 때 뒤집힌 순서
    if (s > 0 === up) idx.push(a, c, b); else idx.push(a, b, c);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
function build() {
  P = getPlan(st.type, st.flip);
  if (house) { scene.remove(house); house.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.own) { o.material.map.dispose(); o.material.dispose(); } }); }
  house = new T.Group(); scene.add(house);
  const s = new Bag(), tl = new Bag(), wt = new Bag(), gs = new Bag(), block = [];
  const B = (r, y0, y1, c, cap, low) => s.box(X(r[0]), y0, Z(r[1]), X(r[2]), y1, Z(r[3]), c, cap, low);
  // 벽 + 걸레받이
  for (const w of P.walls) { const e = .008; B(w, 0, H, WALL, CAP, .9); s.box(X(w[0]) - e, 0, Z(w[1]) - e, X(w[2]) + e, .07, Z(w[3]) + e, TRIM); }
  // 창
  for (const w of P.wins) {
    const [l, t, r, b, sill] = w, top = sill < .3 ? 2.2 : 2.1, hz = r - l > b - t, F = .045;
    B(w, 0, sill, WALL, TRIM, .9); B(w, top, H, WALL, CAP);
    const a0 = hz ? X(l) : Z(t), a1 = hz ? X(r) : Z(b), m = hz ? Z((t + b) / 2) : X((l + r) / 2), n = a1 - a0 > 2.6 ? 3 : a1 - a0 > .5 ? 2 : 1;
    const beam = (p0, p1, y0, y1, d, bag, c) => hz ? bag.box(p0, y0, m - d, p1, y1, m + d, c) : bag.box(m - d, y0, p0, m + d, y1, p1, c);
    beam(a0, a1, sill, sill + F, .05, s, TRIM); beam(a0, a1, top - F, top, .05, s, TRIM);
    for (let i = 0; i <= n; i++) { const q = clamp(a0 + (a1 - a0) * i / n, a0 + F / 2, a1 - F / 2); beam(q - F / 2, q + F / 2, sill, top, .05, s, TRIM); }
    beam(a0, a1, sill, top, .004, gs, 0xffffff);
  }
  // 문
  for (const d of P.doors) {
    const [l, t, r, b, hx, hy, ex, ey] = d, hz = r - l > b - t, DH = 2.08, J = .03, o = .01;
    B(d, DH, H, WALL, CAP);
    if (hz) { s.box(X(l), 0, Z(t) - o, X(l) + J, DH, Z(b) + o, TRIM); s.box(X(r) - J, 0, Z(t) - o, X(r), DH, Z(b) + o, TRIM); s.box(X(l), DH - J, Z(t) - o, X(r), DH, Z(b) + o, TRIM); }
    else { s.box(X(l) - o, 0, Z(t), X(r) + o, DH, Z(t) + J, TRIM); s.box(X(l) - o, 0, Z(b) - J, X(r) + o, DH, Z(b), TRIM); s.box(X(l) - o, DH - J, Z(t), X(r) + o, DH, Z(b), TRIM); }
    if (d.length < 5) continue;
    if (!inPoly(ex, ey, P.out)) {   // 현관문은 닫아 둠
      const c = 0x57504a, m = hz ? Z((t + b) / 2) : X((l + r) / 2);
      if (hz) { s.box(X(l) + J, 0, m - .03, X(r) - J, DH - J, m + .03, c); s.box(X(r) - .17, .95, m - .07, X(r) - .13, 1.2, m + .07, 0x222222); }
      else { s.box(m - .03, 0, Z(t) + J, m + .03, DH - J, Z(b) - J, c); s.box(m - .07, .95, Z(b) - .17, m + .07, 1.2, Z(b) - .13, 0x222222); }
      block.push([l, t, r, b]); continue;
    }
    // 방문은 직각으로 활짝 열어 둠
    const L = (hz ? r - l : b - t) * K - 2 * J, D = 0xe9e4da, th = .035, dir = Math.sign(hz ? ey - hy : ex - hx), low = hz ? Math.abs(hx - l) < Math.abs(hx - r) : Math.abs(hy - t) < Math.abs(hy - b);
    const f0 = hz ? Z(dir > 0 ? b : t) : X(dir > 0 ? r : l), c0 = hz ? (low ? X(l) + J : X(r) - J - th) : (low ? Z(t) + J : Z(b) - J - th), a = Math.min(f0, f0 + dir * L), z = Math.max(f0, f0 + dir * L), q = f0 + dir * (L - .07);
    const slab = (p0, p1, y0, y1, w0, w1, c) => hz ? s.box(w0, y0, p0, w1, y1, p1, c) : s.box(p0, y0, w0, p1, y1, w1, c);
    slab(a, z, .01, DH - J, c0, c0 + th, D); slab(q - .055, q + .055, 1, 1.025, c0 - .045, c0 + th + .045, 0x8d8d8d);
  }
  // 타일 바닥 + 욕실 벽 타일
  const wet = P.fix.filter(f => ['toilet', 'basin', 'tub', 'showerhead'].includes(f[0]));
  for (const r of P.tiles) {
    tl.box(X(r[0]), -.01, Z(r[1]), X(r[2]), .004, Z(r[3]), 0xffffff);
    if (!wet.some(f => { const x = (f[1] + f[3]) / 2, y = (f[2] + f[4]) / 2; return x > r[0] && x < r[2] && y > r[1] && y < r[3]; })) continue;
    for (const [hz, c, a, b, sg] of [[1, r[1], r[0], r[2], -1], [1, r[3], r[0], r[2], 1], [0, r[0], r[1], r[3], -1], [0, r[2], r[1], r[3], 1]]) {
      let q0 = null; const e = .006;
      for (let q = a; q <= b + 1; q++) {
        const on = q <= b && hit(P.walls, hz ? q : c + sg * 5, hz ? c + sg * 5 : q);
        if (on && q0 === null) q0 = q;
        if (!on && q0 !== null) { const q1 = q - 1; if (q1 - q0 > 3) { if (hz) wt.box(X(q0), 0, Z(c) - e, X(q1), H, Z(c) + e, 0xffffff); else wt.box(X(c) - e, 0, Z(q0), X(c) + e, H, Z(q1), 0xffffff); } q0 = null; }
      }
    }
  }
  for (const f of [...P.fix, ...(st.furn ? P.furn : [])]) item(s, gs, f);
  const fl = new T.Mesh(flat(true), M.wood); fl.receiveShadow = true;
  ceilM = new T.Mesh(flat(false), M.ceil); ceilM.position.y = H; // 햇빛 가리개는 천장보다 6cm 위에 따로 둠(벽 위쪽에 빛이 새는 줄 방지)
  const lid = new T.Mesh(flat(false), M.lid); lid.castShadow = true; ceilM.add(lid); lid.position.y = .06;
  lampG = new T.Group();
  for (const r of P.rooms) { const x = (r[1] + r[3]) / 2, y = (r[2] + r[4]) / 2; if (hit(P.walls, x, y)) continue; const m = new T.Mesh(new T.CylinderGeometry(.17, .17, .03, 28), M.lamp); m.position.set(X(x), H - .015, Z(y)); lampG.add(m); }
  const glass = gs.mesh(M.glass, false, false); glass.renderOrder = 3;
  solids = [fl, s.mesh(M.solid), tl.mesh(M.tile, false), wt.mesh(M.wtile, false)];
  house.add(...solids, ceilM, lampG, contact(), glass);
  makeMask(block); chipsUp(); labelsUp(); mapUp(); modeUp();
  if (st.mode === 'in') { if (!can(st.x, st.y)) { const c = near(st.x, st.y); st.x = c % GW * S; st.y = (c / GW | 0) * S; } dirty(); }
}
// 벽·가구 둘레 바닥에 은은한 그늘
function contact() {
  const q = .7, W = P.size[0], HH = P.size[1], c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W * q; c.height = HH * q; g.scale(q, q);
  const shade = (rs, a, bl) => { g.shadowColor = g.fillStyle = `rgba(40,28,16,${a})`; g.shadowBlur = bl; for (const r of rs) g.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); };
  const thin = ['shelf', 'shelfb', 'table', 'stool', 'desk', 'basin', 'toilet', 'showerhead'], all = [...P.fix, ...(st.furn ? P.furn : [])].filter(f => f[0] !== 'rug' && f[0] !== 'glass');
  shade([...P.walls, ...P.wins], .8, 15);
  shade(all.filter(f => !thin.includes(f[0])).map(f => f.slice(1, 5)), .7, 12); shade(all.filter(f => thin.includes(f[0])).map(f => f.slice(1, 5)), .22, 10);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(new T.PlaneGeometry(W * K, HH * K).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: t, transparent: true, opacity: .55, depthWrite: false }));
  m.position.y = .012; m.userData.own = 1; m.renderOrder = 1; return m;
}

/* ---------- 붙박이·예시 가구 ---------- */
const PAL = { A: { cab: 0xe8e4db, tall: 0x675d53, line: 0x2f2a25, top: 0xd8d4cc, isl: 0xd8d4cc }, C: { cab: 0xe9e7e2, tall: 0xe4e1da, line: 0x9a958c, top: 0x4a4a4c, isl: 0x4f4e50 } }; PAL.B = PAL.A;
function item(s, gs, f) {
  const [k, l, t, r, b, d0, a1, a2] = f, pal = PAL[st.type], dir = k === 'bed' ? OPP[d0] : d0 || 's', ns = 'ns'.includes(dir), U = (ns ? r - l : b - t) * K, V = (ns ? b - t : r - l) * K;
  // u = 옆으로, v = 뒤(벽)에서 앞으로, 단위 m
  const at = (u, v) => ns ? [X(l) + u, dir === 's' ? Z(t) + v : Z(b) - v] : [dir === 'e' ? X(l) + v : X(r) - v, Z(t) + u];
  const q = (u0, u1, v0, v1, y0, y1, c, cap) => { const [x0, z0] = at(u0, v0), [x1, z1] = at(u1, v1); s.box(Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1), c, cap); };
  const cy = (u, v, ru, rv, y0, y1, c, rb = 1) => { const [x, z] = at(u, v); s.geo(new T.CylinderGeometry(1, rb, 1, 26), put(x, (y0 + y1) / 2, z, ns ? ru : rv, y1 - y0, ns ? rv : ru), c); };
  const lines = (u0, u1, v, y0, y1, c, w) => { const n = Math.max(1, Math.round((u1 - u0) / w)); for (let i = 1; i < n; i++) { const u = u0 + (u1 - u0) * i / n; q(u - .003, u + .003, v, v + .002, y0, y1, c); } };
  const abs = v => (ns ? v - l : v - t) * K;
  const noWin = () => {   // 뒤쪽에 창이 있는 구간 빼기
    let seg = [[0, U]];
    for (const w of P.wins) {
      const touch = ns ? Math.abs(dir === 's' ? w[3] - t : w[1] - b) < 8 && w[2] > l && w[0] < r : Math.abs(dir === 'e' ? w[2] - l : w[0] - r) < 8 && w[3] > t && w[1] < b; if (!touch) continue;
      const a = abs(ns ? w[0] : w[1]) - .04, z = abs(ns ? w[2] : w[3]) + .04; seg = seg.flatMap(([p, e]) => z <= p || a >= e ? [[p, e]] : [[p, a], [z, e]].filter(x => x[1] - x[0] > .12));
    } return seg;
  };
  const STEEL = 0xb4b8bb, GAP = 0x9a948a;
  switch (k) {
    case 'counter': {
      q(.02, U - .02, 0, V - .06, 0, .1, 0x55504a); q(0, U, 0, V - .02, .1, .84, pal.cab); lines(0, U, V - .02, .12, .79, GAP, .5); q(0, U, V - .02, V - .018, .795, .8, GAP); q(0, U, 0, V, .84, .88, pal.top);
      for (const [a, z] of noWin()) { q(a, z, 0, .012, .88, 1.5, 0xe3dfd7); q(a, z, 0, .33, 1.5, 2.22, pal.cab); lines(a, z, .33, 1.52, 2.2, GAP, .45); q(a, z, 0, .32, 2.22, H, WALL); }
      const u = abs(a1), h = abs(a2);
      q(u - .36, u + .36, V * .2, V * .82, .88, .888, 0xb9bcbf); q(u - .32, u + .32, V * .28, V * .76, .888, .8895, 0x6f7375); cy(u, V * .14, .014, .014, .88, 1.16, STEEL); q(u - .012, u + .012, V * .14, V * .42, 1.14, 1.16, STEEL);
      q(h - .29, h + .29, V * .16, V * .86, .88, .888, 0x17181a); for (const [m, n] of [[-.14, .5], [.14, .34], [.14, .68]]) cy(h + m, V * n, .08, .08, .888, .8895, 0x45484d); break;
    }
    case 'island': q(.02, U - .02, .02, V - .02, 0, .84, pal.cab); q(0, U, 0, V, .84, .9, pal.isl); break;
    case 'tall': q(0, U, 0, V - .06, 0, .06, 0x3d3a36); q(0, U, 0, V - .02, .06, 2.22, pal.tall); q(0, U, 0, V - .03, 2.22, H, WALL); lines(0, U, V - .02, .08, 2.2, pal.line, .55); break;
    case 'deco': q(0, U, 0, V - .03, 0, .06, 0x3d3a36); q(0, U, 0, V, .06, .85, pal.tall); lines(0, U, V, .08, .83, pal.line, .5); q(0, U, 0, .02, .85, 1.5, 0xcfc9bf); q(0, U, 0, V, 1.5, 2.22, pal.tall); lines(0, U, V, 1.52, 2.2, pal.line, .5); q(0, U, 0, V - .01, 2.22, H, WALL); break;
    case 'shoe': q(0, U, 0, .02, 0, .22, 0xc9c4ba); q(0, U, 0, V, .22, 2.22, 0xe6e3dc); lines(0, U, V, .24, 2.2, GAP, .42); q(0, U, 0, V - .01, 2.22, H, WALL); break;
    case 'shelf': case 'shelfb': {
      const bk = k === 'shelfb', top = bk ? 1.75 : 2, c = bk ? 0xc9ad87 : 0xf4f2ed, n = bk ? 5 : 4, lv = i => .08 + (top - .1) * i / n;
      for (let i = 0; i <= n; i++) q(0, U, 0, V, lv(i), lv(i) + .02, c);
      for (const u of [0, U - .02]) for (const v of [0, V - .02]) q(u, u + .02, v, v + .02, 0, top, c);
      if (bk) {
        const g = rng(t), cs = [0x34507a, 0xc2a15f, 0xe8e2d5, 0x8a6f5a, 0x5e7a6b, 0xb9c3cf], lx = U > V, len = lx ? U : V, dep = lx ? V : U;
        for (let i = 0; i < n; i++) for (let p = .04, e = len * (.45 + g() * .4); p < e;) { const w = .02 + g() * .025, hh = .19 + g() * .08, y = lv(i) + .02, cc = cs[Math.floor(g() * 6)]; if (lx) q(p, p + w, .03, dep - .04, y, y + hh, cc); else q(.03, dep - .04, p, p + w, y, y + hh, cc); p += w + .002; }
      } break;
    }
    case 'toilet': q(U / 2 - .19, U / 2 + .19, 0, .17, .36, .8, 0xffffff); q(U / 2 - .2, U / 2 + .2, 0, .18, .8, .83, 0xffffff); q(U / 2 - .11, U / 2 + .11, .02, V * .75, 0, .3, 0xf4f4f4); cy(U / 2, V * .6, .19, V * .4, .2, .4, 0xffffff, .65); cy(U / 2, V * .6, .195, V * .41, .4, .43, 0xf6f6f6); break;
    case 'basin': q(0, U, 0, V - .04, .5, .78, 0xd9d0c2); q(0, U, 0, V, .78, .86, 0xffffff); cy(U / 2, V * .56, Math.min(.2, U * .4), V * .3, .861, .864, 0xd3d8da); cy(U / 2, V * .16, .014, .014, .86, 1, STEEL); q(U / 2 - .012, U / 2 + .012, V * .16, V * .42, .985, 1, STEEL); q(0, U, .008, .025, 1.1, 1.95, 0xbfd0d6); break;
    case 'tub': { const e = .07, y = .5; q(0, U, 0, e, 0, y, 0xffffff); q(0, U, V - e, V, 0, y, 0xffffff); q(0, e, e, V - e, 0, y, 0xffffff); q(U - e, U, e, V - e, 0, y, 0xffffff); q(e, U - e, e, V - e, 0, .12, 0xeef3f4); break; }
    case 'glass': gs.box(X(l), .02, Z(t), X(r), 2, Z(b), 0xffffff); s.box(X(l), 2, Z(t), X(r), 2.02, Z(b), STEEL); s.box(X(l), 0, Z(t), X(r), .02, Z(b), STEEL); break;
    case 'showerhead': {
      const mx = (l + r) / 2, my = (t + b) / 2, W = P.walls, [px, py, dx, dy] = hit(W, mx, t - 5) ? [mx, t + 3, 0, 1] : hit(W, r + 5, my) ? [r - 3, my, -1, 0] : hit(W, l - 5, my) ? [l + 3, my, 1, 0] : [mx, b - 3, 0, -1], x = X(px), z = Z(py), x2 = x + dx * .22, z2 = z + dy * .22;
      s.geo(new T.CylinderGeometry(.011, .011, 1.1, 12), put(x, 1.51, z, 1, 1, 1), STEEL); s.box(Math.min(x, x2) - .01, 2.05, Math.min(z, z2) - .01, Math.max(x, x2) + .01, 2.07, Math.max(z, z2) + .01, STEEL);
      s.geo(new T.CylinderGeometry(.1, .1, .015, 24), put(x2, 2.04, z2, 1, 1, 1), STEEL); s.box(x - .06, .96, z - .04, x + .06, 1.01, z + .04, STEEL); break;
    }
    case 'sofa': {
      const c = 0xb7b0a5, c2 = 0xc6c0b6; q(.03, U - .03, .03, V - .05, 0, .08, 0x5a4a3a); q(0, U, 0, V, .08, .3, c); q(0, U, 0, .2, .3, .8, c); q(0, .17, .2, V, .3, .58, c); q(U - .17, U, .2, V, .3, .58, c);
      for (let i = 0, w = (U - .34) / 3; i < 3; i++) { q(.17 + i * w + .006, .17 + (i + 1) * w - .006, .2, V - .01, .3, .43, c2); q(.17 + i * w + .02, .17 + (i + 1) * w - .02, .2, .32, .43, .76, c2); }
      q(.22, .6, .32, .44, .43, .76, 0x34507a); q(U - .6, U - .22, .32, .44, .43, .76, 0xc2a15f); break;
    }
    case 'tv': q(.05, U - .05, .03, V - .05, 0, .1, 0x3d3329); q(0, U, 0, V, .1, .4, 0xb8976f); lines(0, U, V, .12, .38, 0x7c6345, .6); q(U / 2 - .72, U / 2 + .72, .02, .06, .72, 1.54, 0x101113); q(U / 2 - .705, U / 2 + .705, .06, .061, .735, 1.525, 0x1f2730); break;
    case 'rug': q(0, U, 0, V, .004, .018, 0xe3ddd0); q(.08, U - .08, .08, V - .08, .018, .021, 0xcfc6b6); break;
    case 'table': for (const u of [.05, U - .09]) for (const v of [.05, V - .09]) q(u, u + .04, v, v + .04, .02, .36, 0x5a4a3a); q(0, U, 0, V, .36, .4, 0xb8976f); q(U * .3, U * .55, V * .35, V * .6, .4, .42, 0xf2eee6); break;
    case 'bed': {
      q(0, U, 0, .07, 0, 1, 0x9b8468); q(0, U, .07, V, .08, .26, 0x9b8468); q(.02, U - .02, .07, V - .02, .26, .5, 0xfaf8f4); q(-.005, U + .005, V * .34, V + .005, .3, .54, 0x8fa3b8); q(-.006, U + .006, V * .34, V * .42, .54, .555, 0xe9edf1);
      const n = U > 1.45 ? 2 : 1, p = U / n; for (let i = 0; i < n; i++) q(p * (i + .12), p * (i + .88), .12, .5, .5, .62, 0xffffff); break;
    }
    case 'desk': {
      const lx = U > V, u = U * (lx ? .2 : .5), v = V * (lx ? .5 : .2); q(0, U, 0, V, .7, .73, 0xc9ad87);
      if (lx) { q(.01, .04, .02, V - .02, 0, .7, 0xf0ece4); q(U - .04, U - .01, .02, V - .02, 0, .7, 0xf0ece4); } else { q(.02, U - .02, .01, .04, 0, .7, 0xf0ece4); q(.02, U - .02, V - .04, V - .01, 0, .7, 0xf0ece4); }
      cy(u, v, .06, .06, .73, .75, 0x34507a); cy(u, v, .008, .008, .75, 1.02, 0x34507a); cy(u, v, .055, .055, 1, 1.13, 0xf3e7c8, 1.7); break;
    }
    case 'stool': cy(U / 2, V / 2, U * .42, V * .42, 0, .02, 0x4a4a4a); cy(U / 2, V / 2, .02, .02, .02, .62, 0x4a4a4a); cy(U / 2, V / 2, U * .5, V * .5, .62, .67, 0xb8976f); break;
  }
}

/* ---------- 걸을 수 있는 자리·길 찾기 ---------- */
const id = (x, y) => clamp(Math.round(y / S), 0, GH - 1) * GW + clamp(Math.round(x / S), 0, GW - 1);
function makeMask(block) {
  GW = Math.ceil(P.size[0] / S) + 1; GH = Math.ceil(P.size[1] / S) + 1;
  const m = new Uint8Array(GW * GH).fill(1), its = [...P.fix.filter(f => f[0] !== 'showerhead' && f[0] !== 'glass'), ...(st.furn ? P.furn.filter(f => f[0] !== 'rug') : [])].map(f => f.slice(1, 5));
  for (const b of [...P.walls, ...P.wins, ...block, ...its]) for (let j = Math.max(0, Math.floor((b[1] - R) / S) + 1); j * S < b[3] + R && j < GH; j++) for (let i = Math.max(0, Math.floor((b[0] - R) / S) + 1); i * S < b[2] + R && i < GW; i++) m[j * GW + i] = 0;
  const r = P.rooms.find(a => a[0] === '현관'), q = [near(r[1], r[2], m)]; mask = new Uint8Array(GW * GH); mask[q[0]] = 1;   // 현관에서 걸어서 닿는 곳만
  while (q.length) { const c = q.pop(); for (const d of [1, -1, GW, -GW]) { const n = c + d; if (n >= 0 && n < m.length && m[n] && !mask[n]) { mask[n] = 1; q.push(n); } } }
}
function near(x, y, m = mask) { const c = id(x, y); if (m[c]) return c; let best = 0, bd = 1e9; for (let i = 0; i < m.length; i++) if (m[i]) { const d = (i % GW * S - x) ** 2 + ((i / GW | 0) * S - y) ** 2; if (d < bd) { bd = d; best = i; } } return best; }
const can = (x, y) => x >= 0 && y >= 0 && x <= P.size[0] && y <= P.size[1] && mask[id(x, y)] === 1;
const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (let i = 0; i <= n; i++) if (!can(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
function route(ax, ay, bx, by) {
  const a = near(ax, ay), b = near(bx, by), from = new Int32Array(mask.length).fill(-1), q = [b]; from[b] = b;
  for (let h = 0; h < q.length && from[a] < 0; h++) { const c = q[h]; for (const d of [1, -1, GW, -GW]) { const n = c + d; if (mask[n] && from[n] < 0) { from[n] = c; q.push(n); } } }
  if (from[a] < 0) return [];
  const p = []; for (let c = a; ; c = from[c]) { p.push([c % GW * S, (c / GW | 0) * S]); if (c === b) break; }
  const o = []; for (let i = 0; i < p.length - 1;) { let j = p.length - 1; while (j > i + 1 && !clear(p[i], p[j])) j--; o.push(p[j]); i = j; } return o;
}
Object.assign(root.mh, { can: (x, y) => can(x, y), route, plan: () => P });

/* ---------- 단추·이름표 ---------- */
let tags = [];
const press = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
function chipsUp() {
  chips.innerHTML = ''; P.rooms.forEach((r, i) => btn(chips, r[0], () => goRoom(i))); for (const n in bT) press(bT[n], n === st.type);
  bFurn.textContent = st.furn ? '예시 가구 빼기' : '예시 가구 넣기'; bFlip.textContent = st.flip ? '좌우 원래대로' : '좌우 바꿔 보기'; press(bFlip, st.flip);
}
function chipOn() { [...chips.children].forEach((b, i) => { const on = st.mode === 'in' && i === st.room; press(b, on); if (on) chips.scrollTo({ left: b.offsetLeft - chips.clientWidth / 2 + b.offsetWidth / 2 }); }); }
function labelsUp() { labels.innerHTML = ''; tags = P.rooms.map((r, i) => { const b = btn(labels, r[0], () => goRoom(i)); b.tabIndex = -1; return [b, b.offsetWidth, b.offsetHeight, new T.Vector3(X((r[1] + r[3]) / 2), .9, Z((r[2] + r[4]) / 2))]; }); }
function modeUp() {
  const t = st.mode === 'top'; root.dataset.mode = st.mode; press(bTop, t); press(bIn, !t);
  ceilM.visible = lampG.visible = sky.visible = !t; ground.visible = t; scene.background = t ? PAPER : null; labels.hidden = !t; map.hidden = here.hidden = t;
  if (t) { sun.position.set(-7, 15, 7); sun.intensity = 1.7; hemi.intensity = 2.05; }
  else { const m = st.flip ? -1 : 1; sun.position.set(...(st.type === 'C' ? [-13 * m, 9, 5] : [-5 * m, 9, 13])); sun.intensity = 2.2; hemi.intensity = 2.75; }
  hemi.groundColor.set(t ? 0xcfc6b8 : 0xf3eee6); gl.shadowMap.needsUpdate = true; cam.near = t ? 1 : .05;
  if (t && st.az == null) fit(true);
  chipOn(); cv.setAttribute('aria-label', `영종 진아레히 84${st.type} 입체 집, ${t ? '위에서 보기' : '안에서 보기'}`); dirty();
}
let hintT; const say = t => { hint.textContent = t; hint.classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => hint.classList.remove('on'), 5000); };
const HT = '끌면 돌아가고, 방 이름을 누르면 들어가요', HI = '끌면 둘러보고, 바닥을 누르면 걸어가요';
function setMode(m) { if (m === st.mode) return; if (m === 'in') return goRoom(st.room); clearTimeout(goT); fade.classList.remove('on'); walk = null; st.mode = m; if (st.az == null) fit(true); else fit(false); modeUp(); say(HT); }
let goT;
function goRoom(i) {
  const was = st.mode; walk = null; st.room = i; fade.classList.add('on'); clearTimeout(goT);
  goT = setTimeout(() => {
    const r = P.rooms[i], c = near(r[1], r[2]); st.mode = 'in'; st.x = c % GW * S; st.y = (c / GW | 0) * S; st.yaw = Math.atan2(-(r[3] - st.x), -(r[4] - st.y)); st.pitch = /욕실|수납|팬트리|드레스|다용도/.test(r[0]) ? -.4 : -.12; st.fov = 1;
    modeUp(); fade.classList.remove('on'); if (was !== 'in') say(HI);
  }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 180);
}
function big(on) { root.classList.toggle('big', on); document.documentElement.classList.toggle('mh-lock', on); bBig.textContent = on ? '닫기' : '크게'; bBig.setAttribute('aria-pressed', on); }
addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('big')) big(false); });

/* ---------- 카메라 ---------- */
let w = 1, hgt = 1;
function setTop() { const c = Math.cos(st.el); cam.position.set(st.tx + st.dist * c * Math.sin(st.az), st.dist * Math.sin(st.el), st.tz + st.dist * c * Math.cos(st.az)); cam.lookAt(st.tx, .6, st.tz); }
function fit(first) {   // 집 전체가 화면에 들어오게
  if (first) { st.el = 1.02; st.az = w / hgt < .85 ? (st.flip ? -1 : 1) * Math.PI / 2 : 0; }
  st.tx = st.tz = 0; cam.fov = 38; cam.aspect = w / hgt; cam.updateProjectionMatrix();
  const a = P.size[0] * K / 2, b = P.size[1] * K / 2, v = new T.Vector3();
  for (st.dist = 8; st.dist < 60; st.dist += .5) { setTop(); cam.updateMatrixWorld(); if ([[a, b], [a, -b], [-a, b], [-a, -b]].every(([x, z]) => [0, H].every(y => { v.set(x, y, z).project(cam); return Math.abs(v.x) < .96 && Math.abs(v.y) < .94; }))) break; }
  dirty();
}
function zoom(k) { if (st.mode === 'top') st.dist = clamp(st.dist * k, 4, 60); else st.fov = clamp(st.fov * (k < 1 ? .88 : 1.14), .5, 1.25); dirty(); }
let shape = 0;
function size() {
  const r = stage.getBoundingClientRect(); if (!r.width || !r.height) return; w = r.width; hgt = r.height;
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(w, hgt, false);
  const s = w / hgt < .85 ? 1 : 2; if (P && st.mode === 'top') fit(s !== shape); else if (s !== shape) st.az = null; shape = s; dirty();
}
new ResizeObserver(size).observe(stage);

function stepBy(dx, dy) { if (can(st.x + dx, st.y + dy)) { st.x += dx; st.y += dy; } else if (can(st.x + dx, st.y)) st.x += dx; else if (can(st.x, st.y + dy)) st.y += dy; }
function draw(now) {
  pend = 0; const dt = clamp((now - last) / 1000, .001, .05); last = now; let more = false;
  if (st.mode === 'in') {
    if (walk) {
      let go = walk.v * dt;
      while (go > 0 && walk.p.length) {
        const [a, b] = walk.p[0], d = Math.hypot(a - st.x, b - st.y); if (d <= go) { st.x = a; st.y = b; walk.p.shift(); go -= d; continue; }
        st.x += (a - st.x) / d * go; st.y += (b - st.y) / d * go; go = 0;
        if (d > 40) { let q = Math.atan2(-(a - st.x), -(b - st.y)) - st.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); st.yaw += q * Math.min(1, dt * 5); }
      }
      if (!walk.p.length) walk = null; else more = true; roomNow();
    }
    if (keys.size) { const f = (keys.has('u') - keys.has('d')) * 150 * dt; st.yaw += (keys.has('l') - keys.has('r')) * 1.6 * dt; if (f) { walk = null; stepBy(-Math.sin(st.yaw) * f, -Math.cos(st.yaw) * f); roomNow(); } more = true; }
    const asp = w / hgt; cam.fov = clamp(2 * Math.atan(Math.tan(39 * Math.PI / 180) / asp) * 180 / Math.PI, 50, 82) * st.fov; cam.aspect = asp; cam.updateProjectionMatrix();
    cam.position.set(X(st.x), EYE, Z(st.y)); cam.rotation.set(st.pitch, st.yaw, 0, 'YXZ'); drawMap();
  } else {
    if (keys.size) { st.az += (keys.has('r') - keys.has('l')) * 1.4 * dt; st.el = clamp(st.el + (keys.has('u') - keys.has('d')) * dt, .45, 1.55); more = true; }
    cam.fov = 38; cam.aspect = w / hgt; cam.updateProjectionMatrix(); setTop();
  }
  gl.render(scene, cam);
  if (st.mode === 'top') placeTags();
  if (more) dirty();
}
// 방 이름표 자리: 겹치면 서로 밀어내고, 화면 밖으로 안 나가게
function placeTags() {
  if (tags[0] && !tags[0][1]) for (const t of tags) { t[1] = t[0].offsetWidth; t[2] = t[0].offsetHeight; }
  const v = new T.Vector3(), q = tags.map(([b, bw, bh, p]) => { v.copy(p).project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * hgt, bw / 2 + 1, bh / 2 + 1]; });
  for (let n = 0; n < 12; n++) for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) {
    const a = q[i], b = q[j], ox = a[2] + b[2] - Math.abs(a[0] - b[0]), oy = a[3] + b[3] - Math.abs(a[1] - b[1]); if (ox <= 0 || oy <= 0) continue;
    const k = oy <= ox ? 1 : 0, m = (k ? oy : ox) / 2 + .5, d = a[k] < b[k] ? 1 : -1; a[k] -= m * d; b[k] += m * d;
  }
  tags.forEach(([b], i) => { b.style.transform = `translate(${q[i][0].toFixed(1)}px,${q[i][1].toFixed(1)}px) translate(-50%,-50%)`; });
}
// 지금 어느 방인지: 벽에 안 막히고 가장 가까운 방 자리
function roomNow() {
  let k = -1, bd = 1e9;
  P.rooms.forEach((r, i) => { for (const [x, y] of [[r[1], r[2]], [(r[1] + r[3]) / 2, (r[2] + r[4]) / 2]]) { const d = Math.hypot(x - st.x, y - st.y); if (d >= bd) continue; const n = Math.ceil(d / 4) || 1; let ok = true; for (let j = 0; j <= n && ok; j++) ok = !hit(P.walls, st.x + (x - st.x) * j / n, st.y + (y - st.y) * j / n); if (ok) { bd = d; k = i; } } });
  if (k >= 0 && k !== st.room) { st.room = k; chipOn(); }
}

/* ---------- 작은 지도 ---------- */
let mapBase, mapQ;
function mapUp() {
  const q = mapQ = 260 / Math.max(...P.size); mapBase = document.createElement('canvas'); mapBase.width = map.width = Math.round(P.size[0] * q); mapBase.height = map.height = Math.round(P.size[1] * q);
  const g = mapBase.getContext('2d'); g.scale(q, q); g.beginPath(); P.out.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.fillStyle = '#fbf8f1'; g.fill();
  for (const [c, rs] of [['#3a4152', P.walls], ['#8fb9d6', P.wins]]) { g.fillStyle = c; for (const r of rs) g.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); }
}
function drawMap() {
  const g = map.getContext('2d'), x = st.x * mapQ, y = st.y * mapQ, a = -Math.PI / 2 - st.yaw; g.clearRect(0, 0, map.width, map.height); g.drawImage(mapBase, 0, 0);
  g.fillStyle = 'rgba(194,161,95,.5)'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 46, a - .6, a + .6); g.fill(); g.fillStyle = '#c0392b'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill();
  here.textContent = `84${st.type} ${P.rooms[st.room][0]}`;
}

/* ---------- 손가락·마우스·자판 ---------- */
const pt = new Map(); let moved = 0, pinch = 0, mid = null;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); moved = pt.size === 1 ? 0 : 99; pinch = 0; });
cv.addEventListener('pointermove', e => {
  const o = pt.get(e.pointerId); if (!o) return;
  const dx = e.clientX - o[0], dy = e.clientY - o[1]; pt.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
  if (pt.size === 2) {
    const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (pinch) { const k = pinch / d; if (st.mode === 'top') { st.dist = clamp(st.dist * k, 4, 60); pan(m[0] - mid[0], m[1] - mid[1]); } else st.fov = clamp(st.fov * k, .5, 1.25); }
    pinch = d; mid = m;
  } else if (st.mode === 'top') { if (e.buttons === 2 || e.shiftKey) pan(dx, dy); else { st.az -= dx * .006; st.el = clamp(st.el + dy * .005, .45, 1.55); } }
  else if (moved > 5) { const k = cam.fov / hgt * Math.PI / 180 * 1.15; st.yaw += dx * k; st.pitch = clamp(st.pitch + dy * k, -1.1, 1.1); }
  dirty();
});
function pan(dx, dy) { const k = st.dist * .69 / hgt, c = Math.cos(st.az), s = Math.sin(st.az); st.tx = clamp(st.tx - (dx * c + dy * s) * k, -9, 9); st.tz = clamp(st.tz + (dx * s - dy * c) * k, -7, 7); }
const lift = e => { const one = pt.size === 1 && pt.has(e.pointerId); pt.delete(e.pointerId); pinch = 0; if (one && moved < 8 && e.type === 'pointerup' && st.mode === 'in') tap(e); };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { if (document.activeElement !== cv && !root.classList.contains('big')) return; e.preventDefault(); zoom(e.deltaY > 0 ? 1.08 : .92); }, { passive: false });
const ray = new T.Raycaster();
function tap(e) {
  const r = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam);
  const o = ray.intersectObjects(solids, false)[0]; if (!o) return;
  const x = PX(o.point.x), y = PY(o.point.z); let to = null;
  // 벽 너머로 새지 않게: 누른 곳에서 내 쪽으로 물러나며 설 수 있는 첫 자리
  for (let i = 0; i <= 60 && !to; i++) { const a = x + (st.x - x) * i / 60, b = y + (st.y - y) * i / 60; if (can(a, b)) to = [a, b]; }
  if (!to) return; const p = route(st.x, st.y, ...to); if (!p.length) return;
  let L = 0, a = [st.x, st.y]; for (const q of p) { L += Math.hypot(q[0] - a[0], q[1] - a[1]); a = q; }
  walk = { p, v: Math.max(170, L / 2.6) }; last = performance.now(); dirty();
}
const KEY = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r' };
cv.addEventListener('keydown', e => { const k = KEY[e.key]; if (k) { e.preventDefault(); if (!keys.size) last = performance.now(); keys.add(k); dirty(); } else if (e.key === '+' || e.key === '=') zoom(.9); else if (e.key === '-') zoom(1.1); });
cv.addEventListener('keyup', e => keys.delete(KEY[e.key])); cv.addEventListener('blur', () => keys.clear());
cv.addEventListener('webglcontextrestored', () => { gl.shadowMap.needsUpdate = true; dirty(); });

size(); build(); say(HT); root.classList.add('ready');
