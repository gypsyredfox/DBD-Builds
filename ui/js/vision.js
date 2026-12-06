// Visão do DBD Builds: reconhece perks, add-ons, itens, oferendas e killers numa imagem (print do jogo,
// da tela de loadout, do placar, de sites ou um ícone recortado). Roda 100% no programa, sem internet.
//
// Como funciona
// 1. Candidatos: procura os fundos coloridos de raridade (roxo, verde, amarelo, vermelho, marrom, iridescente),
//    fecha os buracos do desenho e acha cada losango/quadrado; também agrupa desenhos claros (ícones sem fundo)
//    e testa a imagem inteira (ícone recortado).
// 2. Assinatura: o desenho dos ícones do jogo é claro sobre fundo colorido; a assinatura é o "branco" de cada
//    pixel (menor canal RGB), amostrado por imagem integral em 48x48 e comparado só dentro do losango (perks)
//    ou do quadrado (o resto). Isso ignora a cor de raridade, as marcas de nível (III) e os números de fichas.
// 3. Busca: cada candidato é varrido em posição e escala (grosso em 24x24 contra todos os ícones, fino em
//    48x48 contra os 30 melhores) e o resultado é a correlação normalizada (1 = idêntico).
// 4. Consistência: a mesma perk não aparece duas vezes num loadout; perks de um mesmo print são do mesmo lado.
const N = 48, NC = (globalThis.__VFLAGS || {}).nc ? globalThis.__VFLAGS.nc : 16;
const VF = () => globalThis.__VFLAGS || {}; // só para testes
const BANDS = [["roxo", 115, 162], ["verde", 36, 85], ["amarelo", 20, 36], ["iridescente", 85, 105], ["vermelho", 162, 181], ["vermelho", 0, 4], ["marrom", 4, 20]];
const isBand = (src) => src !== "inteira" && src !== "claro" && src !== "fraco";

function shapeMask(n, shape) {
  const idx = [], c = (n - 1) / 2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = Math.abs(x - c), dy = Math.abs(y - c);
    if (shape === "d" ? dx + dy <= n * 0.47 : Math.max(dx, dy) <= n * 0.46) idx.push(y * n + x);
  }
  return Int32Array.from(idx);
}
const MASK = { d: { [N]: shapeMask(N, "d"), [NC]: shapeMask(NC, "d") }, s: { [N]: shapeMask(N, "s"), [NC]: shapeMask(NC, "s") } };

// mapa de "branco" (menor canal, multiplicado pelo alfa) + imagem integral
function whiteMap(data, w, h) {
  const m = new Float32Array(w * h);
  for (let i = 0, j = 0; i < m.length; i++, j += 4) {
    const r = data[j], g = data[j + 1], b = data[j + 2], a = data[j + 3];
    m[i] = (r < g ? (r < b ? r : b) : g < b ? g : b) * a / 65025;
  }
  return m;
}
function alphaMap(data, w, h) {
  const m = new Float32Array(w * h);
  for (let i = 0, j = 3; i < m.length; i++, j += 4) m[i] = data[j] / 255;
  return m;
}
function integral(m, w, h) {
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) { row += m[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row; }
  }
  return { I, w, h };
}
// amostra o quadrado (x0, y0, lado s) em n x n células pela média de cada célula (fora da imagem: borda repetida)
function sample(G, x0, y0, s, n) {
  const { I, w, h } = G, W1 = w + 1, out = new Float32Array(n * n), st = s / n;
  for (let j = 0; j < n; j++) {
    let ya = Math.floor(y0 + j * st), yb = Math.floor(y0 + (j + 1) * st);
    if (yb <= ya) yb = ya + 1;
    ya = ya < 0 ? 0 : ya > h - 1 ? h - 1 : ya; yb = yb < 1 ? 1 : yb > h ? h : yb; if (yb <= ya) yb = ya + 1;
    for (let i = 0; i < n; i++) {
      let xa = Math.floor(x0 + i * st), xb = Math.floor(x0 + (i + 1) * st);
      if (xb <= xa) xb = xa + 1;
      xa = xa < 0 ? 0 : xa > w - 1 ? w - 1 : xa; xb = xb < 1 ? 1 : xb > w ? w : xb; if (xb <= xa) xb = xa + 1;
      out[j * n + i] = (I[yb * W1 + xb] - I[ya * W1 + xb] - I[yb * W1 + xa] + I[ya * W1 + xa]) / ((xb - xa) * (yb - ya));
    }
  }
  return out;
}
function feat(v, mask) {
  const f = new Float32Array(mask.length);
  let m = 0;
  for (let i = 0; i < mask.length; i++) { f[i] = v[mask[i]]; m += f[i]; }
  m /= mask.length;
  let n = 0;
  for (let i = 0; i < f.length; i++) { f[i] -= m; n += f[i] * f[i]; }
  n = Math.sqrt(n);
  if (n > 1e-6) for (let i = 0; i < f.length; i++) f[i] /= n;
  return f;
}
const dot = (M, k, d, f) => { let s = 0; const o = k * d; for (let i = 0; i < d; i++) s += M[o + i] * f[i]; return s; };

