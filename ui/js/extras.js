import IDS from "./ids.js";
// DBD Builds — lógica sem interface: tempos reais, avisos de combinação,
// funções (tags), código de compartilhamento e o atualizador de dados.

const strip = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
export const textOf = (e) => e.en || strip(e.desc);
// frase de ambientação no fim ("..." — Personagem): não aparece em lugar nenhum do programa.
// Formato da wiki (itálico cor de areia) e o de outras fontes (itálico com citação e travessão).
const FLAV_A = /\s*(?:<p>\s*)?<i>\s*<span style="color:\s*#e7cda2;?">[\s\S]*?<\/span>\s*<\/i>\s*(?:<\/p>)?/gi;
const FLAV_B = /\s*(?:<p>\s*)?<i>\s*(?:<span[^>]*>\s*)?["“][^<]{4,400}["”]\s*[—–-]\s*[^<]{1,80}(?:<\/span>\s*)?<\/i>\s*(?:<\/p>)?/gi;
export const noFlavor = (h) => (typeof h === "string" ? h.replace(FLAV_A, "").replace(FLAV_B, "").replace(/(?:\s*<br\s*\/?>)+\s*$/i, "").trim() : h);
const n1 = (v) => (Math.round(v * 10) / 10).toFixed(1).replace(".", ",");

/* ───────────── 1. bônus em tempo real ───────────── */
// tempos base do jogo (Dead by Daylight Wiki: Generators 90 cargas a 1/s, Health
// States: cura 16 cargas, Totems 14 s, Exit Gates 20 s, Chests 8 s, Sabotage 3 s)
const BASE_TIME = {
  "repair speed": ["gerador sozinho", 90],
  "healing speed": ["curar alguém", 16],
  "altruistic healing speed": ["curar alguém", 16],
  "all healing speeds": ["curar", 16],
  "self-healing speed": ["se curar", 16],
  "sabotage speed": ["sabotar gancho", 3],
  "cleansing speed": ["purificar totem", 14],
  "blessing speed": ["abençoar totem", 14],
  "exit gate opening speed": ["abrir portão", 20],
  "chest searching speed": ["vasculhar baú", 8],
};
export const SURVIVOR_RUN = 4; // m/s
/** Frase com o efeito real do total (ou null). killer = entrada do killer da build. */
export function realEffect(stat, total, role, killer) {
  const b = BASE_TIME[stat];
  if (b && total > -1) {
    const t = b[1] / (1 + total);
    return `${b[0]}: ${n1(t)} s em vez de ${b[1]} s`;
  }
  if (stat === "haste" || stat === "movement speed") {
    const base = role === "K" ? (killer && killer.speed) || 4.6 : SURVIVOR_RUN;
    return `${role === "K" ? "killer" : "correndo"}: ${n1(base * (1 + total))} m/s em vez de ${n1(base)} m/s`;
  }
  if (stat === "hindered (on the other side)" && role === "K") {
    return `Survivor correndo: ${n1(SURVIVOR_RUN * (1 + total))} m/s em vez de ${n1(SURVIVOR_RUN)} m/s`;
  }
  return null;
}

/* ───────────── 2. avisos de combinação ───────────── */
const EXHAUST = /\bgains?\s+Exha/i;
const NEEDS_ITEM = ["Streetwise", "Built to Last"];
/** Lista de avisos (texto simples) para a build. */
export function warningsOf(d, byName, show = {}) {
  const out = [];
  const dn = show.dn || ((p) => p.name); // nome exibido (idioma dos nomes)
  const deK = show.deK || ((k) => "de The " + k);
  const perks = d.perks.map((n) => n && byName.perks.get(n)).filter(Boolean);
  const names = perks.map((p) => p.name);
  const shown = (n) => { const p = byName.perks.get(n); return p ? dn(p) : n; };
  if (d.role === "S") {
    const ex = perks.filter((p) => p.name !== "Adrenaline" && EXHAUST.test(textOf(p)));
    if (ex.length > 1) out.push(`${ex.map(dn).join(" e ")} deixam você Exhausted: enquanto uma estiver em recarga, a outra também fica bloqueada. Só uma funciona por vez.`);
    for (const n of NEEDS_ITEM) if (names.includes(n) && !d.item) out.push(`${shown(n)} só funciona com um item em mãos, e esta build está sem item.`);
    const boons = names.filter((n) => n.startsWith("Boon"));
    if (boons.length > 1) out.push(`${boons.length} Boons: cada um precisa de um totem diferente abençoado (14 s cada).`);
  } else {
    const hex = names.filter((n) => n.startsWith("Hex"));
    if (hex.length > 2) out.push(`${hex.length} perks Hex: cada totem purificado leva uma delas embora. A build depende de os totens sobreviverem.`);
    if (d.killer && !d.addons.some(Boolean)) out.push(`Os espaços de add-on ${deK(d.killer)} estão vazios.`);
  }
  if (!perks.length) out.push("Nenhuma perk equipada ainda.");
  else if (perks.length < 4) out.push(`${4 - perks.length} espaço(s) de perk vazio(s).`);
  return out;
}