function loadImage(src) {
  return new Promise((res, rej) => { const im = new Image(); im.decoding = "async"; im.onload = () => res(im); im.onerror = () => rej(new Error("imagem")); im.src = src; });
}
function pixels(im, maxDim) {
  const k = maxDim ? Math.min(1, maxDim / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height)) : 1;
  const w = Math.max(1, Math.round((im.naturalWidth || im.width) * k)), h = Math.max(1, Math.round((im.naturalHeight || im.height) * k));
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  cx.imageSmoothingQuality = "high";
  cx.drawImage(im, 0, 0, w, h);
  return { data: cx.getImageData(0, 0, w, h).data, w, h, k };
}

/* ── cache dos ícones (IndexedDB) ── */
const DBN = "dbdb-vision", STORE = "idx";
function idb() { return new Promise((res, rej) => { const r = indexedDB.open(DBN, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbGet(key) { try { const db = await idb(); return await new Promise((res) => { const t = db.transaction(STORE).objectStore(STORE).get(key); t.onsuccess = () => res(t.result); t.onerror = () => res(null); }); } catch { return null; } }
async function idbPut(key, val) { try { const db = await idb(); await new Promise((res) => { const t = db.transaction(STORE, "readwrite"); t.objectStore(STORE).clear(); t.objectStore(STORE).put(val, key); t.oncomplete = res; t.onerror = res; }); } catch { /* sem cache: recalcula na próxima vez */ } }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

/* ── componentes conexos de uma máscara ── */
function components(mask, w, h) {
  const lab = new Int32Array(w * h), out = [], q = new Int32Array(w * h);
  let id = 0;
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p] || lab[p]) continue;
    id++; let qh = 0, qt = 0; q[qt++] = p; lab[p] = id;
    let x0 = w, y0 = h, x1 = 0, y1 = 0, area = 0;
    while (qh < qt) {
      const c = q[qh++], x = c % w, y = (c - x) / w; area++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && mask[c - 1] && !lab[c - 1]) { lab[c - 1] = id; q[qt++] = c - 1; }
      if (x < w - 1 && mask[c + 1] && !lab[c + 1]) { lab[c + 1] = id; q[qt++] = c + 1; }
      if (y > 0 && mask[c - w] && !lab[c - w]) { lab[c - w] = id; q[qt++] = c - w; }
      if (y < h - 1 && mask[c + w] && !lab[c + w]) { lab[c + w] = id; q[qt++] = c + w; }
    }
    out.push({ x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, area, id });
  }
  out.lab = lab;
  return out;
}
function morph(m, w, h, r, dilate) {
  const o = new Uint8Array(m.length), t = new Uint8Array(m.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { // horizontal
    let v = dilate ? 0 : 1;
    for (let k = -r; k <= r; k++) { const xx = x + k; const s = xx < 0 || xx >= w ? (dilate ? 0 : 1) : m[y * w + xx]; if (dilate ? s : !s) { v = dilate ? 1 : 0; break; } }
    t[y * w + x] = v;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { // vertical
    let v = dilate ? 0 : 1;
    for (let k = -r; k <= r; k++) { const yy = y + k; const s = yy < 0 || yy >= h ? (dilate ? 0 : 1) : t[yy * w + x]; if (dilate ? s : !s) { v = dilate ? 1 : 0; break; } }
    o[y * w + x] = v;
  }
  return o;
}
function fillHoles(m, w, h) {
  const seen = new Uint8Array(m.length), q = new Int32Array(m.length); let qh = 0, qt = 0;
  const push = (p) => { if (!m[p] && !seen[p]) { seen[p] = 1; q[qt++] = p; } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (qh < qt) { const c = q[qh++], x = c % w; if (x > 0) push(c - 1); if (x < w - 1) push(c + 1); if (c >= w) push(c - w); if (c < m.length - w) push(c + w); }
  const o = new Uint8Array(m.length);
  for (let p = 0; p < m.length; p++) o[p] = m[p] || !seen[p] ? 1 : 0;
  return o;
}

function distL1(m, w, h) {
  const d = new Int32Array(w * h), INF = 1 << 20;
  for (let i = 0; i < d.length; i++) d[i] = m[i] ? INF : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!d[i]) continue;
    const a = x > 0 ? d[i - 1] + 1 : 1, b = y > 0 ? d[i - w] + 1 : 1; d[i] = Math.min(d[i], a, b);
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x; if (!d[i]) continue;
    const a = x < w - 1 ? d[i + 1] + 1 : 1, b = y < h - 1 ? d[i + w] + 1 : 1; d[i] = Math.min(d[i], a, b);
  }
  return d;
}
function dtPeaks(m, w, h, minR) {
  const d = distL1(m, w, h), pk = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, v = d[i];
    if (v < minR) continue;
    if (v >= d[i - 1] && v >= d[i + 1] && v >= d[i - w] && v >= d[i + w] && v >= d[i - w - 1] && v >= d[i - w + 1] && v >= d[i + w - 1] && v >= d[i + w + 1]) pk.push([x, y, v]);
  }
  pk.sort((a, b) => b[2] - a[2]);
  const out = [];
  for (const p of pk) {
    if (out.some((q) => Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])) < Math.max(q[2], p[2]) * 0.9)) continue;
    out.push(p);
    if (out.length >= 60) break;
  }
  return out;
}
// candidatos em coordenadas da imagem de detecção (escala k da original)
function findCandidates(P) {
  const { data, w, h } = P, n = w * h;
  const H = new Uint8Array(n), S = new Uint8Array(n), V = new Uint8Array(n), Wt = new Uint8Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const r = data[j], g = data[j + 1], b = data[j + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let hh = 0;
    if (d) hh = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    H[i] = Math.round(hh * 30); S[i] = mx ? Math.round(d * 255 / mx) : 0; V[i] = mx; Wt[i] = mn > 165 && d < 70 ? 1 : 0;
  }
  const minSide = Math.max(8, Math.min(w, h) * 0.02), cands = [];
  const cornerOf = (c, m) => {
    if (!m) return null;
    let n = 0, on = 0;
    const st = Math.max(1, Math.floor(Math.min(c.w, c.h) / 24));
    for (let y = c.y; y < c.y + c.h; y += st) for (let x = c.x; x < c.x + c.w; x += st) {
      const u = Math.abs((x - c.x) / c.w * 2 - 1) + Math.abs((y - c.y) / c.h * 2 - 1);
      if (u > 1.25) { n++; if (m[Math.round(y) * w + Math.round(x)]) on++; }
    }
    return n ? on / n : null;
  };
  const keep = (c, src, m) => {
    if (c.w < minSide || c.h < minSide) return;
    if (c.w > w * 0.92 && c.h > h * 0.92) return;
    const ar = c.w / c.h, fill = c.area / (c.w * c.h);
    if (ar >= 0.5 && ar <= 2) cands.push({ ...c, src, fill, corner: cornerOf(c, m) });
    if (ar > 1.6 || ar < 0.62) {
      const cell = Math.min(c.w, c.h), nx = Math.max(1, Math.round(c.w / cell)), ny = Math.max(1, Math.round(c.h / cell));
      if (nx * ny > 1 && nx * ny <= 16) {
        const cw = c.w / nx, ch = c.h / ny;
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const cc = { x: Math.round(c.x + i * cw), y: Math.round(c.y + j * ch), w: Math.round(cw), h: Math.round(ch) }; cands.push({ ...cc, area: cw * ch * fill, src, fill, corner: cornerOf(cc, m) }); }
      }
    }
  };
  for (const [name, a, b] of BANDS) {
    let m = new Uint8Array(n), cnt = 0;
    for (let i = 0; i < n; i++) if (H[i] >= a && H[i] < b && S[i] > 35 && V[i] > 24) { m[i] = 1; cnt++; }
    if (cnt < minSide * minSide * 0.3) continue;
    m = morph(morph(m, w, h, 1, false), w, h, 1, true); // abre
    m = morph(morph(m, w, h, 1, true), w, h, 1, false); // fecha
    m = fillHoles(m, w, h);
    for (const c of components(m, w, h)) keep(c, name, m);
    // picos da distância: um candidato por losango/quadrado, mesmo quando encostam nos vizinhos
    const mc = fillHoles(morph(morph(m, w, h, 3, true), w, h, 3, false), w, h); // fecha os traços do desenho que encostam na borda
    const comps = components(mc, w, h), byId = new Map(comps.map((c) => [c.id, c])), per = new Map();
    for (const c of comps) { const k0 = cands.length; keep(c, name, mc); for (let i = k0; i < cands.length; i++) cands[i].closed = true; }
    const peaks = (VF().noDt ? [] : dtPeaks(mc, w, h, Math.ceil(minSide / 2))).filter(([x, y, r]) => {
      const cp = byId.get(comps.lab[y * w + x]);
      if (!cp || Math.max(cp.w, cp.h) < minSide * 2.2 || r < Math.max(cp.w, cp.h) / 5.5) return false;
      per.set(cp.id, (per.get(cp.id) || 0) + 1);
      return true;
    });
    const used = new Map();
    for (const [x, y, r] of peaks) {
      const id = comps.lab[y * w + x];
      if ((per.get(id) || 0) < 2 || (used.get(id) || 0) >= 6) continue;
      used.set(id, (used.get(id) || 0) + 1);
      const c = { x: x - r, y: y - r, w: 2 * r + 1, h: 2 * r + 1 };
      if (c.w > w * 0.92 && c.h > h * 0.92) continue;
      let on = 0, n = 0;
      for (let yy = c.y; yy < c.y + c.h; yy += 2) for (let xx = c.x; xx < c.x + c.w; xx += 2) if (xx >= 0 && yy >= 0 && xx < w && yy < h) { n++; if (m[yy * w + xx]) on++; }
      cands.push({ ...c, area: on * 4, src: name, fill: n ? on / n : 0.7, corner: cornerOf(c, m), dt: true });
    }
  }
  // desenhos claros sem fundo de raridade (sites, ícones recortados): agrupa os traços
  {
    const r = Math.max(2, Math.round(Math.min(w, h) * 0.012));
    const m = fillHoles(morph(Wt, w, h, r, true), w, h);
    for (const c of components(m, w, h)) if (c.area > c.w * c.h * 0.25) keep({ ...c, x: c.x + r, y: c.y + r, w: c.w - 2 * r, h: c.h - 2 * r, area: c.area }, "claro");
  }
  // perks do HUD em recarga ficam cinza e escuras: o desenho continua mais claro que o fundo, só que apagado
  {
    const Wd = new Uint8Array(n);
    for (let i = 0, j = 0; i < n; i++, j += 4) { const r0 = data[j], g0 = data[j + 1], b0 = data[j + 2], mx = Math.max(r0, g0, b0), mn = Math.min(r0, g0, b0); Wd[i] = mn > 62 && mx < 200 && mx - mn < 55 ? 1 : 0; }
    const r = Math.max(2, Math.round(Math.min(w, h) * 0.01));
    const m = fillHoles(morph(Wd, w, h, r, true), w, h);
    for (const c of components(m, w, h)) if (c.area > c.w * c.h * 0.3) keep({ ...c, x: c.x + r, y: c.y + r, w: c.w - 2 * r, h: c.h - 2 * r, area: c.area }, "fraco");
  }
  const big = (p, q) => q.w * q.h - p.w * p.h;
  const band = cands.filter((c) => c.src !== "claro" && !c.dt && !c.closed).sort(big).slice(0, 40);
  const closed = cands.filter((c) => c.closed).sort(big).slice(0, 16);
  const dt = cands.filter((c) => c.dt).sort(big).slice(0, 16);
  const claro = cands.filter((c) => c.src === "claro").sort(big).slice(0, 16);
  const fraco = cands.filter((c) => c.src === "fraco").sort(big).slice(0, 12);
  return [...band, ...closed, ...dt, ...claro, ...fraco];
}