/* ───────────── 4. funções (filtro do inventário) ───────────── */
const T = (label, re, roles = "SK", nameRe) => ({ label, re, roles, nameRe });
export const TAGS = {
  gen: T("Gerador", /generator|repair/i),
  slow: T("Atrasar geradores", /regress|block(?:ed|s)? .{0,30}generator|generator.{0,40}block/i, "K"),
  heal: T("Cura", /\bheal|mend/i),
  aura: T("Aura", /\baura/i),
  chase: T("Perseguição", /chase|vault|pallet|haste|lunge|window/i),
  exh: T("Exhaustion", /Exhausted/i, "S"),
  exposed: T("Exposed", /Exposed/i, "K"),
  totem: T("Totens", /totem/i),
  hex: T("Hex", null, "K", /^Hex/),
  boon: T("Boon", null, "S", /^Boon/),
  scourge: T("Scourge Hook", null, "K", /^Scourge Hook/),
  hook: T("Gancho e resgate", /\bhook|unhook|rescue/i),
  stealth: T("Furtividade", /undetectable|scratch marks|pools? of blood|grunts of pain|terror radius|noise|crouch/i),
  info: T("Informação", /reveal|killer instinct|see the|location/i),
  items: T("Itens e baús", /\bitem|chest|toolbox|med-kit|flashlight/i, "S"),
  end: T("Fim de jogo", /exit gate|end ?game|hatch|last survivor/i),
};
export function tagsOf(e, role) {
  const t = textOf(e);
  return Object.entries(TAGS).filter(([, g]) => g.roles.includes(role) && (g.nameRe ? g.nameRe.test(e.name) : g.re.test(t))).map(([k]) => k);
}

/* ───────────── 3. código de compartilhamento ───────────── */
const b64u = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));
/* DBDB2: o mesmo conteúdo do DBDB1 em binário (cerca de 4x menor).
   Cada peça vira um identificador de 3 bytes tirado do próprio nome (FNV-1a de 24 bits), então não muda
   quando o jogo ganha perks novas; nome do perfil e notas vão exatos (UTF-8).
   Bytes: [versão|lado|tem killer|tem item|tem oferenda|tem notas] [perks presentes (4 bits)|add-ons presentes (2 bits)]
          [níveis, 2 bits cada] [nome] [killer] [item] [add-ons] [oferenda] [perks] [notas]
   Se alguma peça não estiver nos dados ou dois nomes do mesmo tipo derem o mesmo identificador, sai DBDB1. */
const h24 = (s) => { let h = 0x811c9dc5; for (const c of new TextEncoder().encode(String(s))) { h ^= c; h = Math.imul(h, 0x01000193) >>> 0; } return (h ^ (h >>> 24)) & 0xffffff; };
const KINDS = { k: "killers", i: "items", a: "addons", o: "offerings", p: "perks" };
const idxCache = new WeakMap();
function idIndex(DBD) {
  let ix = idxCache.get(DBD);
  const sig = Object.values(KINDS).map((k) => (DBD[k] || []).length).join(",");
  if (ix && ix.sig === sig) return ix;
  ix = { sig };
  for (const [c, kind] of Object.entries(KINDS)) {
    const m = new Map(), dup = new Set();
    for (const e of DBD[kind] || []) { const h = h24(e.name); if (m.has(h) && m.get(h) !== e.name) dup.add(h); else m.set(h, e.name); }
    ix[c] = { m, dup };
  }
  idxCache.set(DBD, ix);
  return ix;
}
const b64uBytes = (u) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64uBytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
function encodeV1(p) {
  return "DBDB1:" + b64u(JSON.stringify({ r: p.role, n: p.name, k: p.killer, i: p.item, a: p.addons, o: p.offering, p: p.perks, t: p.tiers, no: p.notes || "" }));
}
/* ── código curto (1.7.2): letras minúsculas e números em grupos separados por "-", como os do Thunderstore ──
   Leva TUDO: lado, nome, killer ou item, add-ons, oferenda, as 4 perks, níveis e notas.
   Peças: número fixo de cada uma em ui/js/ids.js (só cresce). Nome e notas: texto compactado
   (letra = 5 bits, com troca de maiúsculas; número = 9 bits; outro caractere = 13 bits por byte UTF-8).
   Fim: verificação de 20 bits (código digitado errado ou de outro programa é recusado) que também embaralha o resto. */