// conta traços verticais claros e curtos perto do canto superior esquerdo do losango (marca de nível I, II ou III)
function readPips(P, box) {
  const { data, w, h } = P, k = P.k;
  const [x0, y0, x1, y1] = box, s = x1 - x0;
  const rx0 = Math.round(x0 + s * 0.1), rx1 = Math.round(x0 + s * 0.42), ry0 = Math.round(y0 + s * 0.08), ry1 = Math.round(y0 + s * 0.4);
  if (rx1 - rx0 < 6 || ry1 - ry0 < 6) return 0;
  const col = [];
  for (let x = rx0; x < rx1; x++) {
    let run = 0, best = 0;
    for (let y = ry0; y < ry1; y++) {
      if (x < 0 || y < 0 || x >= w || y >= h) { run = 0; continue; }
      const j = (y * w + x) * 4, mn = Math.min(data[j], data[j + 1], data[j + 2]);
      if (mn > 175) { run++; if (run > best) best = run; } else run = 0;
    }
    col.push(best >= (ry1 - ry0) * 0.28 && best <= (ry1 - ry0) * 0.8);
  }
  let groups = 0;
  for (let i = 0; i < col.length; i++) if (col[i] && !col[i - 1]) groups++;
  return groups >= 1 && groups <= 3 ? groups : 0;
}