const IDX = (() => { const o = {}; for (const [k, a] of Object.entries(IDS)) o[k] = new Map(a.map((n, i) => [n, i + 1])); return o; })();
const B36 = "0123456789abcdefghijklmnopqrstuvwxyz";
const GROUPS = [8, 4, 4, 4, 12];
function textSyms(str) {
  const out = []; let caps = false; const t = [...String(str)];
  for (let i = 0; i < t.length; i++) {
    const ch = t[i], lo = ch >= "a" && ch <= "z", up = ch >= "A" && ch <= "Z";
    if (lo) { if (caps) { out.push([5, 28]); caps = false; } out.push([5, ch.charCodeAt(0) - 97]); }
    else if (up) {
      if (caps) out.push([5, ch.charCodeAt(0) - 65]);
      else { const nx = t[i + 1]; if (nx && nx >= "A" && nx <= "Z") { out.push([5, 28]); caps = true; out.push([5, ch.charCodeAt(0) - 65]); } else out.push([5, 29], [5, ch.charCodeAt(0) - 65]); }
    } else if (ch === " ") out.push([5, 26]);
    else if (ch === "-") out.push([5, 27]);
    else if (ch >= "0" && ch <= "9") out.push([5, 30], [4, +ch]);
    else for (const b of new TextEncoder().encode(ch)) out.push([5, 31], [8, b]);
  }
  return out;
}
const symCount = (syms) => syms.filter(([w]) => w === 5).length;
function encodeShort(p) {
  const bits = [];
  const put = (w, v) => { for (let i = w - 1; i >= 0; i--) bits.push((v >> i) & 1); };
  const ix = (k, n) => { const v = IDX[k].get(n); if (!v) throw 0; return v; };
  const perks = (p.perks || []).concat([null, null, null, null]).slice(0, 4), adds = (p.addons || []).concat([null, null]).slice(0, 2), tiers = p.tiers || [3, 3, 3, 3];
  if ((p.perks || []).length > 4 || (p.addons || []).length > 2 || tiers.length !== 4 || tiers.some((t) => ![1, 2, 3].includes(t)) || (p.role !== "S" && p.role !== "K")) throw 0;
  const name = String(p.name || ""), notes = String(p.notes || "");
  const ns = textSyms(name), ts = textSyms(notes);
  if (symCount(ns) > 255 || symCount(ts) > 65535) throw 0;
  put(3, 1); put(1, p.role === "K" ? 1 : 0); put(1, name ? 1 : 0); put(1, notes ? 1 : 0);
  for (const x of perks) put(9, x ? ix(p.role === "K" ? "perksK" : "perksS", x) : 0);
  for (const t of tiers) put(2, t);
  put(7, p.role === "K" ? (p.killer ? ix("killers", p.killer) : 0) : (p.item ? ix("items", p.item) : 0));
  for (const x of adds) put(11, x ? ix("addons", x) : 0);
  put(8, p.offering ? ix("offerings", p.offering) : 0);
  if (name) { put(8, symCount(ns)); for (const [w, v] of ns) put(w, v); }
  if (notes) { put(16, symCount(ts)); for (const [w, v] of ts) put(w, v); }
  // verificação (20 bits) e embaralhamento do resto, para o código não ter longas sequências repetidas
  let h = 0x811c9dc5; for (const b of bits) { h ^= b + 1; h = Math.imul(h, 0x01000193) >>> 0; }
  const ck = (h ^ (h >>> 20)) & 0xfffff;
  let x = (ck * 2654435761 >>> 0) || 1;
  for (let i = 0; i < bits.length; i++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; bits[i] ^= x & 1; }
  put(20, ck);
  let n = 1n; for (const b of bits) n = (n << 1n) | BigInt(b); // o 1 da frente guarda os zeros iniciais
  const s36 = n.toString(36);
  const parts = []; let k = 0, g = 0;
  while (k < s36.length) { const w = GROUPS[g++ % GROUPS.length]; parts.push(s36.slice(k, k + w)); k += w; }
  return parts.join("-");
}
function decodeShort(code) {
  const s36 = code.toLowerCase().replace(/-/g, "");
  if (!/^[0-9a-z]+$/.test(s36)) return null;
  let n = 0n; for (const c of s36) n = n * 36n + BigInt(B36.indexOf(c));
  const all = n.toString(2);
  if (all.length < 1 + 6 + 36 + 8 + 7 + 22 + 8 + 20 || all[0] !== "1") return null;
  const bits = [...all.slice(1)].map(Number);
  const ck = parseInt(bits.slice(-20).join(""), 2), body = bits.slice(0, -20);
  let x = (ck * 2654435761 >>> 0) || 1;
  for (let i = 0; i < body.length; i++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; body[i] ^= x & 1; }
  let h = 0x811c9dc5; for (const b of body) { h ^= b + 1; h = Math.imul(h, 0x01000193) >>> 0; }
  if (((h ^ (h >>> 20)) & 0xfffff) !== ck) return null;
  let k = 0;
  const get = (w) => { if (k + w > body.length) throw new Error("Código incompleto: copie o código inteiro."); let v = 0; for (let i = 0; i < w; i++) v = v * 2 + body[k++]; return v; };
  const text = (count) => {
    const bytes = []; let caps = false, shift = false;
    for (let i = 0; i < count; i++) {
      const v = get(5);
      if (v < 26) { const up = caps || shift; shift = false; bytes.push(...new TextEncoder().encode(String.fromCharCode((up ? 65 : 97) + v))); }
      else if (v === 26) bytes.push(32); else if (v === 27) bytes.push(45);
      else if (v === 28) { caps = !caps; } else if (v === 29) shift = true;
      else if (v === 30) bytes.push(48 + get(4)); else bytes.push(get(8));
    }
    return new TextDecoder().decode(Uint8Array.from(bytes));
  };
  if (get(3) !== 1) throw new Error("Código de uma versão mais nova do programa: atualize o DBD Builds.");
  const role = get(1) ? "K" : "S", hasName = get(1), hasNotes = get(1);
  const missing = [], KN = { perksK: "perk", perksS: "perk", killers: "killer", items: "item", addons: "add-on", offerings: "oferenda" };
  const nm = (k, v) => { if (!v) return null; const r = IDS[k][v - 1]; if (!r) { missing.push(KN[k]); return null; } return r; };
  const perks = [0, 1, 2, 3].map(() => nm(role === "K" ? "perksK" : "perksS", get(9)));
  const tiers = [0, 1, 2, 3].map(() => get(2) || 3);
  const ki = get(7);
  const addons = [nm("addons", get(11)), nm("addons", get(11))];
  const offering = nm("offerings", get(8));
  const name = hasName ? text(get(8)) : "";
  const notes = hasNotes ? text(get(16)) : "";
  const o = { role, name: name || "Build importada", killer: role === "K" ? nm("killers", ki) : null, item: role === "S" ? nm("items", ki) : null, addons, offering, perks, tiers, notes };
  if (missing.length) o.unknownIds = missing;
  return o;
}
function encodeV2(p, DBD) {
  if (!DBD) return encodeV1(p);
  const ix = idIndex(DBD), out = [];
  const id = (c, name) => { const h = h24(name); const t = ix[c]; if (t.m.get(h) !== name || t.dup.has(h)) throw 0; out.push(h >>> 16, (h >>> 8) & 255, h & 255); };
  const str = (s) => { const b = new TextEncoder().encode(String(s || "")); let n = b.length; do { out.push((n & 127) | (n > 127 ? 128 : 0)); n >>= 7; } while (n); out.push(...b); };
  try {
    const perks = (p.perks || []).slice(0, 4), adds = (p.addons || []).slice(0, 2), tiers = p.tiers || [3, 3, 3, 3];
    if ((p.perks || []).length > 4 || (p.addons || []).length > 2 || (p.tiers && (p.tiers.length !== 4 || p.tiers.some((t) => ![1, 2, 3].includes(t))))) throw 0;
    if (p.role !== "S" && p.role !== "K") throw 0;
    out.push((1 << 5) | (p.role === "K" ? 16 : 0) | (p.killer ? 8 : 0) | (p.item ? 4 : 0) | (p.offering ? 2 : 0) | (p.notes ? 1 : 0));
    out.push(perks.reduce((m, x, i) => m | (x ? 1 << i : 0), 0) | adds.reduce((m, x, i) => m | (x ? 16 << i : 0), 0) | (p.tiers ? 0 : 64));
    out.push(tiers.reduce((m, t, i) => m | ((t & 3) << (i * 2)), 0));
    str(p.name);
    if (p.killer) id("k", p.killer);
    if (p.item) id("i", p.item);
    for (const x of adds) if (x) id("a", x);
    if (p.offering) id("o", p.offering);
    for (const x of perks) if (x) id("p", x);
    if (p.notes) str(p.notes);
  } catch { return encodeV1(p); }
  return "DBDB2:" + b64uBytes(Uint8Array.from(out));
}
export function encodeBuild(p, DBD) {
  try { return encodeShort(p); } catch { return encodeV2(p, DBD); }
}
/** Acha um código (curto, DBDB2 ou DBDB1) em qualquer texto colado e devolve os campos (ou lança erro). */
export function decodeBuild(text, DBD) {
  if (!/DBDB[12]:/.test(String(text))) {
    for (const m of String(text).matchAll(/[0-9a-zA-Z]{4,}(?:-[0-9a-zA-Z]{1,}){2,}/g)) { const o = decodeShort(m[0]); if (o) return o; }
  }
  const m2 = String(text).match(/DBDB2:([A-Za-z0-9_-]+)/);
  if (m2) {
    if (!DBD) throw new Error("Código inválido.");
    let u; try { u = unb64uBytes(m2[1]); } catch { throw new Error("Código inválido."); }
    let k = 0;
    const byte = () => { if (k >= u.length) throw new Error("Código incompleto: copie o código inteiro."); return u[k++]; };
    const str = () => { let n = 0, sh = 0, b; do { b = byte(); n |= (b & 127) << sh; sh += 7; } while (b & 128); if (k + n > u.length) throw new Error("Código incompleto: copie o código inteiro."); const s = new TextDecoder().decode(u.slice(k, k + n)); k += n; return s; };
    const ix = idIndex(DBD), missing = [];
    const KN = { k: "killer", i: "item", a: "add-on", o: "oferenda", p: "perk" };
    const id = (c) => { const h = (byte() << 16) | (byte() << 8) | byte(); const n = ix[c].m.get(h); if (!n || ix[c].dup.has(h)) { missing.push(KN[c]); return null; } return n; };
    const h0 = byte();
    if (h0 >> 5 !== 1) throw new Error("Código de uma versão mais nova do programa: atualize o DBD Builds.");
    const h1 = byte(), tb = byte();
    const o = { role: h0 & 16 ? "K" : "S", name: str() || "Build importada", killer: null, item: null, addons: [null, null], offering: null, perks: [null, null, null, null], tiers: h1 & 64 ? [3, 3, 3, 3] : [0, 1, 2, 3].map((i) => (tb >> (i * 2)) & 3), notes: "" };
    if (h0 & 8) o.killer = id("k");
    if (h0 & 4) o.item = id("i");
    for (let i = 0; i < 2; i++) if (h1 & (16 << i)) o.addons[i] = id("a");
    if (h0 & 2) o.offering = id("o");
    for (let i = 0; i < 4; i++) if (h1 & (1 << i)) o.perks[i] = id("p");
    if (h0 & 1) o.notes = str();
    if (missing.length) o.unknownIds = missing;
    return o;
  }
  const m = String(text).match(/DBDB1:([A-Za-z0-9_-]+)/);
  if (!m) throw new Error("Não achei um código do DBD Builds no texto colado (ou ele está incompleto).");
  const o = JSON.parse(unb64u(m[1]));
  if (o.r !== "S" && o.r !== "K") throw new Error("Código inválido.");
  return { role: o.r, name: o.n || "Build importada", killer: o.k || null, item: o.i || null, addons: (o.a || [null, null]).slice(0, 2), offering: o.o || null, perks: (o.p || []).concat([null, null, null, null]).slice(0, 4), tiers: (o.t || [3, 3, 3, 3]).slice(0, 4), notes: o.no || "" };
}

/* ───────────── 12. atualizador de dados ───────────── */
const API = "https://dbd.tricky.lol/api/";
const WIKI_IMG = "https://deadbydaylight.wiki.gg/images/";
const TIER = ["#199b1e", "#2f9cd6", "#ac3ee3"];
const RAR = { common: "common", uncommon: "uncommon", rare: "rare", veryrare: "very-rare", visceral: "visceral" };
const CAT = { toolbox: "Toolboxes", medkit: "Med-Kits", flashlight: "Flashlights", map: "Maps", key: "Keys", fogvial: "Fog Vials", firecracker: "Firecrackers" };
const numS = (v) => String(v);
export function sigOf(desc, tun) {
  const s = (desc || "").replace(/\s+/g, "") + "|" + Object.keys(tun || {}).sort().map((k) => k + ":" + (Array.isArray(tun[k]) ? tun[k] : [tun[k]]).map(numS).join("/")).join(",");
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}
/** Mesmo preenchimento de tools/official.py (texto oficial com valores dos tiers coloridos). */
export function fillText(desc, tun) {
  const t = Object.fromEntries(Object.entries(tun || {}).map(([k, v]) => [k.toLowerCase(), v]));
  let h = String(desc || "").replace(/\{Tunable\.([^}]*)\}/g, (_, k) => {
    const vals = t[k.split(".").pop().toLowerCase()];
    if (!vals) return "?";
    const a = Array.isArray(vals) ? vals : [vals];
    if (a.length > 1 && new Set(a).size > 1) return a.map((v, i) => `<b><span style="color:${TIER[Math.min(i, 2)]}">${v}</span></b>`).join("/");
    return `<b>${a[0]}</b>`;
  });
  h = h.replace(/\{Keyword\.([^}]*)\}/g, (_, k) => `<i><b>${k === "DeepWound" ? "Deep Wound" : k.charAt(0).toUpperCase() + k.slice(1)}</b></i>`);
  h = h.replace(/\{Input\.([^}]*)\}/g, (_, k) => `<b>${k}</b>`);
  h = h.replace(/<br>/g, "<br/>").replace(/\.(?=<b>|<i>|[A-Z])/g, ". ");
  return h.trim();
}
const normName = (s) => String(s || "").replace(/^The /, "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
// nomes de arquivo da wiki para um caminho de imagem da API (a wiki tira o prefixo "T_UI_" dos retratos novos)
const filesOf = (img) => {
  let b = String(img || "").split("/").pop();
  if (!b) return [];
  if (!b.endsWith(".png")) b += ".png";
  const up = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  return [...new Set([up(b), up(b.replace(/^T_UI_/i, ""))])];
};

/**
 * Baixa os dados oficiais e compara com a base embutida (known.js).
 * fetchText(url) e fetchImage(url) vêm do backend. progress(msg) mostra o andamento.
 * Devolve { extra, report } — extra é o conteúdo de dados-extra.json.
 */
export async function checkUpdate({ known, DBD, fetchText, fetchImage, progress, prev }) {
  const get = async (k) => { progress(`Baixando ${k}…`); return JSON.parse(await fetchText(API + k)); };
  const api = { perks: await get("perks"), items: await get("items"), addons: await get("addons"), offerings: await get("offerings"), characters: await get("characters") };
  const killerByItem = {};
  const charByIndex = {};
  for (const [i, c] of Object.entries(api.characters)) { charByIndex[i] = c; if (c.role === "killer" && c.item) killerByItem[c.item] = c.name.replace(/^The /, ""); }
  const has = (kind) => { const s = new Set(); for (const e of DBD[kind]) { s.add(normName(e.name)); if (e.name_wiki) s.add(normName(e.name_wiki)); } return s; };
  const extra = { date: new Date().toISOString().slice(0, 10), perks: [], items: [], addons: [], offerings: [], killers: [], changed: {}, translations: (prev && prev.translations) || {} };
  const report = { novos: [], alterados: [] };
  const icon = async (img, fallback) => {
    for (const f of filesOf(img)) { try { return await fetchImage(WIKI_IMG + encodeURIComponent(f)); } catch { /* tenta o próximo nome */ } }
    return fallback;
  };

  for (const kind of ["perks", "items", "addons", "offerings"]) {
    const names = has(kind);
    for (const [id, v] of Object.entries(api[kind])) {
      if (!v.description || !v.name) continue;
      if (kind === "items" && v.type !== "item") continue;
      const isNew = !(id in known[kind]);
      if (isNew && names.has(normName(v.name))) continue; // já existe com outro id
      const desc = noFlavor(fillText(v.description, v.tunables));
      if (isNew) {
        progress(`Novo: ${v.name}`);
        const role = v.role === "killer" ? "K" : v.role === "survivor" ? "S" : "both";
        const e = { name: v.name.replace(/[’‘]/g, "'"), desc, desc_en: desc, img: await icon(v.image, null), isNew: true, mods: extractMods(desc) };
        if (kind === "perks") { e.role = role; const c = charByIndex[v.character]; if (c) e.owner = c.name.replace(/^The /, ""); }
        if (kind === "items") { e.rarity = RAR[v.rarity] || "common"; e.category = CAT[v.item_type] || v.item_type; }
        if (kind === "addons") {
          e.rarity = RAR[v.rarity] || "common"; e.role = role === "K" ? "K" : "S";
          if (e.role === "K") e.killer = killerByItem[(v.parents || [])[0]] || null; else e.category = CAT[v.item_type] || v.item_type;
          if (e.role === "K" && !e.killer) continue;
        }
        if (kind === "offerings") { e.rarity = RAR[v.rarity] || "common"; e.role = role; }
        extra[kind].push(e);
        report.novos.push(`${e.name} (${{ perks: "perk", items: "item", addons: "add-on", offerings: "oferenda" }[kind]})`);
      } else if (known[kind][id] !== sigOf(v.description, v.tunables)) {
        const local = DBD[kind].find((e) => normName(e.name) === normName(v.name) || normName(e.name_wiki) === normName(v.name));
        if (!local) continue;
        (extra.changed[kind] ||= {})[local.name] = { desc, mods: extractMods(desc) };
        report.alterados.push(local.name);
      }
    }
  }
  // killers novos
  const kn = new Set(DBD.killers.map((k) => normName(k.name)));
  for (const c of Object.values(api.characters)) {
    if (c.role !== "killer" || c.id in known.characters || kn.has(normName(c.name))) continue;
    progress(`Novo killer: ${c.name}`);
    let tun = c.tunables || {};
    if (typeof tun === "string") { try { tun = JSON.parse(tun.replace(/'/g, '"').replace(/None/g, "null")); } catch { tun = {}; } }
    const pw = api.items[c.item] || {};
    const name = c.name.replace(/^The /, "");
    const pdesc = fillText(pw.description, pw.tunables);
    extra.killers.push({ name, realName: "", power: pw.name || "", powerDesc: noFlavor(pdesc), powerDesc_en: noFlavor(pdesc), img: await icon(c.image, null), isNew: true,
      speed: tun.MaxWalkSpeed ? tun.MaxWalkSpeed / 100 : null, terror: tun.TerrorRadius ? tun.TerrorRadius / 100 : null, height: c.height, difficulty: c.difficulty });
    report.novos.push(`The ${name} (killer)`);
  }
  return { extra, report };
}

/** Junta dados-extra.json aos dados embutidos (antes de montar os índices). */
export function mergeExtra(DBD, x) {
  if (!x) return;
  const trs = x.translations || {};
  for (const kind of ["perks", "items", "addons", "offerings", "killers"]) {
    const have = new Set(DBD[kind].map((e) => normName(e.name)));
    for (const e of x[kind] || []) if (!have.has(normName(e.name))) DBD[kind].push(e);
  }
  for (const [kind, map] of Object.entries(x.changed || {})) {
    for (const e of DBD[kind] || []) {
      const c = map[e.name];
      if (c) { if (!e.prevDesc) { e.prevDesc = noFlavor(e.desc_en || e.desc); e.prevMods = e.mods; } c.desc = noFlavor(c.desc); e.en = strip(c.desc); e.desc = c.desc; e.desc_en = c.desc; e.changed = true; if (c.mods && c.mods.length) e.mods = c.mods; }
    }
  }
  // 13. traduções feitas depois (pt-BR) para o que chegou em inglês
  for (const kind of ["perks", "items", "addons", "offerings", "killers"]) {
    for (const e of DBD[kind]) {
      if (!(e.isNew || e.changed)) continue;
      const t = trs[kind] && trs[kind][e.name];
      const field = kind === "killers" ? "powerDesc" : "desc";
      if (t) { e[field] = t; e.translated = true; } else e.pendingTr = true;
    }
  }
  DBD.extraDate = x.date;
}

/* ───────────── 5. bônus em % dos textos oficiais em inglês ───────────── */
const NUM = "[+-]?\\d+(?:\\.\\d+)?";
const TIERS = `(?<val>${NUM}(?:\\s*/\\s*${NUM}){0,2})\\s*%`;
const INC = "(?:increases?|increased|boosts?|raises?|has an increased|have an increased)";
const DEC = "(?:reduces?|reduced|decreases?|decreased|lowers?|has a reduced|have a reduced)";
const MOD_PATTERNS = [
  [new RegExp(`\\b(?<verb>${INC}|${DEC})\\s+(?:the\\s+|your\\s+|its\\s+|their\\s+)?(?<stat>[A-Za-z' -]{3,60}?)\\s+by\\s+(?:a\\s+)?(?:stack-able\\s+)?${TIERS}`, "gi"), null],
  [new RegExp(`\\b(?<verb>${INC}|${DEC})\\s+(?:the\\s+)?(?<stat>[A-Za-z' -]{3,60}?)\\s+of\\s+${TIERS}`, "gi"), null],
  [new RegExp(`\\b(?:grants?|gain|gains|receive|benefit from)\\s+(?:a\\s+|an\\s+)?(?:stack-able\\s+)?${TIERS}\\s+(?<stat>Haste|Hindered)`, "gi"), "self"],
  [new RegExp(`\\b(?:inflicts?|suffer(?:s)? from|applies?)\\s+(?:a\\s+|an\\s+)?${TIERS}\\s+(?<stat>Hindered|Haste)`, "gi"), "other"],
  [new RegExp(`\\byou\\s+(?<stat>repair|heal|vault|cleanse|bless|sabotage|unhook|open)\\w*\\s+${TIERS}\\s+(?<dir>faster|slower)`, "gi"), "faster"],
];
const VERB_FIX = { heal: "healing speed", repair: "repair speed", vault: "vaulting speed", cleanse: "cleansing speed", bless: "blessing speed", sabotage: "sabotage speed", unhook: "unhooking speed", open: "unlocking speed" };
const MOD_ALIAS = { "repair speeds": "repair speed", "repairing speed": "repair speed", "vault speed": "vaulting speed", "healing speeds": "healing speed",
  "altruistic healing speeds": "altruistic healing speed", "personal healing speed": "self-healing speed", "self-heal speed": "self-healing speed", "vaulting speeds": "vaulting speed" };
const normStat = (x) => { x = x.trim().toLowerCase().replace(/\s+/g, " ").replace(/^(?:the|your|its|their|a|an)\s+/, ""); return MOD_ALIAS[x] || x; };
/** Bônus percentuais somáveis de um texto oficial em inglês (mesmas regras de tools/mods.py). */
export function extractMods(html) {
  let text = String(html || "").replace(/<li>/gi, " ").replace(/<\/li>/gi, ". ").replace(/<[^>]+>/g, " ");
  text = text.replace(/\s+/g, " ").replace(/\s+([.,:;%])/g, "$1");
  const sents = text.split(/(?<=[.!])\s+(?=[A-Z"'(])/);
  const out = [];
  for (const sn of sents) {
    if (!sn.includes("%")) continue;
    for (const [re, mode] of MOD_PATTERNS) {
      re.lastIndex = 0;
      for (const m of sn.matchAll(re)) {
        const vals = m.groups.val.split(/\s*\/\s*/).map(Number);
        let stat, sign = 1;
        if (mode === "faster") { stat = VERB_FIX[m.groups.stat.toLowerCase()]; if (m.groups.dir.toLowerCase() === "slower") sign = -1; }
        else if (mode) stat = m.groups.stat.toLowerCase() + (mode === "other" ? " (on the other side)" : "");
        else { stat = normStat(m.groups.stat); if (new RegExp("^" + DEC, "i").test(m.groups.verb)) sign = -1; }
        if (!stat || stat.length < 3 || stat.length > 60 || stat.includes("following")) continue;
        out.push({ stat, v: vals.map((x) => Math.round(sign * Math.abs(x) / 100 * 1e5) / 1e5), text: sn.trim() });
      }
    }
  }
  return out;
}

/* ───────────── 3. cargas e duração do item ───────────── */
const firstNum = (t, re) => { const m = t.match(re); return m ? +m[1] : 0; };
/** Recursos do item com os add-ons: [{label, value}] e uma frase de uso real. */
export function itemResource(item, addons, totals) {
  if (!item) return null;
  const t = textOf(item);
  const cat = item.category;
  const add = (re) => addons.reduce((n, a) => n + firstNum(textOf(a), re), 0);
  const eff = totals["item efficiency"] || 0;
  const rows = [];
  if (cat === "Toolboxes" || cat === "Med-Kits") {
    const base = firstNum(t, /(\d+)\s*charges/i);
    const plus = add(/adds?\s+(\d+)\s*charges/i);
    const ch = (base + plus) * (1 + eff);
    if (cat === "Toolboxes") {
      const rs = totals["repair speed"] || 0;
      const gen = ch * (1 + rs) / 90;
      rows.push(["cargas", `${base}${plus ? ` + ${plus}` : ""}${eff ? ` (eficiência ${eff > 0 ? "+" : ""}${Math.round(eff * 100)} %)` : ""}`]);
      rows.push(["rende", `≈ ${Math.round(gen * 100)} % de um gerador consertando sozinho`]);
      if (/sabotage/i.test(t)) rows.push(["ou", `≈ ${Math.floor(ch / 6)} sabotagens de gancho (6 cargas cada)`]);
    } else {
      const hs = (totals["altruistic healing speed"] || 0) + (totals["healing speed"] || 0);
      rows.push(["cargas", `${base}${plus ? ` + ${plus}` : ""}${eff ? ` (eficiência ${eff > 0 ? "+" : ""}${Math.round(eff * 100)} %)` : ""}`]);
      rows.push(["rende", `≈ ${(Math.round(ch * (1 + hs) / 16 * 10) / 10).toString().replace(".", ",")} curas completas em outro Survivor (16 cargas cada)`]);
    }
  } else if (cat === "Flashlights") {
    const base = firstNum(t, /(\d+)\s*seconds/i);
    const plus = add(/adds?\s+(\d+)\s*seconds/i);
    rows.push(["uso", `${base}${plus ? ` + ${plus}` : ""} = ${base + plus} s de luz${eff ? ` (eficiência ${Math.round(eff * 100)} %: ≈ ${Math.round((base + plus) * (1 + eff))} s)` : ""}`]);
  } else if (cat === "Maps" || cat === "Keys" || cat === "Fog Vials") {
    const base = firstNum(t, /(\d+)\s*charges/i);
    const plus = add(/(?:increases?\s+an?\s+\S+\s+charges\s+by|adds?)\s+(\d+)/i) - add(/reduces\s+number\s+of\s+charges\s+by\s+(\d+)/i);
    if (base) rows.push(["cargas", `${base}${plus ? ` ${plus > 0 ? "+" : "−"} ${Math.abs(plus)}` : ""} = ${base + plus} usos`]);
    const secs = firstNum(t, /(\d+)\s*seconds/i);
    if (secs) rows.push([cat === "Fog Vials" ? "névoa" : "aura", `${secs} s por uso`]);
  }
  return rows.length ? rows : null;
}

/* ───────────── 13. traduções pendentes ───────────── */
export function pendingTranslations(DBD) {
  const out = [];
  for (const kind of ["perks", "items", "addons", "offerings", "killers"]) {
    for (const e of DBD[kind]) if (e.pendingTr) out.push({ kind, name: e.name, en: kind === "killers" ? e.powerDesc_en || e.powerDesc : e.desc_en || e.desc });
  }
  return out;
}
const numsOf = (h) => (strip(h).match(/\d+(?:[.,]\d+)?/g) || []).map((x) => x.replace(",", ".")).sort().join("|");
/** Lê o JSON de traduções colado ({ kind: { nome: html } }) e confere os números. */
export function parseTranslations(text, pend) {
  const m = String(text).match(/\{[\s\S]*\}/);
  if (!m) throw new Error("Não achei um bloco JSON no texto colado.");
  const o = JSON.parse(m[0]);
  const ok = {}, bad = [];
  for (const p of pend) {
    const t = o[p.kind] && o[p.kind][p.name];
    if (!t) continue;
    if (numsOf(t) !== numsOf(p.en)) { bad.push(p.name); continue; }
    (ok[p.kind] ||= {})[p.name] = t;
  }
  return { ok, bad };
}

/* ───────────── 15. checagem leve de patch (sem baixar ícones, sem aplicar nada) ───────────── */
/** Conta o que o jogo tem de novo ou alterado que ainda não está no programa (nem aplicado). */
export async function quickCheck({ known, DBD, extra, fetchText }) {
  const api = {};
  for (const k of ["perks", "items", "addons", "offerings", "characters"]) api[k] = JSON.parse(await fetchText(API + k));
  let novos = 0, alterados = 0;
  for (const kind of ["perks", "items", "addons", "offerings"]) {
    const names = new Set();
    for (const e of DBD[kind]) { names.add(normName(e.name)); if (e.name_wiki) names.add(normName(e.name_wiki)); }
    for (const [id, v] of Object.entries(api[kind])) {
      if (!v.description || !v.name) continue;
      if (kind === "items" && v.type !== "item") continue;
      if (!(id in known[kind])) { if (!names.has(normName(v.name))) novos++; continue; }
      if (known[kind][id] === sigOf(v.description, v.tunables)) continue;
      const local = DBD[kind].find((e) => normName(e.name) === normName(v.name) || normName(e.name_wiki) === normName(v.name));
      if (local && !(extra && extra.changed && extra.changed[kind] && extra.changed[kind][local.name])) alterados++;
    }
  }
  const kn = new Set(DBD.killers.map((k) => normName(k.name)));
  for (const c of Object.values(api.characters)) if (c.role === "killer" && !(c.id in known.characters) && !kn.has(normName(c.name))) novos++;
  return { novos, alterados };
}