/* ── exemplos ensinados pelo usuário ("não, essa é a X"): ficam neste computador e entram no índice ── */
const LDB = "dbdb-vision-learn";
function ldb() { return new Promise((res, rej) => { const r = indexedDB.open(LDB, 1); r.onupgradeneeded = () => r.result.createObjectStore("ex", { autoIncrement: true }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function learnedAll() { try { const db = await ldb(); return await new Promise((res) => { const t = db.transaction("ex").objectStore("ex").getAll(); t.onsuccess = () => res(t.result || []); t.onerror = () => res([]); }); } catch { return []; } }
async function learnedPut(v) { try { const db = await ldb(); await new Promise((res) => { const t = db.transaction("ex", "readwrite"); t.objectStore("ex").add(v); t.oncomplete = res; t.onerror = res; }); } catch { /* sem armazenamento: vale só nesta sessão */ } }

export function createVision({ sets, IMG = (p) => p }) {
  let index = null, building = null;

  async function ensureIndex(onProgress) {
    if (index) return index;
    if (building) return building;
    building = (async () => {
      const all = [];
      for (const s of sets()) for (const e of s.list) if (e && e.img) all.push({ kind: s.kind, e, shape: s.kind === "perks" ? "d" : "s" });
      const key = "v3:" + NC + ":" + hashStr(all.map((x) => x.kind + "|" + x.e.name + "|" + x.e.img.length + "|" + x.e.img.slice(-40)).join("\n"));
      const groups = { d: { refs: [], C: null, F: null, A: null }, s: { refs: [], C: null, F: null, A: null } };
      const cached = await idbGet(key);
      if (cached && cached.d && cached.s && cached.d.A) {
        for (const g of ["d", "s"]) {
          const by = new Map(all.filter((x) => x.shape === g).map((x) => [x.kind + "|" + x.e.name, x]));
          groups[g].refs = cached[g].names.map((k) => by.get(k)).filter(Boolean);
          if (groups[g].refs.length !== cached[g].names.length) { groups[g].refs = []; break; }
          groups[g].C = new Float32Array(cached[g].C); groups[g].F = new Float32Array(cached[g].F); groups[g].A = new Float32Array(cached[g].A);
        }
        if (groups.d.refs.length + groups.s.refs.length === all.length) return (index = groups); // os ensinados entram depois
      }
      const acc = { d: { refs: [], C: [], F: [], A: [] }, s: { refs: [], C: [], F: [], A: [] } };
      let done = 0;
      const one = async (x) => {
        try {
          const im = await loadImage(IMG(x.e.img));
          const P = pixels(im);
          const G = integral(whiteMap(P.data, P.w, P.h), P.w, P.h);
          const s = Math.max(P.w, P.h), ox = (P.w - s) / 2, oy = (P.h - s) / 2;
          const g = acc[x.shape];
          g.refs.push(x); g.C.push(feat(sample(G, ox, oy, s, NC), MASK[x.shape][NC])); g.F.push(feat(sample(G, ox, oy, s, N), MASK[x.shape][N]));
          const GA = integral(alphaMap(P.data, P.w, P.h), P.w, P.h), av = sample(GA, ox, oy, s, N), mk = MASK[x.shape][N];
          g.A.push(Float32Array.from(mk, (i) => av[i]));
        } catch { /* ícone que não carrega (remoto sem permissão): fica fora do reconhecimento */ }
        done++;
        if (onProgress && done % 40 === 0) onProgress(done, all.length);
      };
      for (let i = 0; i < all.length; i += 24) await Promise.all(all.slice(i, i + 24).map(one));
      const pack = (arr, d) => { const M = new Float32Array(arr.length * d); arr.forEach((f, k) => M.set(f, k * d)); return M; };
      const save = {};
      for (const g of ["d", "s"]) {
        groups[g].refs = acc[g].refs;
        groups[g].C = pack(acc[g].C, MASK[g][NC].length); groups[g].F = pack(acc[g].F, MASK[g][N].length); groups[g].A = pack(acc[g].A, MASK[g][N].length);
        save[g] = { names: acc[g].refs.map((x) => x.kind + "|" + x.e.name), C: groups[g].C.buffer, F: groups[g].F.buffer, A: groups[g].A.buffer };
      }
      idbPut(key, save);
      return (index = groups);
    })();
    building = building.then(async (g) => { await addLearned(g); return g; });
    try { return await building; } finally { building = null; }
  }

  const findEnt = (kind, name) => { for (const st of sets()) if (st.kind === kind) return st.list.find((e) => e && e.name === name) || null; return null; };
  function appendRef(g, ref, C, F, A) {
    const cat = (M, f) => { const o = new Float32Array(M.length + f.length); o.set(M); o.set(f, M.length); return o; };
    g.refs.push(ref); g.C = cat(g.C, C); g.F = cat(g.F, F); g.A = cat(g.A, A);
  }
  async function addLearned(groups) {
    for (const x of await learnedAll()) {
      const e = findEnt(x.kind, x.name); if (!e) continue;
      appendRef(groups[x.shape], { kind: x.kind, e, shape: x.shape, learned: true }, new Float32Array(x.C), new Float32Array(x.F), new Float32Array(x.A));
    }
  }
  // ensina: a região box (coordenadas da imagem original) é o ícone kind/name
  async function learn(im, box, kind, name) {
    const idx = await ensureIndex();
    const e = findEnt(kind, name); if (!e) return false;
    const shape = kind === "perks" ? "d" : "s";
    const P = pixels(im, 2400), k = P.k;
    const G = integral(whiteMap(P.data, P.w, P.h), P.w, P.h);
    let [x0, y0, x1, y1] = box.map((v) => v * k);
    if (shape === "d") { const c0 = (x0 + x1) / 2, c1 = (y0 + y1) / 2, r = (x1 - x0) / 2 * 1.2; [x0, y0, x1, y1] = [c0 - r, c1 - r, c0 + r, c1 + r]; }
    const sd = Math.max(x1 - x0, y1 - y0);
    const C = feat(sample(G, x0, y0, sd, NC), MASK[shape][NC]), F = feat(sample(G, x0, y0, sd, N), MASK[shape][N]);
    const raw = sample(G, x0, y0, sd, N), mk = MASK[shape][N];
    let mx = 0; for (const i of mk) if (raw[i] > mx) mx = raw[i];
    const A = Float32Array.from(mk, (i) => (raw[i] > mx * 0.55 ? 1 : 0));
    appendRef(idx[shape], { kind, e, shape, learned: true }, C, F, A);
    await learnedPut({ kind, name, shape, C: C.buffer, F: F.buffer, A: A.buffer, t: Date.now() });
    return true;
  }

  // varre um candidato (centro cx, cy e lado s em pixels da imagem original) contra um grupo de ícones
  function searchGroup(G, grp, shape, centers, s, scales) {
    const mC = MASK[shape][NC], mF = MASK[shape][N], dC = mC.length, dF = mF.length, nR = grp.refs.length;
    if (!nR) return [];
    const best = new Float32Array(nR).fill(-2), geo = new Array(nR);
    for (const [cx0, cy0] of centers) for (const sc of scales) for (const dx of [-0.08, 0, 0.08]) for (const dy of [-0.08, 0, 0.08]) {
      const side = s * sc, x0 = cx0 + dx * s - side / 2, y0 = cy0 + dy * s - side / 2;
      const f = feat(sample(G, x0, y0, side, NC), mC);
      for (let k = 0; k < nR; k++) { const v = dot(grp.C, k, dC, f); if (v > best[k]) { best[k] = v; geo[k] = [x0, y0, side]; } }
    }
    const top = [...best.keys()].sort((a, b) => best[b] - best[a]).slice(0, 30);
    // refinamento fino em 48x48 em volta das melhores geometrias
    const seeds = [];
    for (const k of top.slice(0, 6)) if (!seeds.some((g) => Math.abs(g[0] - geo[k][0]) < 1 && Math.abs(g[1] - geo[k][1]) < 1 && Math.abs(g[2] - geo[k][2]) < 1)) seeds.push(geo[k]);
    const fine = new Map(top.map((k) => [k, { score: -2, box: geo[k] }]));
    for (const [x0, y0, side] of seeds) for (const ds of [-0.06, -0.03, 0, 0.03, 0.06]) for (const ox of [-0.04, -0.02, 0, 0.02, 0.04]) for (const oy of [-0.04, -0.02, 0, 0.02, 0.04]) {
      const sd = side * (1 + ds), xx = x0 + (side - sd) / 2 + ox * side, yy = y0 + (side - sd) / 2 + oy * side;
      const f = feat(sample(G, xx, yy, sd, N), mF);
      for (const k of top) { const v = dot(grp.F, k, dF, f); const r = fine.get(k); if (v > r.score) { r.score = v; r.box = [xx, yy, sd]; } }
    }
    return top.map((k) => ({ ...grp.refs[k], gi: k, score: fine.get(k).score, box: fine.get(k).box })).sort((a, b) => b.score - a.score);
  }

  // dica do usuário: tipos permitidos (kinds) e lado das perks (role)
  let HINT = {};
  const allow = (r) => (!HINT.kinds || HINT.kinds.includes(r.kind)) && (!HINT.role || r.kind !== "perks" || r.e.role === HINT.role);
  function scoreCandidate(G, idx, c) {
    const s = Math.max(c.w, c.h), centers = [[c.x + c.w / 2, c.y + c.h / 2]];
    if (c.h < c.w * 0.85) centers.push([c.x + c.w / 2, c.y + c.h - s / 2], [c.x + c.w / 2, c.y + s / 2]);
    if (c.w < c.h * 0.85) centers.push([c.x + c.w - s / 2, c.y + c.h / 2], [c.x + s / 2, c.y + c.h / 2]);
    const scales = c.src === "inteira" ? [0.7, 0.8, 0.9, 1, 1.1] : c.src === "claro" || c.src === "fraco" ? [0.9, 1, 1.1, 1.2, 1.35] : VF().s7 ? [0.9, 0.99, 1.08, 1.17, 1.26, 1.35, 1.44] : [0.92, 1.04, 1.16, 1.28, 1.42];
    const res = [];
    // formato: losango (perk) tem os cantos vazios, quadrado (add-on/item/oferenda) é cheio
    const band = isBand(c.src);
    const cr = VF().noCorner ? null : c.corner;
    const lowC = cr != null ? cr < 0.35 : c.fill < 0.62, highC = cr != null ? cr > 0.5 : c.fill > 0.8;
    const pD = !band ? 0 : lowC ? 0.06 : highC ? -0.04 : 0, pS = !band ? 0 : highC ? 0.04 : lowC ? -0.04 : 0;
    let wantD = !HINT.kinds || HINT.kinds.includes("perks"), wantS = !HINT.kinds || HINT.kinds.some((k) => k !== "perks");
    const diam = cr != null ? cr < 0.2 : c.fill < 0.56, sq = cr != null ? cr > 0.6 : c.fill > 0.84;
    if (VF().gate && band && diam && wantD) wantS = false;
    else if (VF().gate && band && sq && wantS) wantD = false;
    if (wantD) for (const r of searchGroup(G, idx.d, "d", centers, s, scales)) if (allow(r)) res.push({ ...r, score: r.score + pD, raw: r.score });
    if (wantS) for (const r of searchGroup(G, idx.s, "s", centers, s, scales)) if (allow(r)) res.push({ ...r, score: r.score + pS, raw: r.score });
    res.sort((a, b) => b.score - a.score);
    return res;
  }

  function verify(G, idx, r) {
    const shape = r.kind === "perks" ? "d" : "s", grp = idx[shape], mk = MASK[shape][N], d = mk.length;
    const raw = sample(G, r.box[0], r.box[1], r.box[2], N), A = grp.A, o = r.gi * d;
    let na = 0, sa = 0, qa = 0, nb = 0, sb = 0, qb = 0;
    for (let i = 0; i < d; i++) {
      const a = A[o + i], v = raw[mk[i]];
      if (a > 0.6) { na++; sa += v; qa += v * v; } else if (a < 0.05) { nb++; sb += v; qb += v * v; }
    }
    // retrato (sem transparência): não há fundo para comparar; vale só a correlação, que precisa ser mais alta
    if (nb < 8) return { con: 1, noise: 0, ver: 2.5, opaque: true };
    if (na < 8) return { con: 0, noise: 1, ver: 0 };
    const ma = sa / na, mb = sb / nb, va = Math.max(0, qa / na - ma * ma), vb = Math.max(0, qb / nb - mb * mb);
    const con = ma - mb, noise = Math.sqrt(vb);
    return { con, noise, ver: con / (noise + 0.5 * Math.sqrt(va) + 0.03) };
  }
  const sameEnt = (a, b) => a.kind === b.kind && a.e.name === b.e.name;
  const confOf = (d) => {
    const m = d.score - (d.alts[0] ? d.alts[0].score : 0);
    return d.score >= 0.7 && m >= 0.1 ? "alta" : d.score >= 0.58 && m >= 0.05 ? "media" : "baixa";
  };

  // reconhece tudo o que achar; box opcional = região marcada à mão (coordenadas da imagem original)
  async function recognize(im, { box, onProgress, onStage, hint } = {}) {
    const idx = await ensureIndex(onProgress);
    HINT = hint || {};
    onStage && onStage("procurando ícones");
    const full = pixels(im, 2400);
    const wm = whiteMap(full.data, full.w, full.h);
    {
      const hist = new Uint32Array(256);
      for (let i = 0; i < wm.length; i += 3) hist[Math.min(255, (wm[i] * 255) | 0)]++;
      let acc = 0, tot = Math.ceil(wm.length / 3), p98 = 255;
      for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= tot * 0.002) { p98 = v; break; } }
      const top = Math.max(p98, 40) / 255;
      if (top < 0.75 && !VF().noNorm) { const k = Math.min(2.5, 0.95 / top); for (let i = 0; i < wm.length; i++) wm[i] = Math.min(1, wm[i] * k); }
    }
    const G = integral(wm, full.w, full.h);
    let cands;
    if (box) {
      const k = full.k, b = { x: box[0] * k, y: box[1] * k, w: (box[2] - box[0]) * k, h: (box[3] - box[1]) * k };
      cands = [{ ...b, area: b.w * b.h, src: "inteira", fill: 0.7 }];
    } else {
      const det = pixels(im, 700), r = full.w / det.w;
      cands = findCandidates(det).map((c) => ({ ...c, x: c.x * r, y: c.y * r, w: c.w * r, h: c.h * r }));
      const ar = full.w / full.h;
      if (ar > 0.6 && ar < 1.7) cands.push({ x: 0, y: 0, w: full.w, h: full.h, area: full.w * full.h, src: "inteira", fill: 0.7 });
    }
    {
      const iou = (a, b) => { const x0 = Math.max(a.x, b.x), y0 = Math.max(a.y, b.y), x1 = Math.min(a.x + a.w, b.x + b.w), y1 = Math.min(a.y + a.h, b.y + b.h); const i = Math.max(0, x1 - x0) * Math.max(0, y1 - y0); return i / (a.w * a.h + b.w * b.h - i); };
      const u = [];
      for (const c of cands) if (!u.some((k) => k.src !== "inteira" && c.src !== "inteira" && iou(k, c) > 0.6)) u.push(c);
      cands = u;
    }
    cands = cands.filter((c) => {
      if (c.src === "inteira" || box || VF().noQuick) return true;
      const s = Math.max(c.w, c.h), v = sample(G, c.x + c.w / 2 - s * 0.45, c.y + c.h / 2 - s * 0.45, s * 0.9, 12);
      const so = Float32Array.from(v).sort(), hi = so[so.length - 8], md = so[so.length >> 1];
      if (c.src === "fraco") return hi > 0.2 && (hi - md) / hi > 0.3;
      return hi > 0.42 && hi - md > 0.16;
    });
    if (VF().debug) globalThis.__vdbg = { cands: cands.map((c) => [Math.round(c.x), Math.round(c.y), Math.round(c.w), Math.round(c.h), c.src, +(c.fill || 0).toFixed(2), c.corner == null ? null : +c.corner.toFixed(2), c.dt ? 1 : 0]) };
    let dets = [];
    for (let i = 0; i < cands.length; i++) {
      if (i % 2 === 0) await new Promise((r) => setTimeout(r, 0)); // deixa a tela respirar
      const res = scoreCandidate(G, idx, cands[i]);
      if (!res.length) continue;
      for (const r of res) Object.assign(r, verify(G, idx, r));
      // reordena: correlação + bônus de verificação; quem não parece ícone de verdade cai
      for (const r of res) r.score = r.score + Math.max(-0.25, Math.min(0.05, (r.ver - 2) * 0.05));
      res.sort((a, b) => b.score - a.score);
      const top = res[0];
      const min = box ? 0.3 : cands[i].src === "inteira" ? 0.55 : cands[i].src === "claro" ? 0.6 : cands[i].src === "fraco" ? 0.64 : 0.5;
      if (top.score < min || (top.opaque && !box && top.score < 0.74)) continue;
      const minCon = cands[i].src === "fraco" ? 0.12 : 0.3;
      if (!box && ((top.con ?? 1) < minCon || (top.ver ?? 9) < 1.9)) continue;
      const [x0, y0, sd] = top.box;
      dets.push({ color: cands[i].src, ver: top.ver, con: top.con, noise: top.noise, kind: top.kind, e: top.e, score: top.score, alts: res.slice(1, 6).filter((a) => !sameEnt(a, top)), res, box: [x0, y0, x0 + sd, y0 + sd], src: cands[i].src });
    }
    // remove repetidos (mesma região achada por dois caminhos)
    dets.sort((a, b) => b.score - a.score);
    const kept = [];
    for (const d of dets) {
      const cx = (d.box[0] + d.box[2]) / 2, cy = (d.box[1] + d.box[3]) / 2;
      const clash = kept.find((k) => cx > k.box[0] && cx < k.box[2] && cy > k.box[1] && cy < k.box[3]);
      if (!clash) kept.push(d);
    }
    dets = kept;
    // a imagem inteira só vale se for o único achado (ícone recortado)
    if (dets.length > 1) dets = dets.filter((d) => d.src !== "inteira" || d.score > 0.8);
    // com achados fortes na imagem, os fracos são fundo parecido (mapa, cenário), não ícone
    if (!box && dets.some((d) => d.score >= 0.7)) dets = dets.filter((d) => d.score >= 0.62);
    // a mesma perk não se repete: o achado mais fraco fica com a próxima opção que também passou na verificação
    const good = (r) => r.ver != null && r.ver >= 1.9 && r.con >= 0.3 && r.score >= 0.6;
    for (let i = 0; i < dets.length; i++) for (let j = 0; j < i; j++) {
      if (dets[i] && dets[j] && dets[i].kind === "perks" && sameEnt(dets[i], dets[j])) {
        const alt = dets[i].res.find((r) => good(r) && !dets.some((d, t) => d && t !== i && sameEnt(d, r)));
        if (!alt) { dets[i] = null; break; }
        Object.assign(dets[i], { kind: alt.kind, e: alt.e, score: alt.score, ver: alt.ver, con: alt.con, noise: alt.noise, alts: dets[i].res.filter((r) => !sameEnt(r, alt)).slice(0, 5) });
      }
    }
    dets = dets.filter(Boolean);
    // perks do mesmo print são do mesmo lado (killer ou survivor)
    const roles = dets.filter((d) => d.kind === "perks" && d.score >= 0.7).map((d) => d.e.role);
    const maj = roles.length >= 2 ? (roles.filter((r) => r === "K").length > roles.length / 2 ? "K" : roles.filter((r) => r === "S").length > roles.length / 2 ? "S" : null) : null;
    if (maj) for (const d of dets) {
      if (d.kind !== "perks" || d.e.role === maj || d.score >= 0.75) continue;
      const alt = d.res.find((r) => good(r) && r.kind === "perks" && r.e.role === maj && d.score - r.score < 0.04 && !dets.some((x) => sameEnt(x, r)));
      if (alt) Object.assign(d, { e: alt.e, score: alt.score, ver: alt.ver, con: alt.con, noise: alt.noise, alts: d.res.filter((r) => !sameEnt(r, alt)).slice(0, 5) });
    }
    for (const d of dets) {
      d.twins = d.alts.filter((a) => Math.abs(a.score - d.score) < 0.004);
      d.alts = d.alts.filter((a) => !d.twins.includes(a));
      d.conf = d.twins.length ? (d.score >= 0.7 ? "alta" : "media") : confOf(d);
      delete d.res;
    }
    for (const d of dets) if (d.kind === "perks" && !["amarelo", "verde", "roxo"].includes(d.color)) { const t = readPips(full, d.box); if (t) d.pips = t; }
    // mesma perk com dois nomes (perk geral criada a partir da de um personagem que saiu da loja): fica a geral
    for (const d of dets) {
      if (d.kind !== "perks" || !d.e.owner) continue;
      const gen = (d.twins || []).find((t) => t.kind === "perks" && !t.e.owner && String(t.e.en || "").trim() === String(d.e.en || "").trim());
      if (gen) { const old = d.e; d.e = gen.e; d.twins = d.twins.filter((t) => t !== gen).concat([{ kind: "perks", e: old, score: d.score, renamed: true }]); d.renamedFrom = old; }
    }
    // ordem de leitura: de cima para baixo, da esquerda para a direita
    const rowH = dets.length ? Math.min(...dets.map((d) => d.box[3] - d.box[1])) * 0.5 : 1;
    dets.sort((a, b) => Math.round(a.box[1] / rowH) - Math.round(b.box[1] / rowH) || a.box[0] - b.box[0]);
    const k = full.k;
    for (const d of dets) {
      // o desenho oficial tem uma margem: no jogo o losango ocupa ~1/1,2 do quadro do desenho
      if (d.kind === "perks") { const [x0, y0, x1, y1] = d.box, c0 = (x0 + x1) / 2, c1 = (y0 + y1) / 2, r = (x1 - x0) / 2 / 1.2; d.box = [c0 - r, c1 - r, c0 + r, c1 + r]; }
      d.box = d.box.map((v) => v / k);
    }
    return { w: im.naturalWidth || im.width, h: im.naturalHeight || im.height, dets };
  }

  return { ensureIndex, recognize, learn, ready: () => !!index };
}
