// DBD Builds — perfis de builds de Dead by Daylight (Survivor / Killer)
import DBD from "./data.js";
import { combine, naiveSum, fmtPct, drWeight } from "./stack.js";
import STATS_PT from "./stats_pt.js";
import KNOWN from "./known.js";
import { HELP, helpBtn } from "./help.js";
import { startTour } from "./tour.js";
import ROSTER from "./roster.js";
import * as G from "./guide.js";
import * as GEN from "./guide_en.js";
import { KSUM, SSUM } from "./guide_chars.js";
import WCHARS from "./chars.js";
import MAPINFO from "./mapinfo.js";
import { I18N, tr, translateDom, watch, missing, untranslated } from "./i18n.js";
import { createAI } from "./ai.js";
import { consulta, mensagens, limpo, formata, paraMotor, responder } from "./ia_viva.js";
import { createVision } from "./vision.js";
import { readText, readDigits } from "./ocr.js";
import { noFlavor } from "./extras.js";
import { termsHtml } from "./terms.js";
import { realEffect, warningsOf, TAGS, tagsOf, encodeBuild, decodeBuild, checkUpdate, mergeExtra, itemResource, pendingTranslations, parseTranslations, quickCheck } from "./extras.js";

const tauri = window.__TAURI__;
const invoke = tauri ? tauri.core.invoke : null;
// dados baixados por "Atualizar dados do jogo" (novos itens/perks/killers e textos alterados)
let EXTRA = null; // conteúdo de dados-extra.json (para manter as traduções ao atualizar de novo)
try {
  const raw = invoke ? await invoke("load_extra") : localStorage.getItem("dbdb-extra");
  if (raw) { EXTRA = JSON.parse(raw); mergeExtra(DBD, EXTRA); }
} catch (e) { console.warn("dados extras ignorados:", e); }
async function saveExtra(x) {
  if (invoke) await invoke("save_extra", { json: JSON.stringify(x) });
  else localStorage.setItem("dbdb-extra", JSON.stringify(x));
}
for (const [kind, ic] of [["perks", "perks"], ["items", "items"], ["addons", "addons"], ["offerings", "offerings"], ["killers", "killer"]]) {
  for (const e of DBD[kind]) if (!e.img) e.img = `img/ui/${ic}.webp`;
}
// sem frases de ambientação (citação em itálico cor de areia, "..." — Personagem) em nenhuma descrição do programa:
// só ocupam espaço. Vale para os dados embutidos e para os baixados por "Atualizar dados do jogo".
// (noFlavor vem de extras.js: a mesma limpeza vale para os textos baixados por "Atualizar dados do jogo")
for (const kind of ["perks", "items", "addons", "offerings"]) for (const e of DBD[kind]) { e.desc = noFlavor(e.desc); e.desc_en = noFlavor(e.desc_en); }
for (const k of DBD.killers) { k.powerDesc = noFlavor(k.powerDesc); k.powerDesc_en = noFlavor(k.powerDesc_en); }
// 8. idioma: guarda o texto pt-BR para alternar com o oficial em inglês
for (const kind of ["perks", "items", "addons", "offerings"]) for (const e of DBD[kind]) e.desc_pt = e.desc;
for (const k of DBD.killers) k.powerDesc_pt = k.powerDesc;
window.__i18nMissing = missing; window.__i18nAll = untranslated;
/* ───────────── idioma ─────────────
   Bandeira do Brasil = tudo em português; bandeira dos EUA = tudo em inglês;
   bandeira dividida = misto: nomes e descrições escolhidos à parte no menu
   (a interface segue o idioma das descrições). */
const LANG = { mode: "pt", names: "pt", desc: "pt" };
function applyLangPrefs() {
  const p = store.prefs;
  const mode = ["pt", "en", "mix"].includes(p.langMode) ? p.langMode : p.lang === "en" ? "en" : "pt";
  LANG.mode = mode;
  LANG.names = mode === "mix" ? (p.mixNames === "pt" ? "pt" : "en") : mode;
  LANG.desc = mode === "mix" ? (p.mixDesc === "en" ? "en" : "pt") : mode;
  I18N.lang = LANG.desc;
  p.lang = LANG.desc;
}
function swapTexts() {
  const en = LANG.desc === "en";
  for (const kind of ["perks", "items", "addons", "offerings"]) for (const e of DBD[kind]) e.desc = en ? e.desc_en || e.desc_pt : e.desc_pt;
  for (const k of DBD.killers) k.powerDesc = en ? k.powerDesc_en || k.powerDesc_pt : k.powerDesc_pt;
}
// descrição que aparece na tela: nas perks, com a explicação de cada termo do jogo (terms.js) no idioma das descrições
const perkTerms = (e) => (DBD.perks.includes(e) ? termsHtml(e, LANG.desc) : "");
function descHtml(e) { return (e.desc || "") + perkTerms(e); }
// nos cartões de lista as explicações ocupam a largura toda, embaixo
function optTerms(e) { const t = perkTerms(e); return t && `<span class="o-terms desc">${t}</span>`; }
const FLAG_BR = `<svg viewBox="0 0 28 20"><rect width="28" height="20" fill="#009b3a"/><path d="M14 2.2 25.6 10 14 17.8 2.4 10z" fill="#fedf00"/><circle cx="14" cy="10" r="4.6" fill="#002776"/><path d="M9.6 9.1c3-.9 6.2-.6 8.8.8" stroke="#fff" stroke-width=".8" fill="none"/></svg>`;
const FLAG_US = `<svg viewBox="0 0 28 20"><rect width="28" height="20" fill="#fff"/>${[0, 2, 4, 6, 8, 10, 12].map((i) => `<rect y="${i * 20 / 13}" width="28" height="${20 / 13}" fill="#b22234"/>`).join("")}<rect width="12" height="${20 * 7 / 13}" fill="#3c3b6e"/>${[1, 3, 5, 7, 9].map((y) => [1.5, 4, 6.5, 9, 11].map((x) => `<circle cx="${x}" cy="${y * 1.02}" r=".45" fill="#fff"/>`).join("")).join("")}</svg>`;
// as duas bandeiras cortadas na diagonal, uma completando a outra
const flagInner = (s) => s.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
const FLAG_MIX = `<svg viewBox="0 0 28 20"><defs><clipPath id="flagmix-br"><path d="M0 0H28L0 20z"/></clipPath><clipPath id="flagmix-us"><path d="M28 0V20H0z"/></clipPath></defs><g clip-path="url(#flagmix-br)">${flagInner(FLAG_BR)}</g><g clip-path="url(#flagmix-us)">${flagInner(FLAG_US)}</g><path d="M28 0 0 20" stroke="#141311" stroke-width="1.2"/></svg>`;
let langMenuOpen = false;
function langMenuHtml() {
  const opt = (v, cur) => `<option value="pt" ${cur === "pt" ? "selected" : ""}>Português</option><option value="en" ${cur === "en" ? "selected" : ""}>English</option>`;
  const p = store.prefs;
  return `<div class="lang-menu" role="dialog" aria-label="${tr("Idioma misto")}">
    <h6>${tr("Idioma misto")}${helpBtn("lang")}</h6>
    <label><span>${tr("Nomes")}</span><select id="lm-names" class="field">${opt("names", p.mixNames === "pt" ? "pt" : "en")}</select></label>
    <label><span>${tr("Descrições")}</span><select id="lm-desc" class="field">${opt("desc", p.mixDesc === "en" ? "en" : "pt")}</select></label>
    <p>${tr("A interface segue o idioma das descrições. A busca encontra pelo nome em português e em inglês.")}</p>
  </div>`;
}
function renderLang() {
  let box = document.querySelector(".tb-lang");
  if (!box) { box = document.createElement("div"); box.className = "tb-lang no-tr"; document.querySelector(".tb-win").before(box); }
  const zp = Math.round((store.prefs && store.prefs.zoom || 1) * 100);
  const m = LANG.mode;
  box.innerHTML = `<span class="tb-zoom"><button data-zoom="-1" title="${tr("Diminuir a interface (Ctrl -)")}" aria-label="${tr("Diminuir a interface")}">−</button><button data-zoom="0" class="zv" title="${tr("Tamanho da interface: voltar a 100 % (Ctrl 0)")}">${zp}%</button><button data-zoom="1" title="${tr("Aumentar a interface (Ctrl +)")}" aria-label="${tr("Aumentar a interface")}">+</button></span>`
    + `<button class="flag ${m === "pt" ? "on" : ""}" data-lang="pt" title="${tr("Tudo em português (nomes e descrições)")}" aria-label="Português (Brasil)">${FLAG_BR}</button>`
    + `<button class="flag ${m === "en" ? "on" : ""}" data-lang="en" title="${tr("Tudo em inglês (nomes e descrições)")}" aria-label="English">${FLAG_US}</button>`
    + `<span class="flag-mix-wrap"><button class="flag flag-mix ${m === "mix" ? "on" : ""}" data-lang="mix" aria-haspopup="true" aria-expanded="${langMenuOpen}" title="${tr("Misto: escolher o idioma dos nomes e das descrições")}" aria-label="${tr("Idioma misto")}">${FLAG_MIX}</button><button class="flag-caret ${langMenuOpen ? "open" : ""}" data-lang="mix" tabindex="-1" aria-hidden="true">▾</button>${langMenuOpen ? langMenuHtml() : ""}</span>`;
}
async function setLangMode(mode, names, desc) {
  const p = store.prefs;
  p.langMode = mode;
  if (names) p.mixNames = names;
  if (desc) p.mixDesc = desc;
  applyLangPrefs();
  saveStore();
  document.documentElement.lang = I18N.lang === "en" ? "en" : "pt-BR";
  swapTexts();
  // a página foi montada em pt-BR: remonta para todo texto sair novo e então traduz
  document.querySelectorAll("#layer > *").forEach((x) => x.remove());
  renderLang();
  render();
  translateDom(document.body);
  if (typeof miniOn !== "undefined" && miniOn) pushMini(true);
}
function langClick(l) {
  if (l !== "mix") { langMenuOpen = false; return LANG.mode === l ? renderLang() : setLangMode(l); }
  if (LANG.mode !== "mix") { langMenuOpen = true; return setLangMode("mix"); }
  langMenuOpen = !langMenuOpen;
  renderLang();
}

// nomes sem acento, como aparecem no jogo (Deja Vu, Coup de Grace, Onryo, Zori)
const deaccent = (s) => typeof s === "string" ? s.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : s;
// busca ignora acentos e maiúsculas
const fold = (s) => deaccent(String(s ?? "")).toLowerCase();
for (const kind of ["items", "addons", "perks", "offerings", "killers"]) {
  for (const e of DBD[kind]) for (const f of ["name", "killer", "owner", "power"]) if (e[f]) e[f] = deaccent(e[f]);
}

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
/* ───────────── índices dos dados ───────────── */
const byName = {};
for (const kind of ["items", "addons", "perks", "offerings"]) {
  byName[kind] = new Map(DBD[kind].map((e) => [e.name, e]));
  // a grafia antiga da wiki (Chilli, Mouldy...) continua valendo para perfis salvos antes da troca pelos nomes do jogo
  for (const e of DBD[kind]) if (e.name_wiki && !byName[kind].has(deaccent(e.name_wiki))) byName[kind].set(deaccent(e.name_wiki), e);
}
const killers = new Map(DBD.killers.map((k) => [k.name, k]));
/* ───────────── nomes no idioma escolhido ─────────────
   O nome em inglês (e.name) continua sendo a chave dos perfis e da busca interna;
   estes ajudantes só decidem o que aparece na tela (nomes oficiais em pt-BR quando escolhidos). */
const dn = (e) => (e ? (LANG.names === "pt" && e.name_pt) || e.name : "");
const kdn = (k) => (k ? (LANG.names === "pt" && k.name_pt) || "The " + k.name : "");
const kpw = (k) => (k ? (LANG.names === "pt" && k.power_pt) || k.power : "");
const DN = (kind, n) => { const e = n && byName[kind] && byName[kind].get(n); return e ? dn(e) : n || ""; };
const KDN = (n) => { const k = n && killers.get(n); return k ? kdn(k) : n ? "The " + n : ""; };
/** "de The Trapper" / "do Caçador" / "da Enfermeira" */
const deK = (n) => { const s = KDN(n); const m = s.match(/^(O|A|Os|As) (.+)$/); return m ? { O: "do", A: "da", Os: "dos", As: "das" }[m[1]] + " " + m[2] : "de " + s; };
const ownerDn = (o) => (o && killers.get(o) ? kdn(killers.get(o)) : o || "");

const CAT_PT = {
  Toolboxes: "Caixas de ferramentas", "Med-Kits": "Kits médicos", Flashlights: "Lanternas",
  Maps: "Mapas", Keys: "Chaves", "Fog Vials": "Frascos de névoa", Firecrackers: "Fogos de artifício",
};
const RAR_PT = { common: "Comum", uncommon: "Incomum", rare: "Raro", "very-rare": "Muito raro", visceral: "Visceral", event: "Evento", limited: "Limitado", unused: "—" };
const TIER_BG = ["uncommon-perk-bg", "rare-perk-bg", "very-rare-perk-bg"];
const STAT_PT = {
  "repair speed": "Velocidade de reparo", "healing speed": "Velocidade de cura",
  "altruistic healing speed": "Velocidade de cura altruísta", "self-healing speed": "Velocidade de autocura",
  haste: "Haste (velocidade de movimento)", hindered: "Hindered (lentidão)",
  "hindered (on the other side)": "Hindered aplicado ao adversário", "haste (on the other side)": "Haste aplicado a outros",
  "sabotage speed": "Velocidade de sabotagem", "vaulting speed": "Velocidade de salto",
  "item efficiency": "Eficiência do item", "aim accuracy": "Precisão da mira",
  "depletion rate": "Taxa de consumo", "beam brightness": "Brilho do feixe",
  "blindness duration": "Duração da cegueira", "cleansing speed": "Velocidade de purificação",
  "blessing speed": "Velocidade de bênção", "unhooking speed": "Velocidade de desenganchar",
  "recovery speed": "Velocidade de recuperação", "luck": "Sorte",
  "movement speed": "Velocidade de movimento", "action speed": "Velocidade de ação",
  "exit gate opening speed": "Velocidade de abrir portões", "chest searching speed": "Velocidade de vasculhar baús",
  "breaking speed": "Velocidade de quebrar", "damaging speed": "Velocidade de danificar geradores",
  "mending speed": "Velocidade de remendar (Mend)", "wiggling speed": "Velocidade de se debater",
  "carrying speed": "Velocidade carregando Survivor", "terror radius": "Raio de terror",
  "skill check bonus progression": "Progresso bônus de Skill Check", "all healing speeds": "Todas as velocidades de cura",
  "beam reach": "Alcance do feixe", "beam width": "Largura do feixe",
  "battery depletion rate": "Consumo da bateria", "recharge rate": "Taxa de recarga",
};
Object.assign(STAT_PT, STATS_PT);
const STAT_IC = [[/hinder/, "se-hindered"], [/haste|movement|speed during|turn rate/, "se-haste"], [/exhaust/, "se-exhausted"], [/repair/, "se-repairing"], [/sabotag/, "se-sabotaging"],
  [/heal|recover/, "se-healing"], [/skill check/, "se-skillCheckProbability"], [/vault/, "window"], [/aura|reveal/, "auras"], [/luck/, "se-luck"],
  [/terror|lullaby/, "terror"], [/blind/, "se-vision"], [/bleed/, "se-bleeding"], [/totem|cleans|bless/, "se-cleansing"], [/hook|struggle/, "hook"],
  [/chest|search/, "chests"], [/unhook|rescue/, "unhook"], [/item|charge|beam|toolbox|efficien/, "items"], [/recharge|power|cooldown|stalk|cloak|phase|rush|trap|range/, "se-expertise"],
  [/progress|action/, "se-progressionSpeed"], [/gate|exit/, "exit"]];
const statIcon = (s) => { const k = String(s).toLowerCase(); const m = STAT_IC.find(([re]) => re.test(k)); return `<img class="st-ic" src="${UIC(m ? m[1] : "skills")}" alt="">`; };
const statName = (s) => (I18N.lang === "en" ? null : STAT_PT[s]) || s.charAt(0).toUpperCase() + s.slice(1);

/* ───────────── gravação ───────────── */
let store = { v: 1, profiles: [] };
async function loadStore() {
  try {
    const raw = invoke ? await invoke("load_data") : localStorage.getItem("dbdb");
    if (raw) {
      const d = JSON.parse(raw);
      if (d && Array.isArray(d.profiles)) {
        // perfis antigos podem ter nomes com acento (Déjà Vu): converte para o nome do jogo
        for (const pr of d.profiles) for (const k of ["killer", "item", "offering"]) pr[k] = deaccent(pr[k]);
        for (const pr of d.profiles) for (const k of ["addons", "perks"]) if (Array.isArray(pr[k])) pr[k] = pr[k].map(deaccent);
        for (const pr of d.profiles) if (pr.off) pr.off = Object.fromEntries(Object.entries(pr.off).map(([k, v]) => [deaccent(k), v]));
        // grafia da wiki -> nome do jogo (Barbecue & Chilli -> Barbecue & Chili)
        const canon = (kind, n) => (n && byName[kind].get(n) ? byName[kind].get(n).name : n);
        for (const pr of d.profiles) {
          pr.item = canon("items", pr.item); pr.offering = canon("offerings", pr.offering);
          if (Array.isArray(pr.addons)) pr.addons = pr.addons.map((n) => canon("addons", n));
          if (Array.isArray(pr.perks)) pr.perks = pr.perks.map((n) => canon("perks", n));
        }
        store = d;
      }
    }
  } catch (e) {
    toast("Não consegui ler os perfis salvos: " + e);
  }
}
function storeDefaults() {
  store.owned ||= { perks: [], killers: [] };
  store.prefs ||= { sort: "recent" };
  store.teams ||= [];
  for (const p of store.profiles) { p.notes ??= ""; p.pinned ??= false; p.tags ??= []; p.char ??= null; }
}
async function saveStore() {
  const json = JSON.stringify(store);
  if (invoke) await invoke("save_data", { json });
  else localStorage.setItem("dbdb", json);
}

/* ───────────── state ───────────── */
const blank = (role) => ({
  id: uid(), role, name: "", tags: [], char: null, killer: null, item: null, addons: [null, null], offering: null,
  perks: [null, null, null, null], tiers: [3, 3, 3, 3], off: {}, updated: 0, notes: "", pinned: false,
});
const ui = {
  role: null,        // "S" | "K"
  view: "home",      // home | list | build | info (início | lista | build | Informações Gerais)
  gtab: "bp",        // aba da tela Informações Gerais
  gq: "",            // busca da tela Informações Gerais
  draft: null,       // perfil em edição (cópia)
  savedJson: "",     // para detectar mudanças não salvas
  slot: null,        // chave do slot ativo
  search: "",
  filter: "all",
  tag: null,         // filtro por função
  ownedOnly: false,  // só perks/killers marcados como meus
  undo: [], redo: [],
  locks: new Set(),  // espaços travados na build aleatória
  listQ: "",         // busca na lista de perfis
  listTag: null,     // etiqueta escolhida na lista
  sel: null,         // 9. perfis selecionados (modo seleção) ou null
  teamId: null,      // 2. time aberto
  rankStat: null, rankKinds: null,
  status: null,      // filtro por estado no inventário
};
// desfazer / refazer (Ctrl+Z / Ctrl+Y): guarda o rascunho antes de cada mudança
function pushUndo() {
  if (!ui.draft) return;
  ui.undo.push(JSON.stringify(ui.draft));
  if (ui.undo.length > 100) ui.undo.shift();
  ui.redo = [];
}
function undoRedo(back) {
  const from = back ? ui.undo : ui.redo, to = back ? ui.redo : ui.undo;
  if (!ui.draft || !from.length) { toast(back ? "Nada para desfazer." : "Nada para refazer."); return; }
  to.push(JSON.stringify(ui.draft));
  ui.draft = JSON.parse(from.pop());
  renderBuilder();
}
const owned = (kind) => new Set((store.owned && store.owned[kind]) || []);
const isDirty = () => ui.draft && JSON.stringify(ui.draft) !== ui.savedJson;

/* ───────────── utilitários pequenos da interface ───────────── */
function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast";
  t.innerHTML = `<span class="t-dot"></span><span>${esc(msg)}</span>`;
  $("#toasts").append(t);
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 230); }, 2600);
}
function modal({ title, body, actions, w, help }) {
  return new Promise((resolve) => {
    const layer = $("#layer");
    const veil = document.createElement("div");
    veil.className = "veil";
    const m = document.createElement("div");
    m.className = "modal";
    if (w) m.style.setProperty("--w", w + "px");
    m.innerHTML = `<div class="modal-head"><h3>${esc(title)}${help ? helpBtn(help) : ""}</h3></div><div class="modal-body">${body}</div>
      <div class="modal-foot">${actions.map((a, i) => `<button class="btn ${a.cls || ""}" data-i="${i}">${esc(a.label)}</button>`).join("")}</div>`;
    const close = (val) => {
      veil.classList.add("out"); m.classList.add("out");
      document.removeEventListener("keydown", onKey);
      setTimeout(() => { veil.remove(); m.remove(); }, 180);
      resolve(val);
    };
    const onKey = (e) => {
      if (layer.lastElementChild !== m) return; // outra janela está aberta por cima
      if (e.key === "Escape") close(null);
      if (e.key === "Enter") { const d = actions.findIndex((a) => a.def); if (d >= 0) { e.preventDefault(); close(actions[d].value(m)); } }
    };
    m.addEventListener("click", (e) => {
      const v = e.target.closest("[data-mval]"); if (v) return close(v.dataset.mval); // grades de escolha
      const b = e.target.closest("[data-i]"); if (b) close(actions[+b.dataset.i].value(m));
    });
    veil.addEventListener("click", () => close(null));
    document.addEventListener("keydown", onKey);
    layer.append(veil, m);
    const f = m.querySelector("input"); if (f) setTimeout(() => { f.focus(); f.select(); }, 30);
  });
}
async function askName(current = "") {
  return modal({
    title: current ? "Renomear perfil" : "Novo perfil",
    body: `<label class="lab">Nome do perfil</label><input class="field" id="pname" maxlength="60" value="${esc(current)}" placeholder="Ex.: Gen rush, Suporte, Anti-túnel…">`,
    actions: [
      { label: "Cancelar", cls: "ghost", value: () => null },
      { label: current ? "Salvar nome" : "Criar perfil", cls: "primary", def: true, value: (m) => (m.querySelector("#pname").value.trim() || "Sem nome") },
    ],
  });
}

/* ───────────── peças ───────────── */
const IMG = (p) => (p ? p : "");
function bgFor(kind, e, tier) {
  if (kind === "perks") return `img/bg/${TIER_BG[(tier || 3) - 1]}.webp`;
  const r = e.rarity === "unused" ? "common" : e.rarity;
  if (kind === "offerings") return `img/bg/${r === "limited" ? "rare" : r}-offering-bg.webp`;
  return `img/bg/${r}-item-bg.webp`; // itens e add-ons usam o mesmo fundo quadrado, como no jogo
}
function tile(kind, e, tier) {
  if (!e) return "";
  const cls = { perks: "perk", items: "item", addons: "addon", offerings: "offering" }[kind];
  return `<span class="tile ${cls}"><img class="bg" src="${bgFor(kind, e, tier)}" alt=""><img class="ic" src="${IMG(e.img)}" alt="" loading="lazy" decoding="async"></span>`;
}
function killerTile(k) {
  return `<span class="tile killer"><img class="ic" src="${IMG(k.img)}" alt="" loading="lazy"></span>`;
}

/* ───────────── rail ───────────── */
function profilesOf(role) {
  const by = { recent: (a, b) => (b.updated || 0) - (a.updated || 0), old: (a, b) => (a.updated || 0) - (b.updated || 0),
    name: (a, b) => (a.name || "").localeCompare(b.name || "", "pt-BR"),
    manual: (a, b) => (a.order ?? 1e9) - (b.order ?? 1e9) || (b.updated || 0) - (a.updated || 0) }[(store.prefs && store.prefs.sort) || "recent"];
  return store.profiles.filter((p) => p.role === role).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || by(a, b));
}
function renderRail() {
  const r = $("#rail");
  if (!ui.role) {
    r.innerHTML = `<div class="rail-sec"><h6>Comece por aqui</h6></div><div class="rail-empty">Escolha Survivor ou Killer para ver e criar seus perfis.</div>
      <div style="flex:1"></div><div class="rail-foot">Textos: jogo oficial (dbd.tricky.lol) · ${esc(DBD.scraped)}</div>`;
    return;
  }
  const list = profilesOf(ui.role);
  r.innerHTML = `
    <div class="role-switch">
      <button data-role="S" class="${ui.role === "S" ? "on" : ""}">Survivor</button>
      <button data-role="K" class="${ui.role === "K" ? "on" : ""}">Killer</button>
    </div>
    <button class="btn primary" data-act="new" style="margin-top:12px;justify-content:center">
      <svg viewBox="0 0 16 16"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>Novo perfil</button>
    <div class="rail-sec"><h6>Perfis ${ui.role === "S" ? "Survivor" : "Killer"}${helpBtn("rail")}</h6><span class="faint mono" style="font-size:11px">${list.length}</span></div>
    <div class="rail-list">${list.length ? list.map((p) => `
      <button class="prof ${ui.draft && ui.draft.id === p.id ? "on" : ""}" data-open="${p.id}" title="${esc(profTip(p))}">
        <span class="pbody"><span class="phead">${profThumb(p)}<span class="lbl">${p.pinned ? `<i class="pinmark">${PIN}</i>` : ""}${esc(p.name || "Sem nome")}</span><span class="pedit" data-rename="${p.id}" role="button" title="Editar nome">${PEN}</span></span>
          <span class="pstrip">${profPerks(p)}</span>${profSub(p)}</span>
      </button>`).join("") : `<div class="rail-empty">Nenhum perfil ainda. Clique em <b>Novo perfil</b>.</div>`}</div>
    <div class="rail-foot">Textos: jogo oficial via dbd.tricky.lol; ícones: Dead by Daylight Wiki (${esc(DBD.scraped)}).<br>Soma de bônus: regra de retornos decrescentes do patch 9.6.0.</div>`;
}

/* peça principal de uma build salva: item (Survivor) ou retrato do killer */
function profThumb(p) {
  if (p.role === "K") {
    const k = p.killer && killers.get(p.killer);
    return `<span class="pthumb">${k ? killerTile(k) : `<span class="pthumb-empty"></span>`}</span>`;
  }
  const ch = p.char && charOf(p.char);
  if (ch) return `<span class="pthumb char" title="${esc(ch.name)}"><img src="${ch.img}" alt=""></span>`;
  const it = p.item && byName.items.get(p.item);
  return `<span class="pthumb">${it ? tile("items", it, 3) : `<span class="pthumb-empty"></span>`}</span>`;
}
// segunda linha: os 4 ícones reais das perks e o bônus mais forte da build
// coluna: as 4 perks como peças reais do jogo (fundo de raridade do tier escolhido), nome ao passar o mouse
function profPerks(p) {
  return `<span class="pperks">${p.perks.map((n, i) => {
    const e = n && byName.perks.get(n);
    return e ? `<span class="pp" title="${esc(dn(e))} · Tier ${"I".repeat(p.tiers[i] || 3)}">${tile("perks", e, p.tiers[i])}</span>` : `<span class="pp empty" title="Espaço de perk vazio"><i></i></span>`;
  }).join("")}</span>`;
}
// coluna: os dois bônus mais fortes da build
function profSub(p) {
  const top = totalsOf(p).slice(0, 2);
  return top.length ? `<span class="ptops">${top.map((t) => `<span class="ptop"><b class="${t.total > 0 ? "pos" : "neg"}">${fmtPct(t.total)}</b> ${esc(statName(t.stat))}</span>`).join("")}</span>` : `<span class="ptops"><span class="ptop">sem bônus em %</span></span>`;
}
function profTip(p) {
  const main = p.role === "K" ? (p.killer ? KDN(p.killer) : "sem killer") : (p.item ? DN("items", p.item) : "sem item");
  const t = totalsOf(p).slice(0, 4).map((x) => `${fmtPct(x.total)} ${statName(x.stat)}`).join("\n");
  return [p.name || "Sem nome", main, p.perks.filter(Boolean).join(", ") || "sem perks"].join("\n") + (t ? "\n\n" + t : "") + (p.notes ? "\n\nNotas: " + p.notes : "");
}
// imagem do cartão de uma build salva: 4 perks em cima, item/killer + add-ons + oferenda embaixo
function profCard(p) {
  const perks = p.perks.map((n, i) => { const e = n && byName.perks.get(n); return `<span class="lcell">${e ? tile("perks", e, p.tiers[i]) : `<span class="lempty dia"></span>`}</span>`; }).join("");
  const main = p.role === "K"
    ? (p.killer && killers.get(p.killer) ? killerTile(killers.get(p.killer)) : `<span class="lempty"></span>`)
    : (p.item && byName.items.get(p.item) ? tile("items", byName.items.get(p.item), 3) : `<span class="lempty"></span>`);
  const add = p.addons.map((n) => { const e = n && byName.addons.get(n); return `<span class="lcell">${e ? tile("addons", e, 3) : `<span class="lempty"></span>`}</span>`; }).join("");
  const off = p.offering && byName.offerings.get(p.offering);
  return `<button class="pcard ${ui.sel && ui.sel.has(p.id) ? "picked" : ""}" data-open="${p.id}" data-pdrag="${p.id}" draggable="${ui.sel ? "false" : "true"}" title="${esc(profTip(p))}">${ui.sel ? `<span class="pick-box">${CHECK}</span>` : ""}
    <span class="pcard-top">${p.role === "S" && p.char && charOf(p.char) ? `<span class="pchar" title="${esc(p.char)}"><img src="${charOf(p.char).img}" alt=""></span>` : ""}<span class="pcard-name">${p.pinned ? `<i class="pinmark">${PIN}</i>` : ""}${esc(p.name || "Sem nome")}</span><span class="pedit ${p.pinned ? "on" : ""}" data-pin="${p.id}" role="button" title="${p.pinned ? "Desafixar" : "Fixar no topo"}">${PIN}</span><span class="pedit" data-rename="${p.id}" role="button" title="Editar nome">${PEN}</span></span>
    ${(p.tags || []).length ? `<span class="ptags no-tr">${p.tags.map((t) => `<i>${esc(t)}</i>`).join("")}</span>` : ""}
    ${p.notes ? `<span class="pnote">${esc(p.notes.length > 90 ? p.notes.slice(0, 88) + "…" : p.notes)}</span>` : ""}<span class="ploadout"><span class="plrow perks">${perks}</span>
      <span class="plrow gear"><span class="lcell">${main}</span>${add}<span class="lcell">${off ? tile("offerings", off, 3) : `<span class="lempty dia"></span>`}</span></span></span>
  </button>`;
}

/* ───────────── início e lista ───────────── */
function renderHome() {
  // arte de capa montada fora do programa por tools/poster.py a partir da arte oficial da loja
  const poster = (side) => `<span class="poster" aria-hidden="true"><img src="img/poster_${side}.webp?v=4" alt="" decoding="async"></span>`;
  const cS = profilesOf("S").length, cK = profilesOf("K").length;
  $("#stage").innerHTML = `<div class="home fade"><div class="home-in">
    <h1>Monte suas builds${helpBtn("home")}</h1>
    <p class="lead">Escolha um lado. Em cada perfil você equipa 4 perks, item ou poder com 2 add-ons e uma oferenda, e vê ao lado a soma real de todos os bônus.</p>
    <div class="role-cards">
      <button class="role-card" data-role="S">${poster("survivor")}<span class="rc-txt">
        <h2><img class="rc-ic" src="${UIC("survivor")}" alt="">Survivor</h2><span class="meta">${cS} ${cS === 1 ? "perfil salvo" : "perfis salvos"}</span><span class="go">Abrir<svg viewBox="0 0 10 16"><path d="m2 2 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span></span></button>
      <button class="role-card" data-role="K">${poster("killer")}<span class="rc-txt">
        <h2><img class="rc-ic" src="${UIC("killer")}" alt="">Killer</h2><span class="meta">${cK} ${cK === 1 ? "perfil salvo" : "perfis salvos"}</span><span class="go">Abrir<svg viewBox="0 0 10 16"><path d="m2 2 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span></span></button>
    </div></div></div>`;
}
/* ───────────── Informações Gerais ───────────── */
// conteúdo e textos fixos seguem o idioma das descrições (bandeira EUA = inglês)
const G_EN = { ...G, ...GEN, BP: { ...G.BP, ...GEN.BP } };
let GL = G;
const gt = (pt, en) => (I18N.lang === "en" ? en : pt);
const G_TABS = [
  ["bp", "bloodpoints", "Bloodpoints e P3", "Bloodpoints & P3"],
  ["surv", "survivor", "Dicas de Survivor", "Survivor tips"],
  ["kill", "killer", "Dicas de Killer", "Killer tips"],
  ["maps", "entity", "Mapas", "Maps"],
  ["killers", "slash", "Cada Killer", "Each Killer"],
  ["survivors", "lvl-s", "Cada Survivor", "Each Survivor"],
  ["effects", "statuslist", "Efeitos de status", "Status effects"],
  ["numbers", "skillchecks", "Números úteis", "Useful numbers"],
  ["recent", "procedural", "Mudanças recentes", "Recent changes"],
  ["sources", "info", "Fontes", "Sources"],
];
const gKiller = (n) => GL.KILLERS[n] || (Object.entries(GL.KILLERS).find(([k]) => fold(k) === fold(n)) || [])[1];
const gByFold = (obj, n) => (obj ? obj[n] || (Object.entries(obj).find(([k]) => fold(k) === fold(n)) || [])[1] : null);
const gslug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const gnum = (n) => Number(n).toLocaleString(I18N.lang === "en" ? "en-US" : "pt-BR");
const fmtM = (n) => n.toLocaleString(I18N.lang === "en" ? "en-US" : "pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
// dono da perk (nome nos dados) → personagem do elenco
const OWNER_ALIAS = { "Troupe": "Aestri Yazar & Baermar Uraz" };
function perksOfChar(name) {
  if (OWNER_ALIAS[name]) return DBD.perks.filter((p) => p.owner === OWNER_ALIAS[name]);
  const w = fold(name).split(/\s+/), first = w[0], last = w[w.length - 1];
  return DBD.perks.filter((p) => {
    if (!p.owner || killers.has(p.owner)) return false;
    const o = fold(p.owner);
    return o.split(/[\s"]+/).includes(last) && (o.includes(first) || (first === "ash" && o.includes("ashley")));
  });
}
function openInfo() {
  if (ui.view === "info") return;
  ui.infoBack = ui.view === "home" ? "home" : ui.view;
  ui.view = "info";
  render();
}
function gPerkChips(list) {
  return `<span class="g-perks">${list.map((p) => `<span class="g-perk" title="${esc(dn(p))}"><img src="${esc(p.img)}" alt="" loading="lazy">${esc(dn(p))}</span>`).join("")}</span>`;
}
function gTip(t) { return `<div class="g-tip"><b>${esc(t.t)}</b><p>${esc(t.d)}</p></div>`; }
function gGroups(groups) {
  return groups.map((g) => `<section class="g-sec"><h3><img src="${UIC(g.icon)}" alt="">${esc(g.g)}</h3><div class="g-tips">${g.tips.map(gTip).join("")}</div></section>`).join("");
}
// preço oficial na loja (wiki): Auric Cells e/ou Iridescent Shards
function gPrice(c, out) {
  if (out) return `<span class="g-price off">${gt("Fora da loja", "Delisted")}</span>`;
  if (!c || (!c.ac && !c.shards)) return `<span class="g-price free">${gt("Grátis (jogo base)", "Free (base game)")}</span>`;
  const p = [];
  if (c.ac) p.push(`<span class="g-price"><img src="${UIC("auric")}" alt="Auric Cells" title="Auric Cells">${gnum(c.ac)}</span>`);
  if (c.shards) p.push(`<span class="g-price"><img src="${UIC("shards")}" alt="Iridescent Shards" title="Iridescent Shards">${gnum(c.shards)}</span>`);
  return p.join(`<span class="g-or">${gt("ou", "or")}</span>`);
}
const gHeight = (h) => (h ? gt({ Tall: "Alto", Average: "Médio", Short: "Baixo" }[h] || h, h) : "");
const gMetric = (s) => (s ? String(s).replace(/ /g, " ").replace(/ metres/g, " m").replace(/(\d)\.(\d)/g, gt("$1,$2", "$1.$2")) : "");
function gChip(icon, label, val) { return val ? `<span class="g-chip">${icon ? `<img src="${UIC(icon)}" alt="">` : ""}<i>${esc(label)}</i>${esc(val)}</span>` : ""; }
function gDelisted(name) { return GL.DELISTED[name] || (WCHARS.K[name] && WCHARS.K[name].retired) || (WCHARS.S[name] && WCHARS.S[name].retired) ? GL.DELISTED[name] || gt("Fora da loja: só quem já comprou joga.", "Removed from the store: only previous buyers can play.") : ""; }

/* faixa de cima de cada aba: o resumo visual do que a aba mostra */
function gBanner() {
  let amin = 0, amax = 0;
  const cards = GL.BP.steps.map((s, i) => {
    amin += s.min; amax += s.max;
    const step = i === 0 ? gt("Etapa do zero (nível 1) até o P1", "Step from zero (level 1) to P1") : gt(`Só a etapa do ${GL.BP.steps[i - 1].p} para o ${s.p}`, `Step from ${GL.BP.steps[i - 1].p} to ${s.p} only`);
    return `<div class="g-pcard"><div class="g-plv"><img src="${UIC("prestige")}" alt="">${s.p}</div>
      <div class="g-pcost"><img src="${UIC("bloodpoints")}" alt="Bloodpoints">${fmtM(amin)} ${gt("a", "to")} ${fmtM(amax)} ${gt("mi", "M")}</div>
      <div class="g-pacc">${gt("total desde o zero", "total from zero")}</div>
      <div class="g-pstep">${step}: <b>${fmtM(s.min)} ${gt("a", "to")} ${fmtM(s.max)} ${gt("mi", "M")}</b></div>
      <p>${esc(s.unlock)}</p></div>`;
  }).join("");
  const tmin = GL.BP.steps.reduce((a, s) => a + s.min, 0), tmax = GL.BP.steps.reduce((a, s) => a + s.max, 0);
  return `<section class="g-bp">
    <div class="g-bph"><img class="g-bpic" src="${UIC("bloodpoints")}" alt=""><div><h2>${gt("Bloodpoints para chegar a P3", "Bloodpoints to reach P3")}</h2>
      <p>${gt(`Do zero ao P3: <b>${fmtM(tmin)} a ${fmtM(tmax)} milhões</b> de Bloodpoints por personagem (Killer ou Survivor). O nó de prestígio custa ${GL.BP.node.toLocaleString("pt-BR")} e a carteira trava em ${GL.BP.cap.toLocaleString("pt-BR")}.`, `From zero to P3: <b>${fmtM(tmin)} to ${fmtM(tmax)} million</b> Bloodpoints per character (Killer or Survivor). The prestige node costs ${GL.BP.node.toLocaleString("en-US")} and the wallet caps at ${GL.BP.cap.toLocaleString("en-US")}.`)}</p></div></div>
    <div class="g-pcards">${cards}</div></section>`;
}
function gStat(icon, big, small) { return `<div class="g-stat"><img src="${UIC(icon)}" alt=""><b>${big}</b><span>${small}</span></div>`; }
function gStrip(t) {
  const ks = DBD.killers, ss = ROSTER.survivors;
  const outK = ks.filter((k) => gDelisted(k.name)).length, outS = ss.filter((c) => gDelisted(c.name)).length;
  const sp = (v) => ks.filter((k) => ((WCHARS.K[k.name] || {}).speed || "").startsWith(v)).length;
  const realms = GL.MAPS.length, maps = GL.MAPS.reduce((a, r) => a + r.maps.length, 0);
  let s = "";
  if (t === "surv") s = gStat("generators", "90 s", gt("um gerador sozinho", "one generator alone")) + gStat("hook", "~60 s", gt("cada fase do gancho", "each hook stage")) + gStat("chase", "15/25/35 s", gt("sede de sangue do killer", "killer Bloodlust")) + gStat("unhook", "16 m", gt("zona anti-camping", "anti-camp zone")) + gStat("injured", "16 s", gt("cura completa sozinho", "full self-free heal")) + gStat("exit", "20 s", gt("abrir o portão", "open a gate"));
  else if (t === "kill") s = gStat("movement", gt("4,6 m/s", "4.6 m/s"), gt("velocidade da maioria", "most killers' speed")) + gStat("terror", "32 m", gt("terror radius padrão", "default terror radius")) + gStat("chase", "15/25/35 s", gt("níveis de sede de sangue", "Bloodlust tiers")) + gStat("hook", "3", gt("ganchos para matar", "hooks to kill")) + gStat("breakgen", gt("limite", "limit"), gt("de chutes por gerador", "of kicks per generator")) + gStat("endgame", "120 s", gt("colapso final", "Endgame Collapse"));
  else if (t === "maps") s = gStat("entity", String(realms), gt("reinos em jogo", "realms in the game")) + gStat("generators", String(maps), gt("mapas em jogo", "maps in the game")) + gStat("killershack", "1-9", gt("numeração da comunidade na arte", "community callouts on the art")) + gStat("info", gt("Clique", "Click"), gt("num mapa para ver tudo", "a map to see everything"));
  else if (t === "killers") s = gStat("killer", String(ks.length), gt("killers no jogo", "killers in the game")) + gStat("movement", String(sp("115")), "115% · 4,6 m/s".replace(",", gt(",", "."))) + gStat("movement", String(sp("110")), "110% · 4,4 m/s".replace(",", gt(",", "."))) + gStat("movement", String(ks.length - sp("115") - sp("110")), gt("outras velocidades", "other speeds")) + gStat("auric", String(outK), gt("fora da loja", "delisted")) + gStat("info", gt("Clique", "Click"), gt("num killer para ver tudo", "a killer to see everything"));
  else if (t === "survivors") { const free = ss.filter((c) => { const x = WCHARS.S[c.name]; return !x || (!x.ac && !x.shards); }).length - outS; s = gStat("survivor", String(ss.length), gt("survivors no jogo", "survivors in the game")) + gStat("survivor", String(free), gt("grátis no jogo base", "free in the base game")) + gStat("shards", String(ss.filter((c) => (WCHARS.S[c.name] || {}).shards).length), gt("compráveis com Shards", "buyable with Shards")) + gStat("auric", String(ss.filter((c) => { const x = WCHARS.S[c.name] || {}; return x.ac && !x.shards; }).length), gt("só com Auric Cells (licenciados)", "Auric Cells only (licensed)")) + gStat("info", gt("Clique", "Click"), gt("num survivor para ver tudo", "a survivor to see everything")); }
  else if (t === "effects") s = gStat("statuslist", String(GL.EFFECTS.length), gt("efeitos explicados", "effects explained")) + gStat("dying", String(GL.EFFECTS.filter((e) => e.fix).length), gt("negativos com “como remover”", "negatives with “how to remove”")) + gStat("se-buffPerk", String(GL.EFFECTS.length - GL.EFFECTS.filter((e) => e.fix).length), gt("positivos ou do killer", "positive or killer-side"));
  else if (t === "numbers" || t === "recent" || t === "sources") s = gStat("procedural", GL.GUIDE_DATE, gt("última conferência nas fontes oficiais", "last check against official sources")) + gStat("info", String(GL.RECENT.length), gt("mudanças recentes listadas", "recent changes listed"));
  return s ? `<section class="g-strip">${s}</section>` : "";
}

/* mapas: cartões clicáveis e o popup de cada mapa */
const gMapInfo = (n) => MAPINFO[n] || {};
function gMap(m, realm) {
  const fb = "img/ui/killershack.webp", inf = gMapInfo(m.n), lm = inf.lm || [];
  const gens = lm.filter((l) => l.f.gen).length;
  return `<article class="g-map click" data-gmap="${esc(m.n)}" id="map-${gslug(m.n)}" tabindex="0"><img class="g-mapimg" src="img/maps/${gslug(m.n)}.webp" alt="" loading="lazy" data-fb="${fb}">
    <div><h4>${esc(m.n)}</h4><div class="g-mchips">${inf.sqt ? `<span class="g-mini">${inf.sqt} sqT</span>` : ""}${lm.length ? `<span class="g-mini">${lm.length} ${gt(lm.length === 1 ? "marco" : "marcos", lm.length === 1 ? "landmark" : "landmarks")}</span>` : ""}</div>
    ${m.d.map((x) => { const k = x.startsWith("K:"); return `<p><span class="g-who ${k ? "k" : "s"}">${k ? "Killer" : "Survivor"}</span>${esc(x.replace(/^[SK]:\s*/, "").replace(/^./, (c) => c.toUpperCase()))}</p>`; }).join("")}
    <span class="g-more">${gt("Ver detalhes do mapa", "See map details")} ›</span></div></article>`;
}
// fatos de um marco (vindos da wiki oficial) em frases próprias
function gFacts(f) {
  const o = [], n = (v) => (typeof v === "number" ? v : v === "+" ? gt("vários", "several") : "");
  const one = (x, pt1, ptN, en1, enN, ptMaybe, enMaybe) => {
    if (!x) return;
    if (x.maybe) o.push(["maybe", gt(ptMaybe, enMaybe) + (typeof x.n === "number" && x.n > 1 ? ` (${gt("até", "up to")} ${x.n})` : "")]);
    else if (typeof x.n === "number" && x.n > 1) o.push(["yes", `${x.n} ${gt(ptN, enN)}`]);
    else if (x.n === "+") o.push(["yes", `${/^(janelas|paredes)/.test(ptN) ? gt("várias", "several") : n("+")} ${gt(ptN, enN)}`]);
    else o.push(["yes", gt(pt1, en1)]);
  };
  one(f.gen, "Gerador garantido", "geradores", "Guaranteed generator", "generators", "Pode nascer gerador", "A generator may spawn");
  one(f.pallet, "1 pallet", "pallets", "1 pallet", "pallets", "Pode ter pallet", "May have a pallet");
  one(f.window, "1 janela", "janelas", "1 window", "windows", "Pode ter janela", "May have a window");
  one(f.wall, "1 parede quebrável", "paredes quebráveis", "1 breakable wall", "breakable walls", "Pode ter parede quebrável", "May have a breakable wall");
  one(f.locker, "1 armário", "armários", "1 locker", "lockers", "Pode ter armário", "May have a locker");
  one(f.chest, "1 baú", "baús", "1 chest", "chests", "Pode ter baú", "May have a chest");
  one(f.totem, "Totem", "totens", "Totem", "totems", "Pode ter totem", "May have a totem");
  one(f.hook, "Gancho", "ganchos", "Hook", "hooks", "Pode ter gancho", "May have a hook");
  one(f.basement, "Porão fica aqui", "porões", "The basement is here", "basements", "Pode ter o porão", "May hold the basement");
  one(f.shack, "Killer Shack", "Killer Shacks", "Killer Shack", "Killer Shacks", "Pode ter o Killer Shack", "May hold the Killer Shack");
  if (f.floors) o.push(["info", `${f.floors} ${gt("andares", "floors")}`]);
  if (f.entrances) o.push(["info", `${f.entrances} ${gt("entradas", "entrances")}`]);
  if (f.stairs) o.push(["info", gt("Escada", "Stairs")]);
  if (f.drop) o.push(["info", gt("Queda (drop)", "Drop-down")]);
  return o.map(([k, s]) => `<span class="g-fact ${k}">${esc(s)}</span>`).join("");
}
const G_CHG = { size: ["Tamanho alterado", "Size changed"], pallets: ["Pallets alterados", "Pallets changed"], layout: ["Layout/tiles alterados", "Layout/tiles changed"], visual: ["Visual atualizado", "Visuals updated"], hooks: ["Ganchos alterados", "Hooks changed"], gens: ["Geradores alterados", "Generators changed"] };
function gMapGeneral(name) {
  const indoor = /Lery|Treatment|The Game|Midwich|Police Station|Underground|Hartshorne|Nostromo/.test(name);
  const corn = /Cowshed|Abattoir|Rotten|Thompson|Torment|Mother|Temple/.test(name);
  return GL.MAPS_GENERAL.filter((g, i) => (i === 0 && indoor) || (i === 1 && corn) || i >= 2);
}
function gMapPop(name) {
  let realm = "", m = null;
  for (const r of GL.MAPS) for (const x of r.maps) if (x.n === name) { realm = r.realm; m = x; }
  if (!m) return;
  const inf = gMapInfo(name), lm = inf.lm || [];
  const tips = m.d.map((x) => { const k = x.startsWith("K:"); return `<p><span class="g-who ${k ? "k" : "s"}">${k ? "Killer" : "Survivor"}</span>${esc(x.replace(/^[SK]:\s*/, "").replace(/^./, (c) => c.toUpperCase()))}</p>`; }).join("");
  const lms = lm.length ? lm.map((l) => `<div class="gp-lm"><h5>${esc(l.name)}${l.f.main ? `<span class="g-mini main">${gt("marco principal", "main landmark")}</span>` : ""}</h5><div class="gp-facts">${gFacts(l.f)}</div></div>`).join("")
    : `<p class="g-lead">${gt("A página oficial deste mapa não detalha os marcos.", "The official page of this map doesn't detail its landmarks.")}</p>`;
  const ch = (inf.ch || []).filter((c) => c.t.length).map((c) => `<li><b>${esc(c.p)}</b> ${c.t.map((x) => esc(gt(...G_CHG[x[0]])) + (x[0] === "size" && x[2] ? ` (${x[1]} → ${x[2]} sqT)` : "")).join(" · ")}</li>`).join("");
  gPop(`<header class="gp-head"><img class="gp-hero" src="img/maps/${gslug(name)}.webp" alt="" data-fb="img/ui/killershack.webp"><div>
      <span class="gp-kicker">${esc(realm)}</span><h2>${esc(name)}</h2>
      <div class="g-mchips">${inf.sqt ? `<span class="g-mini">${inf.sqt} sqT</span>` : ""}${lm.length ? `<span class="g-mini">${lm.length} ${gt(lm.length === 1 ? "marco" : "marcos", lm.length === 1 ? "landmark" : "landmarks")}</span>` : ""}${inf.shack ? `<span class="g-mini">Killer Shack</span>` : ""}</div>
      <div class="gp-tips">${tips}</div></div></header>
    <section><h3><img src="${UIC("generators")}" alt="">${gt("Pontos importantes: onde nasce cada coisa", "Key points: where things spawn")}</h3>${lms}
      <p class="gp-note">${gt("Fonte: páginas oficiais de cada mapa (wiki). “Pode” = depende do sorteio da partida.", "Source: each map's official page (wiki). “May” = depends on the trial's random layout.")}</p></section>
    <section><h3><img src="${UIC("info")}" alt="">${gt("Regras deste tipo de mapa", "Rules for this kind of map")}</h3><div class="g-tips">${gMapGeneral(name).map(gTip).join("")}</div></section>
    ${ch ? `<section><h3><img src="${UIC("procedural")}" alt="">${gt("Mudanças oficiais no mapa", "Official changes to the map")}</h3><ul class="gp-ch">${ch}</ul></section>` : ""}`);
}
/* killers e survivors: cartões e popups */
function gKillerCard(k) {
  const c = WCHARS.K[k.name] || {}, out = gDelisted(k.name), sum = gByFold(KSUM, k.name);
  return `<article class="g-char click ${out ? "out" : ""}" data-gkiller="${esc(k.name)}" id="k-${gslug(k.name)}" tabindex="0"><header><img src="${esc(k.img)}" alt="" loading="lazy"><div><h4>${esc(kdn(k))}</h4><span class="faint">${esc(kpw(k) || k.power || "")}</span>
      <div class="g-prices">${gPrice(c, out)}</div></div></header>
    <div class="g-mchips">${c.speed ? `<span class="g-mini">${esc(gMetric(c.speed))}</span>` : ""}${c.tr ? `<span class="g-mini">TR ${esc(gMetric(c.tr))}</span>` : ""}${c.height ? `<span class="g-mini">${esc(gHeight(c.height))}</span>` : ""}</div>
    ${sum ? `<p class="g-sum">${esc(gt(sum[0], sum[1]))}</p>` : ""}${out ? `<span class="g-out">${esc(out)}</span>` : ""}
    <span class="g-more">${gt("Ver tudo sobre este killer", "See everything about this killer")} ›</span></article>`;
}
function gPerkFull(p) { return `<div class="gp-perk"><img src="${esc(p.img)}" alt=""><div><b>${esc(dn(p))}</b><div class="desc">${descHtml(p)}</div></div></div>`; }
function gKillerPop(name) {
  const k = killers.get(name) || DBD.killers.find((x) => fold(x.name) === fold(name));
  if (!k) return;
  const c = WCHARS.K[k.name] || {}, g = gKiller(k.name) || { with: [], vs: [] }, out = gDelisted(k.name), sum = gByFold(KSUM, k.name);
  const perks = DBD.perks.filter((p) => p.owner === k.name);
  gPop(`<header class="gp-head"><img class="gp-port" src="${esc(k.img)}" alt=""><div>
      <span class="gp-kicker">${esc(k.realName || "")}${c.alias ? " · " + esc(c.alias) : ""}</span><h2>${esc(kdn(k))}</h2>
      <div class="g-prices">${gPrice(c, out)}</div>${out ? `<span class="g-out">${esc(out)}</span>` : ""}
      <div class="g-mchips">${gChip("killer", gt("Poder", "Power"), kpw(k) || k.power)}${gChip("movement", gt("Velocidade", "Speed"), gMetric(c.speed))}${gChip("terror", gt("Raio de terror", "Terror radius"), gMetric(c.tr))}${gChip("height", gt("Altura", "Height"), gHeight(c.height))}${gChip("slash", gt("Arma", "Weapon"), c.weapon)}${gChip("entity", gt("Reino", "Realm"), c.realm)}${gChip("shrine", gt("Capítulo", "Chapter"), c.dlc)}${gChip("procedural", gt("Lançamento", "Release"), c.released)}</div>
      ${sum ? `<p class="g-sum big">${esc(gt(sum[0], sum[1]))}</p>` : ""}</div></header>
    <div class="gp-cols">
      <section><h3><img src="${UIC("killer")}" alt="">${gt("Como funciona o poder (texto oficial)", "How the power works (official text)")}</h3><div class="desc gp-power">${k.powerDesc || ""}</div></section>
      <section><h3><img src="${UIC("chase")}" alt="">${gt("Dicas", "Tips")}</h3>
        <h5 class="gp-h5 k">${gt("Jogando com", "Playing as")}</h5><ul class="gp-ul">${g.with.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        <h5 class="gp-h5 s">${gt("Jogando contra", "Playing against")}</h5><ul class="gp-ul">${g.vs.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>
    </div>
    ${perks.length ? `<section><h3><img src="${UIC("perks")}" alt="">${gt("Perks únicas (o P3 libera no Tier III para todos os killers)", "Unique perks (P3 unlocks them at Tier III for every killer)")}</h3><div class="gp-perks">${perks.map(gPerkFull).join("")}</div></section>` : ""}`);
}
function gSurvCard(s) {
  const c = WCHARS.S[s.name] || {}, out = gDelisted(s.name), perks = perksOfChar(s.name), sum = gByFold(SSUM, s.name);
  return `<article class="g-sv click ${out ? "out" : ""}" data-gsurv="${esc(s.name)}" tabindex="0"><img src="${esc(s.img)}" alt="" loading="lazy"><div><h4>${esc(s.name)}</h4>
    ${c.role ? `<span class="faint">${esc(c.role)}</span>` : ""}<div class="g-prices">${gPrice(c, out)}</div>${out ? `<span class="g-out">${esc(out)}</span>` : ""}
    ${perks.length ? gPerkChips(perks) : ""}${sum ? `<p class="g-sum">${esc(gt(sum[0], sum[1]))}</p>` : ""}<span class="g-more">${gt("Ver tudo", "See everything")} ›</span></div></article>`;
}
function gSurvPop(name) {
  const s = ROSTER.survivors.find((x) => x.name === name);
  if (!s) return;
  const c = WCHARS.S[s.name] || {}, out = gDelisted(s.name), perks = perksOfChar(s.name), sum = gByFold(SSUM, s.name);
  gPop(`<header class="gp-head"><img class="gp-port sv" src="${esc(s.img)}" alt=""><div>
      <span class="gp-kicker">${esc(c.role || "Survivor")}</span><h2>${esc(s.name)}</h2>
      <div class="g-prices">${gPrice(c, out)}</div>${out ? `<span class="g-out">${esc(out)}</span>` : ""}
      <div class="g-mchips">${gChip("shrine", gt("Capítulo", "Chapter"), c.dlc || gt("Jogo base", "Base game"))}${gChip("procedural", gt("Lançamento", "Release"), c.released)}${gChip("movement", gt("Velocidade", "Speed"), gt("4,0 m/s (igual a todos)", "4.0 m/s (same as everyone)"))}</div>
      ${sum ? `<p class="g-sum big">${esc(gt(sum[0], sum[1]))}</p>` : ""}</div></header>
    <section><h3><img src="${UIC("perks")}" alt="">${gt("Perks únicas (texto oficial; o P3 libera no Tier III para todos os survivors)", "Unique perks (official text; P3 unlocks them at Tier III for every survivor)")}</h3><div class="gp-perks">${perks.map(gPerkFull).join("") || `<p class="g-lead">${gt("Perks ainda não estão nos dados.", "Perks are not in the data yet.")}</p>`}</div></section>
    <section><h3><img src="${UIC("info")}" alt="">${gt("O que vale saber", "Worth knowing")}</h3><div class="g-tips">
      <div class="g-tip"><b>${gt("Aparência não muda nada", "Looks change nothing")}</b><p>${gt("Todos os survivors têm o mesmo tamanho, velocidade e hitbox; o que muda são as perks e os sons de dor de cada um.", "All survivors have the same size, speed and hitbox; what changes are the perks and each one's pain sounds.")}</p></div>
      <div class="g-tip"><b>${gt("Vale levar a P3?", "Worth taking to P3?")}</b><p>${gt("Só se você usa alguma das 3 perks acima em várias builds. Se for uma só, confira antes se ela aparece no Santuário dos Segredos.", "Only if you use one of the 3 perks above in several builds. If it's just one, first check whether it shows up at the Shrine of Secrets.")}</p></div>
    </div></section>`);
}
/* popup com fundo desfocado: fecha no X, clicando fora ou com Esc */
function gPop(html) {
  gClose();
  const v = document.createElement("div");
  v.className = "gpop-veil no-tr";
  v.innerHTML = `<div class="gpop" role="dialog" aria-modal="true"><button class="gpop-x" data-gclose aria-label="${gt("Fechar", "Close")}"><svg viewBox="0 0 10 10"><path d="M2 2l6 6M8 2 2 8" stroke="currentColor" stroke-width="1.4"/></svg>${gt("Fechar", "Close")}</button>${html}</div>`;
  v.addEventListener("click", (e) => { if (e.target === v || e.target.closest("[data-gclose]")) gClose(); });
  v.querySelectorAll("img[data-fb]").forEach((im) => im.addEventListener("error", () => { im.src = im.dataset.fb; im.classList.add("fb"); }, { once: true }));
  document.body.appendChild(v);
  v.querySelector(".gpop-x").focus();
}
function gClose() { document.querySelectorAll(".gpop-veil").forEach((x) => x.remove()); }
window.addEventListener("keydown", (e) => {
  if (!document.querySelector(".gpop-veil")) return;
  if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); gClose(); }
}, true);

function gBody() {
  const t = ui.gtab;
  const head = t === "bp" ? gBanner() : gStrip(t);
  if (t === "bp") return head + `<div class="g-notes">${GL.BP.notes.map((n) => `<p>${esc(n)}</p>`).join("")}</div>
    <section class="g-sec"><h3><img src="${UIC("bp")}" alt="">${gt("Como chegar ao P3 mais rápido", "How to reach P3 faster")}</h3><div class="g-tips">${GL.BP_TIPS.map(gTip).join("")}</div></section>`;
  if (t === "surv") return head + gGroups(GL.SURVIVOR);
  if (t === "kill") return head + gGroups(GL.KILLER);
  if (t === "numbers") return head + `<section class="g-sec"><div class="g-tips">${GL.NUMBERS.map(gTip).join("")}</div></section>`;
  if (t === "effects") return head + `<section class="g-sec"><div class="g-tips">${GL.EFFECTS.map((e) => `<div class="g-tip g-eff ${e.fix ? "bad" : ""}"><img src="${UIC(e.k)}" alt=""><div><b>${esc(e.t)}</b><p>${esc(e.d)}</p>${e.fix ? `<p class="g-fix"><b>${gt("Como remover", "How to remove")}</b>${esc(e.fix)}</p>` : ""}</div></div>`).join("")}</div></section>`;
  if (t === "recent") return head + `<section class="g-sec"><div class="g-tips">${GL.RECENT.map((r) => `<div class="g-tip"><b>${esc(r.v.includes("/") ? r.v : "Patch " + r.v)}</b><p>${esc(r.t)}</p></div>`).join("")}</div></section>`;
  if (t === "sources") return head + `<section class="g-sec"><p class="g-lead">${gt(`Conferido em ${GL.GUIDE_DATE} nas fontes oficiais abaixo. Os textos das dicas são próprios; nomes, valores, preços e mudanças vêm delas.`, `Checked on ${GL.GUIDE_DATE} against the official sources below. The tip texts are our own; names, values, prices and changes come from them.`)}</p><div class="g-tips">${GL.SOURCES.map((s) => `<div class="g-tip"><b>${esc(s.n)}</b><p class="mono">${esc(s.u)}</p></div>`).join("")}</div></section>`;
  if (t === "maps") return head + `<section class="g-sec"><h3><img src="${UIC("entity")}" alt="">${gt("Regras que valem para vários mapas", "Rules that apply to many maps")}</h3><div class="g-tips">${GL.MAPS_GENERAL.map(gTip).join("")}</div></section>`
    + GL.MAPS.map((r) => `<section class="g-sec"><h3 class="g-realm">${esc(r.realm)}</h3><div class="g-maps">${r.maps.map((m) => gMap(m, r.realm)).join("")}</div></section>`).join("");
  if (t === "killers") return head + `<section class="g-sec"><div class="g-chars">${DBD.killers.map(gKillerCard).join("")}</div></section>`;
  if (t === "survivors") return head + `<section class="g-sec"><div class="g-svs">${ROSTER.survivors.map(gSurvCard).join("")}</div></section>`;
  return "";
}
// busca: procura em todas as abas e mostra só o que bate
function gSearch(q) {
  const f = fold(q), hit = (s) => fold(s).includes(f), out = [];
  const add = (tab, title, text, open) => out.push({ tab, title, text, open });
  for (const tp of GL.BP_TIPS) if (hit(tp.t + " " + tp.d)) add("bp", tp.t, tp.d);
  for (const [tab, groups] of [["surv", GL.SURVIVOR], ["kill", GL.KILLER]]) for (const g of groups) for (const tp of g.tips) if (hit(tp.t + " " + tp.d + " " + g.g)) add(tab, tp.t, tp.d);
  for (const tp of GL.NUMBERS) if (hit(tp.t + " " + tp.d)) add("numbers", tp.t, tp.d);
  for (const e of GL.EFFECTS) if (hit(e.t + " " + e.d + " " + (e.fix || ""))) add("effects", e.t, e.d + (e.fix ? " " + gt("Como remover: ", "How to remove: ") + e.fix : ""));
  for (const tp of GL.MAPS_GENERAL) if (hit(tp.t + " " + tp.d)) add("maps", tp.t, tp.d);
  for (const r of GL.MAPS) for (const m of r.maps) if (hit(r.realm + " " + m.n + " " + m.d.join(" "))) add("maps", m.n + " (" + r.realm + ")", m.d.join(" ").replace(/\b[SK]:\s*/g, ""), `data-gmap="${esc(m.n)}"`);
  for (const k of DBD.killers) { const g = gKiller(k.name); if (g && hit(k.name + " " + kdn(k) + " " + (k.power || "") + " " + g.with.join(" ") + " " + g.vs.join(" "))) add("killers", kdn(k), gt("Com: ", "As: ") + g.with.join(" ") + gt(" Contra: ", " Against: ") + g.vs.join(" "), `data-gkiller="${esc(k.name)}"`); }
  for (const c of ROSTER.survivors) { const ps = perksOfChar(c.name); if (hit(c.name + " " + ps.map((p) => p.name + " " + dn(p)).join(" "))) add("survivors", c.name, gt("P3 libera: ", "P3 unlocks: ") + ps.map(dn).join(", "), `data-gsurv="${esc(c.name)}"`); }
  for (const r of GL.RECENT) if (hit(r.v + " " + r.t)) add("recent", r.v.includes("/") ? r.v : "Patch " + r.v, r.t);
  const name = Object.fromEntries(G_TABS.map(([k, , l, le]) => [k, gt(l, le)]));
  return out.length ? `<section class="g-sec"><p class="g-lead">${gt(`${out.length} resultado(s) para “${esc(q)}”.`, `${out.length} result(s) for “${esc(q)}”.`)}</p><div class="g-tips">${out.map((r) => `<div class="g-tip ${r.open ? "click" : ""}" ${r.open || ""}><button class="g-tag" data-gjump="${r.tab}">${esc(name[r.tab])}</button><b>${esc(r.title)}</b><p>${esc(r.text)}</p>${r.open ? `<span class="g-more">${gt("Ver detalhes", "See details")} ›</span>` : ""}</div>`).join("")}</div></section>`
    : `<section class="g-sec"><p class="g-lead">${gt(`Nada encontrado para “${esc(q)}”.`, `Nothing found for “${esc(q)}”.`)}</p></section>`;
}
function renderInfoBody() {
  GL = I18N.lang === "en" ? G_EN : G;
  const b = $("#gbody");
  if (!b) return;
  b.innerHTML = ui.gq.trim() ? gSearch(ui.gq.trim()) : gBody();
  b.querySelectorAll("img[data-fb]").forEach((im) => im.addEventListener("error", () => { im.src = im.dataset.fb; im.classList.add("fb"); }, { once: true }));
  document.querySelectorAll(".g-tab").forEach((x) => x.classList.toggle("on", !ui.gq.trim() && x.dataset.gtab === ui.gtab));
}
function renderInfo() {
  GL = I18N.lang === "en" ? G_EN : G;
  $("#stage").innerHTML = `<div class="home guide fade no-tr"><div class="home-in">
    <h1><img class="h1-ic" src="${UIC("bloodpoints")}" alt="">${gt("Informações Gerais", "General Info")}${helpBtn("info")}</h1>
    <p class="lead">${gt(`Dicas práticas de quem joga muito, sem repetir as dicas da tela de carregamento. Conferidas nas fontes oficiais em ${GL.GUIDE_DATE}.`, `Practical tips from players who play a lot, without repeating the loading screen tips. Checked against the official sources on ${GL.GUIDE_DATE}.`)}</p>
    <div class="g-bar"><div class="g-tabs" role="tablist">${G_TABS.map(([k, ic, l, le]) => `<button class="g-tab" data-gtab="${k}" role="tab"><img src="${UIC(ic)}" alt="">${gt(l, le)}</button>`).join("")}</div>
      <div class="search g-search"><svg viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10.4 10.4 14 14" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
        <input class="field" id="gsearch" placeholder="${gt("Buscar dica, mapa, killer, perk…", "Search tip, map, killer, perk…")}" value="${esc(ui.gq)}" spellcheck="false"></div></div>
    <div id="gbody"></div>
  </div></div>`;
  renderInfoBody();
}
function renderList() {
  const all = profilesOf(ui.role);
  const q = fold(ui.listQ.trim());
  const tagsAll = allTags(all);
  if (ui.listTag && !tagsAll.some(([t]) => t === ui.listTag)) ui.listTag = null;
  let list = q ? all.filter((p) => fold(p.name + " " + (p.notes || "") + " " + (p.tags || []).join(" ")).includes(q)) : all;
  if (ui.listTag) list = list.filter((p) => (p.tags || []).includes(ui.listTag));
  const name = ui.role === "S" ? "Survivor" : "Killer";
  const sort = (store.prefs && store.prefs.sort) || "recent";
  $("#stage").innerHTML = `<div class="home list fade"><div class="home-in">
    <h1><img class="h1-ic" src="${UIC(ui.role === "S" ? "survivor" : "killer")}" alt="">${name}${helpBtn("list")}</h1>
    <p class="lead">${all.length ? "Abra um perfil salvo ou crie um novo. Fixe os favoritos com o alfinete." : "Você ainda não tem perfis aqui. Crie o primeiro ou importe uma build."}</p>
    <div class="ltools">
      <div class="search"><svg viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10.4 10.4 14 14" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
        <input class="field" id="lsearch" placeholder="Buscar perfil (nome ou notas)…" value="${esc(ui.listQ)}" spellcheck="false"></div>
      <label class="lsort">Ordem <select class="field" id="lsort">
        <option value="recent" ${sort === "recent" ? "selected" : ""}>Mais recentes</option>
        <option value="old" ${sort === "old" ? "selected" : ""}>Mais antigos</option>
        <option value="name" ${sort === "name" ? "selected" : ""}>Nome (A-Z)</option>
        <option value="manual" ${sort === "manual" ? "selected" : ""}>Minha ordem (arrastar)</option></select></label>
      <span style="flex:1"></span>
      <button class="btn" data-act="import">${SHARE}Importar build</button>
      <button class="btn" data-act="compare" ${all.length < 2 ? "disabled" : ""}>Comparar</button>
      <button class="btn" data-act="backup" title="Salva todos os perfis na pasta Documentos › DBD Builds">Backup</button>
      <button class="btn" data-act="restore" title="Carrega um backup salvo">Restaurar</button>
      ${ui.role === "S" ? `<button class="btn" data-act="teams" title="Builds de equipe: junte até 4 builds de Survivor e veja o que o grupo cobre">Times (SWF)</button>` : ""}
      <button class="btn ${ui.sel ? "primary" : ""}" data-act="select" title="Selecionar vários perfis para fixar, etiquetar, salvar ou excluir de uma vez">Selecionar</button>
    </div>
    ${tagsAll.length ? `<div class="ltags"><span class="flab">Etiquetas${helpBtn("tags")}</span><button class="fchip ${ui.listTag ? "" : "on"}" data-ltag="">Todas</button>${tagsAll.map(([t, n]) => `<button class="fchip no-tr ${ui.listTag === t ? "on" : ""}" data-ltag="${esc(t)}">${esc(t)} <i>${n}</i></button>`).join("")}</div>` : ""}
    ${batchBar()}
    <div class="pgrid ${ui.sel ? "selecting" : ""}">
      <button class="pcard pnew" data-act="new"><span class="pnew-plus">${PLUS}</span><span>Criar novo perfil</span></button>
      ${list.map(profCard).join("")}
    </div>${q && !list.length ? `<p class="inv-hint">Nenhum perfil com “${esc(ui.listQ)}”.</p>` : ""}</div><div class="gfoot">${BACK}</div></div>`;
}

/* ───────────── editor de build ───────────── */
const PLUS = `<svg viewBox="0 0 16 16"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="2" stroke-linecap="square"/></svg>`;
const PEN = `<svg viewBox="0 0 16 16"><path d="M10.5 2.5l3 3L6 13H3v-3z M9 4l3 3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
const CHECK = `<svg viewBox="0 0 12 12"><path d="M2.5 6.2 5 8.6 9.6 3.6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`;
const IMGICON = `<svg viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="10" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2.5 12l3.5-4 3 3 2-2 2.5 3" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="11" cy="6" r="1.2" fill="currentColor"/></svg>`;
const PIN = `<svg viewBox="0 0 16 16"><path d="M5 2h6l-1 4 3 3H3l3-3zM8 9v5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
const LOCK = `<svg viewBox="0 0 16 16"><rect x="3.5" y="7" width="9" height="7" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;
const DICE = `<svg viewBox="0 0 16 16"><rect x="2.5" y="2.5" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="5.5" cy="5.5" r="1.1" fill="currentColor"/><circle cx="10.5" cy="10.5" r="1.1" fill="currentColor"/><circle cx="8" cy="8" r="1.1" fill="currentColor"/></svg>`;
const SHARE = `<svg viewBox="0 0 16 16"><path d="M8 10V2M5 5l3-3 3 3M3 9v5h10V9" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;
const UNDO = `<svg viewBox="0 0 16 16"><path d="M4 6h6a3.5 3.5 0 0 1 0 7H6M4 6l3-3M4 6l3 3" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;
const REDO = `<svg viewBox="0 0 16 16"><path d="M12 6H6a3.5 3.5 0 0 0 0 7h4M12 6 9 3M12 6 9 9" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;
const XSVG = `<svg viewBox="0 0 10 10"><path d="M2 2l6 6M8 2 2 8" stroke="currentColor" stroke-width="1.6"/></svg>`;

const SLOT_IC = (key) => key.startsWith("perk") ? "perks" : key.startsWith("addon") ? "addons" : key === "offering" ? "offerings" : key === "killer" ? "killer" : "items";
function slotHtml(key, shape, content, caption, extraCls = "", attrs = "", sub = "") {
  const filled = !!content;
  const locked = ui.locks.has(key);
  return `<div class="perk-col"><button class="slot ${shape} ${extraCls} ${ui.slot === key ? "on" : ""} ${locked ? "locked" : ""}" data-slot="${key}" aria-label="${esc(caption || "Vazio")}" ${attrs}>
      ${filled ? content : `<span class="empty"><img src="${UIC(SLOT_IC(key))}" alt=""></span>`}
      ${filled ? `<span class="x" data-clear="${key}" title="Remover">${XSVG}</span>` : ""}
      ${filled ? `<span class="lk ${locked ? "on" : ""}" data-lock="${key}" title="${locked ? "Destravar" : "Travar: a build aleatória não muda este espaço"}">${LOCK}</span>` : ""}
    </button><span class="slot-cap">${esc(caption || "")}</span>${sub}</div>`;
}
// 9. atributos oficiais do killer
const HEIGHT_PT = { tall: "alta", average: "média", short: "baixa" };
const DIFF_PT = { easy: "fácil", intermediate: "intermediária", hard: "difícil", veryhard: "muito difícil" };
function killerStats(k, compact) {
  if (!k) return "";
  const sp = k.speed ? `${String(k.speed).replace(".", ",")} m/s (${Math.round(k.speed / 4 * 100)} %)` : "?";
  const tr = k.terror ? `${k.terror} m` : "variável";
  if (compact) return `<span class="kstats">${sp} · ${tr}</span>`;
  return `<div class="kattr"><span><b>Velocidade</b>${sp}</span><span><b>Raio de terror</b>${tr}</span><span><b>Altura</b>${HEIGHT_PT[k.height] || k.height || "?"}</span><span><b>Dificuldade</b>${DIFF_PT[k.difficulty] || k.difficulty || "?"}</span></div>`;
}

function renderBuilder() {
  const d = ui.draft;
  const K = d.role === "K";
  const item = d.item && byName.items.get(d.item);
  const killer = d.killer && killers.get(d.killer);
  const addonsOn = K ? !!killer : !!item;
  const mainSlot = K
    ? slotHtml("killer", "killer-slot", killer ? killerTile(killer) : "", killer ? kdn(killer) : "Escolher killer", "", "", killer ? killerStats(killer, true) : "")
    : slotHtml("item", "sq", item ? tile("items", item) : "", item ? dn(item) : "Item");
  const addonSlots = [0, 1].map((i) => {
    const a = d.addons[i] && byName.addons.get(d.addons[i]);
    return slotHtml("addon" + i, "sq small", a ? tile("addons", a) : "", a ? dn(a) : "", addonsOn ? "" : "disabled");
  }).join("");
  const off = d.offering && byName.offerings.get(d.offering);
  const perks = d.perks.map((n, i) => {
    const p = n && byName.perks.get(n);
    const tiers = `<div class="tiers ${p ? "" : "hidden"}">${[1, 2, 3].map((t) => `<button class="t${t} ${d.tiers[i] === t ? "on" : ""}" data-tier="${i}:${t}" title="Tier ${"I".repeat(t)}">${"I".repeat(t)}</button>`).join("")}</div>`;
    return slotHtml("perk" + i, "dia", p ? tile("perks", p, d.tiers[i]) : "", p ? dn(p) : "", "", p ? `draggable="true" data-drag="${i}"` : `data-drag="${i}"`).replace(/<\/div>$/, tiers + "</div>");
  }).join("");

  $("#stage").innerHTML = `<div class="builder">
    <section class="b-main">
      <div class="b-head">
        ${BACK}
        ${K ? "" : charSlot(d)}
        <input class="name" id="bname" value="${esc(d.name)}" maxlength="60" placeholder="Nome do perfil" spellcheck="false">
        ${isDirty() ? `<span class="dirty">não salvo</span>` : ""}
        <div class="b-acts"><button class="btn" data-act="search" title="Pesquisar por nome (Ctrl+F)"><svg viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10.4 10.4 14 14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg><span class="bl">Pesquisar</span><kbd>Ctrl F</kbd></button>
        <button class="btn" data-act="random" title="Build aleatória (os espaços travados ficam como estão)">${DICE}<span class="bl">Aleatória</span></button>
        <button class="btn primary gready" data-act="save"><svg viewBox="0 0 16 16"><path d="m2.5 8.5 3.5 3.5 7.5-8" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>Salvar</button>
        <button class="btn ghost icon" data-act="share" title="Compartilhar / exportar esta build">${SHARE}</button>
        <button class="btn ghost icon" data-act="image" title="Salvar a build como imagem (PNG)">${IMGICON}</button>
        ${invoke ? `<button class="btn ghost icon" data-act="mini" title="Mini janela: a build sempre por cima, para consultar durante a partida">${MINIICON}</button>` : ""}
        <button class="btn" data-act="rename" title="Editar nome do perfil">${PEN}<span class="bl">Editar</span></button>
        <button class="btn ghost icon" data-act="dup" title="Duplicar perfil"><svg viewBox="0 0 16 16"><rect x="5" y="5" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M3 10.5V4a1 1 0 0 1 1-1h6.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></button>
        <button class="btn ghost icon help-b" data-help="builder" title="Ajuda: como funciona" aria-label="Ajuda: como funciona">?</button>
        <button class="btn ghost icon danger" data-act="del" title="Excluir perfil"><svg viewBox="0 0 16 16"><path d="M3.5 4.5h9M6.5 4.5V3h3v1.5M5 4.5l.6 8.5h4.8l.6-8.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg></button></div>
      </div>
      <div class="loadout"><div class="lo-tools"><button class="btn ghost icon" data-act="undo" title="Desfazer (Ctrl+Z)" ${ui.undo.length ? "" : "disabled"}>${UNDO}</button><button class="btn ghost icon" data-act="redo" title="Refazer (Ctrl+Y)" ${ui.redo.length ? "" : "disabled"}>${REDO}</button></div>
        <div class="lo-sec"><h5>${K ? "Killer" : "Item"}${helpBtn(K ? "killer" : "item")}</h5><div class="lo-row">${mainSlot}</div></div>
        <div class="lo-sep"></div>
        <div style="display:flex;gap:34px">
          <div class="lo-sec"><h5>Add-ons${helpBtn("addons")}</h5><div class="lo-row" style="gap:14px">${addonSlots}</div></div>
          <div class="lo-sec"><h5>Oferenda${helpBtn("offering")}</h5><div class="lo-row">${slotHtml("offering", "hex", off ? tile("offerings", off) : "", off ? dn(off) : "")}</div></div>
        </div>
        <div class="lo-perks"><h5>Perks${helpBtn("perks")} <small class="hint">arraste para reordenar</small></h5><div class="lo-row">${perks}</div></div>
      </div>
      <div class="inv" id="inv"></div>
    </section>
    <aside class="sum" id="sum"></aside>
  </div>`;
  renderInventory();
  renderSummary();
}

/* opções do slot ativo */
function optionsFor(slot) {
  const d = ui.draft;
  if (slot === "item") return { kind: "items", list: DBD.items, title: "Itens" };
  if (slot === "offering") return { kind: "offerings", list: DBD.offerings.filter((o) => o.role === "both" || o.role === d.role), title: "Oferendas" };
  if (slot && slot.startsWith("perk")) return { kind: "perks", list: DBD.perks.filter((p) => p.role === d.role), title: "Perks" };
  if (slot && slot.startsWith("addon")) {
    if (d.role === "K") {
      if (!d.killer) return { kind: "addons", list: [], title: "Add-ons", hint: "Escolha um killer primeiro: os add-ons dependem do poder dele." };
      return { kind: "addons", list: DBD.addons.filter((a) => a.role === "K" && a.killer === d.killer), title: `Add-ons ${deK(d.killer)}` };
    }
    const it = d.item && byName.items.get(d.item);
    if (!it) return { kind: "addons", list: [], title: "Add-ons", hint: "Escolha um item primeiro: cada item só aceita os add-ons da categoria dele." };
    const list = DBD.addons.filter((a) => a.role === "S" && a.category === it.category);
    return { kind: "addons", list, title: `Add-ons de ${CAT_PT[it.category] || it.category}`, hint: list.length ? null : `${CAT_PT[it.category] || it.category} não aceitam add-ons no jogo.` };
  }
  if (slot === "killer") return { kind: "killers", list: DBD.killers, title: "Killers" };
  return null;
}
const RAR_ORDER = { visceral: 0, "very-rare": 1, rare: 2, uncommon: 3, common: 4, event: 5, limited: 6, unused: 7 };

function filterChips(o) {
  if (o.kind === "items") {
    const cats = [...new Set(DBD.items.map((i) => i.category))];
    return [["all", "Todos"], ...cats.map((c) => [c, CAT_PT[c] || c])];
  }
  if (o.kind === "perks") return [["all", "Todas"], ["general", "Gerais"], ["unique", "Únicas"]];
  if (o.kind === "offerings") return [["all", "Todas"], ["mine", ui.draft.role === "S" ? "Só Survivor" : "Só Killer"], ["both", "Ambos os lados"]];
  return null;
}

function renderInventory() {
  const box = $("#inv");
  if (!box) return;
  const o = optionsFor(ui.slot);
  if (!o) {
    box.innerHTML = `<div class="inv-hint">Clique em um espaço acima (${ui.draft.role === "K" ? "killer" : "item"}, add-on, oferenda ou perk) para ver as opções com a descrição completa.</div>`;
    return;
  }
  const d = ui.draft;
  const q = fold(ui.search.trim());
  let list = o.list;
  if (o.kind === "items" && ui.filter !== "all") list = list.filter((e) => e.category === ui.filter);
  if (o.kind === "perks" && ui.filter === "general") list = list.filter((e) => !e.owner);
  if (o.kind === "perks" && ui.filter === "unique") list = list.filter((e) => e.owner);
  if (o.kind === "offerings" && ui.filter === "mine") list = list.filter((e) => e.role === d.role);
  if (o.kind === "offerings" && ui.filter === "both") list = list.filter((e) => e.role === "both");
  // 7. só o que eu tenho
  const own = o.kind === "perks" || o.kind === "killers" ? owned(o.kind) : null;
  if (own && ui.ownedOnly) list = list.filter((e) => own.has(e.name));
  // 4. filtro por função (perks e add-ons)
  const tagCounts = {};
  if (o.kind === "perks" || o.kind === "addons") {
    for (const e of list) for (const t of (e._tags ||= tagsOf(e, d.role))) tagCounts[t] = (tagCounts[t] || 0) + 1;
    if (ui.tag && tagCounts[ui.tag]) list = list.filter((e) => e._tags.includes(ui.tag));
  }
  // 8. filtro por estado (Haste, Exhausted, Exposed...)
  const stCounts = {};
  if (o.kind !== "killers") {
    for (const e of list) for (const st of (e._st ||= statusesOf(e))) stCounts[st] = (stCounts[st] || 0) + 1;
    if (ui.status && stCounts[ui.status]) list = list.filter((e) => e._st.includes(ui.status));
  }
  if ((o.kind === "addons" || o.kind === "items") && !q) list = [...list].sort((a, b) => (RAR_ORDER[a.rarity] ?? 9) - (RAR_ORDER[b.rarity] ?? 9) || dn(a).localeCompare(dn(b)));
  // perks e oferendas em ordem alfabética do nome que aparece na tela (pt ou en)
  else if ((o.kind === "perks" || o.kind === "offerings") && !q) list = [...list].sort((a, b) => dn(a).localeCompare(dn(b), LANG.names === "pt" ? "pt-BR" : "en"));
  if (q) {
    const byNameHit = list.filter((e) => fold(e.name + " " + (e.name_pt || "") + " " + (e.owner || "") + " " + ownerDn(e.owner)).includes(q));
    const byText = list.filter((e) => !byNameHit.includes(e) && fold(e.text).includes(q));
    byNameHit.sort((a, b) => (fold(dn(a)).startsWith(q) ? 0 : 1) - (fold(dn(b)).startsWith(q) ? 0 : 1));
    list = byNameHit.concat(byText);
  }

  const chips = filterChips(o);
  const cur = currentValue(ui.slot);
  const taken = takenSet(ui.slot);
  let rows;
  if (o.kind === "killers") {
    const k = d.killer && killers.get(d.killer);
    rows = (k ? `<div class="power-desc"><h6>${esc(kpw(k))} · poder ${esc(deK(k.name))}${helpBtn("killer")}</h6>${killerStats(k)}<div class="desc">${k.powerDesc}</div></div>` : "") +
      `<div class="kgrid">${list.filter((k) => !q || fold(k.name + " " + (k.name_pt || "") + " " + k.realName + " " + k.power + " " + (k.power_pt || "")).includes(q)).map((k) => `
        <button class="kcard ${d.killer === k.name ? "on" : ""}" data-pick="${esc(k.name)}">${killerTile(k)}<span class="own ${own.has(k.name) ? "on" : ""}" data-own="killers|${esc(k.name)}" role="button" title="${own.has(k.name) ? "Tenho este killer (clique para desmarcar)" : "Marcar: tenho este killer"}">${CHECK}</span><b>The ${esc(k.name)}</b><span>${esc(k.power)}</span>${killerStats(k, true)}${k.isNew ? `<span class="rar new">Novo</span>` : ""}</button>`).join("")}</div>`;
  } else {
    rows = list.map((e) => {
      const isTaken = taken.has(e.name);
      const sub = o.kind === "perks" ? (e.owner ? `Perk de ${esc(ownerDn(e.owner))}` : "Perk geral")
        : o.kind === "items" ? esc(CAT_PT[e.category] || e.category)
        : o.kind === "offerings" ? (e.role === "both" ? "Survivor e Killer" : e.role === "S" ? "Survivor" : "Killer") : "";
      const tier = ui.slot.startsWith("perk") ? d.tiers[+ui.slot.slice(4)] : 3;
      return `<button class="opt ${cur === e.name ? "on" : ""} ${isTaken ? "taken" : ""}" data-pick="${esc(e.name)}" ${isTaken ? 'title="Já equipado em outro espaço"' : ""}>
        <span class="o-ic">${tile(o.kind, e, tier)}${own ? `<span class="own ${own.has(e.name) ? "on" : ""}" data-own="perks|${esc(e.name)}" role="button" title="${own.has(e.name) ? "Tenho esta perk (clique para desmarcar)" : "Marcar: tenho esta perk"}">${CHECK}</span>` : ""}</span>
        <span class="o-name"><b>${esc(dn(e))}</b>${o.kind !== "perks" ? `<span class="rar ${e.rarity}">${RAR_PT[e.rarity] || e.rarity}</span>` : ""}${e.isNew ? `<span class="rar new">Novo · texto em inglês</span>` : e.changed ? `<span class="rar new">Mudou no patch · inglês</span>` : ""}<span>${sub}</span></span>
        <span class="o-desc desc">${e.desc}</span>${optTerms(e)}</button>`;
    }).join("");
  }
  box.innerHTML = `
    <div class="inv-head"><h5>Inventário / <b>${esc(o.title)}</b>${helpBtn("inventory")}</h5><span class="count">${o.kind === "killers" ? DBD.killers.length : list.length}</span>
      <div class="search"><svg viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10.4 10.4 14 14" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
      <input class="field" id="isearch" placeholder="Buscar pelo nome (ou pelo efeito)…" value="${esc(ui.search)}" spellcheck="false"></div></div>
    ${chips || own ? `<div class="inv-filters">${(chips || []).map(([v, l]) => `<button class="fchip ${ui.filter === v ? "on" : ""}" data-filter="${esc(v)}">${esc(l)}</button>`).join("")}${own ? `<span class="fsep"></span><button class="fchip ${ui.ownedOnly ? "on" : ""}" data-owned-only>${o.kind === "perks" ? "Só as minhas" : "Só os meus"} <i>${own.size}</i></button><button class="fchip ghost" data-own-all="${o.kind}" title="Marca como seus todos os itens listados agora">Marcar listados</button>` : ""}</div>` : ""}
    ${Object.keys(tagCounts).length ? `<div class="inv-filters tags"><label class="flab" for="tagsel">Função</label><select class="field tagsel ${ui.tag ? "on" : ""}" id="tagsel"><option value="">Todas as funções</option>${Object.entries(TAGS).filter(([t]) => tagCounts[t]).map(([t, g]) => `<option value="${t}" ${ui.tag === t ? "selected" : ""}>${esc(g.label)} (${tagCounts[t]})</option>`).join("")}</select>${ui.tag ? `<button class="fchip ghost" data-tag="${ui.tag}">Limpar</button>` : ""}<span style="flex:1"></span><button class="fchip" data-act="ranking" title="Todas as peças que dão um efeito, do maior para o menor valor">Ranking por efeito</button></div>` : ""}
    ${Object.keys(stCounts).length ? `<div class="inv-filters tags"><label class="flab" for="statsel">Estado</label><select class="field tagsel ${ui.status ? "on" : ""}" id="statsel"><option value="">Todos os estados</option>${STATUS_LIST.filter((st) => stCounts[st]).map((st) => `<option value="${st}" ${ui.status === st ? "selected" : ""}>${st} (${stCounts[st]})</option>`).join("")}</select>${ui.status ? `<button class="fchip ghost" data-status="">Limpar</button>` : ""}</div>` : ""}
    <div class="inv-list">${o.hint && !list.length ? `<div class="inv-hint">${esc(o.hint)}</div>` : rows || `<div class="inv-hint">Nada encontrado para “${esc(ui.search)}”.</div>`}</div>`;
}

function currentValue(slot) {
  const d = ui.draft;
  if (!slot) return null;
  if (slot === "item") return d.item;
  if (slot === "killer") return d.killer;
  if (slot === "offering") return d.offering;
  if (slot.startsWith("addon")) return d.addons[+slot.slice(5)];
  if (slot.startsWith("perk")) return d.perks[+slot.slice(4)];
  return null;
}
function takenSet(slot) {
  const d = ui.draft;
  if (slot && slot.startsWith("perk")) return new Set(d.perks.filter((p, i) => p && "perk" + i !== slot));
  if (slot && slot.startsWith("addon")) return new Set(d.addons.filter((a, i) => a && "addon" + i !== slot));
  return new Set();
}

function pick(name) {
  const d = ui.draft;
  if (takenSet(ui.slot).has(name)) { toast("Esse já está equipado em outro espaço."); return; }
  pushUndo();
  const s = ui.slot;
  if (takenSet(s).has(name)) { toast("Esse já está equipado em outro espaço."); return; }
  if (s === "item") {
    const old = d.item && byName.items.get(d.item);
    const nu = byName.items.get(name);
    d.item = name;
    if (!old || old.category !== nu.category) {
      if (d.addons.some(Boolean)) toast("Add-ons removidos: não servem na nova categoria de item.");
      d.addons = [null, null];
    }
    ui.slot = "addon0"; ui.search = ""; ui.filter = "all";
  } else if (s === "killer") {
    if (d.killer !== name && d.addons.some(Boolean)) toast("Add-ons removidos: são do poder do killer anterior.");
    if (d.killer !== name) d.addons = [null, null];
    d.killer = name;
    ui.slot = "addon0"; ui.search = ""; ui.filter = "all";
  } else if (s === "offering") d.offering = name;
  else if (s.startsWith("addon")) {
    d.addons[+s.slice(5)] = name;
    if (s === "addon0" && !d.addons[1]) ui.slot = "addon1";
  } else if (s.startsWith("perk")) {
    const i = +s.slice(4);
    d.perks[i] = name;
    const next = d.perks.findIndex((p) => !p);
    if (next >= 0) ui.slot = "perk" + next;
  }
  renderBuilder();
}
function clearSlot(s) {
  const d = ui.draft;
  pushUndo();
  ui.locks.delete(s);
  if (s === "item") { d.item = null; d.addons = [null, null]; }
  else if (s === "killer") { d.killer = null; d.addons = [null, null]; }
  else if (s === "offering") d.offering = null;
  else if (s.startsWith("addon")) d.addons[+s.slice(5)] = null;
  else if (s.startsWith("perk")) d.perks[+s.slice(4)] = null;
  renderBuilder();
}

/* ───────────── resumo: bônus combinados ───────────── */
function equipped() { return equippedOf(ui.draft); }
// totais de uma build salva (mesma regra do painel lateral), os melhores primeiro
function totalsOf(d) {
  const groups = new Map();
  for (const x of equippedOf(d)) (x.e.mods || []).forEach((m, mi) => {
    const key = `${x.slot}|${x.e.name}|${mi}`;
    if (!groups.has(m.stat)) groups.set(m.stat, []);
    groups.get(m.stat).push({ v: modValue(m, x.tier), exempt: x.kind === "addons", on: !(d.off || {})[key] });
  });
  return [...groups.entries()].map(([stat, cs]) => ({ stat, total: combine(cs).total })).filter((t) => Math.abs(t.total) > 1e-9).sort((a, b) => b.total - a.total);
}
function equippedOf(d) {
  const out = [];
  if (d.role === "S" && d.item && byName.items.get(d.item)) out.push({ kind: "items", e: byName.items.get(d.item), label: "Item", tier: 3, slot: "item" });
  d.addons.forEach((n, i) => { const a = n && byName.addons.get(n); if (a) out.push({ kind: "addons", e: a, label: "Add-on", tier: 3, slot: "addon" + i }); });
  if (d.offering && byName.offerings.get(d.offering)) out.push({ kind: "offerings", e: byName.offerings.get(d.offering), label: "Oferenda", tier: 3, slot: "offering" });
  d.perks.forEach((n, i) => { const p = n && byName.perks.get(n); if (p) out.push({ kind: "perks", e: p, label: "Perk", tier: d.tiers[i], slot: "perk" + i }); });
  return out;
}
function modValue(m, tier) {
  if (m.v.length === 1) return m.v[0];
  return m.v[Math.min(tier, m.v.length) - 1];
}
// 6. perfil da build: quanto cada função aparece nas peças equipadas
function profileBars(d, eq) {
  const score = {};
  for (const x of eq) {
    const w = x.kind === "perks" ? 1 : x.kind === "items" ? 0.75 : x.kind === "addons" ? 0.5 : 0.25;
    for (const t of (x.e._tags ||= tagsOf(x.e, d.role))) score[t] = (score[t] || 0) + w;
  }
  const rows = Object.entries(score).sort((a, b) => b[1] - a[1]).slice(0, 7);
  if (!rows.length) return "";
  const max = Math.max(...rows.map((r) => r[1]), 2);
  return `<div class="ov-sec"><h6>Perfil da build${helpBtn("profile")}</h6>${rows.map(([t, v]) => `<div class="pbar"><span>${esc(TAGS[t].label)}</span><i><b style="width:${Math.round(v / max * 100)}%"></b></i><em>${String(Math.round(v * 10) / 10).replace(".", ",")}</em></div>`).join("")}<p class="ov-foot">Perk = 1 ponto, item 0,75, add-on 0,5, oferenda 0,25, por função que a peça cobre.</p></div>`;
}
// 6. notas do perfil
function notesBlock() {
  return `<div class="sum-block"><h5>Notas${helpBtn("notes")}</h5><textarea class="field notes" id="bnotes" maxlength="1000" placeholder="Estratégia, quando usar, contra quem…" spellcheck="false">${esc(ui.draft.notes || "")}</textarea></div>`;
}
function renderSummary() {
  const box = $("#sum");
  if (!box) return;
  const d = ui.draft;
  const eq = equipped();
  const killer = d.role === "K" && d.killer && killers.get(d.killer);
  if (!eq.length && !killer) {
    box.innerHTML = notesBlock() + tagsBlock() + `<div class="sum-block"><h5>Resumo da build${helpBtn("overview")}</h5><p class="sum-empty">Equipe perks, ${d.role === "K" ? "killer" : "item"}, add-ons e oferenda. Aqui aparece a soma de todos os bônus da combinação e a descrição completa de cada peça.</p></div>`;
    return;
  }
  // agrupa os modificadores por stat
  const groups = new Map();
  for (const x of eq) {
    (x.e.mods || []).forEach((m, mi) => {
      const key = `${x.slot}|${x.e.name}|${mi}`;
      const v = modValue(m, x.tier);
      if (!groups.has(m.stat)) groups.set(m.stat, []);
      groups.get(m.stat).push({ key, v, exempt: x.kind === "addons", on: !d.off[key], who: dn(x.e), label: x.label, text: m.text });
    });
  }
  // um "healing speed" genérico também conta para cura altruísta e autocura
  const gen = groups.get("healing speed");
  const specific = ["altruistic healing speed", "self-healing speed"].filter((s) => groups.has(s));
  if (gen && specific.length) {
    for (const s of specific) groups.get(s).push(...gen.map((c) => ({ ...c })));
    groups.delete("healing speed");
  }
  const stats = [...groups.entries()].sort((a, b) => b[1].length - a[1].length || statName(a[0]).localeCompare(statName(b[0])));
  const chk = (on) => `<span class="chk ${on ? "on" : ""}"><svg viewBox="0 0 12 12"><path d="M2.5 6.2 5 8.6 9.6 3.6"/></svg></span>`;
  const statHtml = stats.map(([stat, cs]) => {
    const r = combine(cs);
    const naive = naiveSum(cs);
    const differs = Math.abs(naive - r.total) > 1e-6;
    const rows = cs.map((c, i) => {
      const p = r.parts[i];
      const tag = !c.on ? "desligado" : c.exempt ? "add-on: sem redução" : p.rank === null ? "" : p.rank === 0 ? "maior valor: 100 %" : `${p.rank + 1}º maior: ${String(drWeight(p.rank) * 100).replace(".", ",")} %`;
      return `<div class="srow ${c.on ? "" : "off"}" data-toggle="${esc(c.key)}" title="Clique para ligar/desligar este efeito (desligue se a condição dele não estiver ativa)">
        ${chk(c.on)}<span class="who">${esc(c.who)} <em>· ${esc(c.label)}${tag ? " · " + tag : ""}</em></span>
        <span class="val">${c.on && Math.abs(p.eff - c.v) > 1e-9 ? `<s>${fmtPct(c.v)}</s>` : ""}${c.on ? fmtPct(p.eff) : fmtPct(c.v)}</span>
</div>`;
    }).join("");
    const posTerms = cs.filter((c, i) => c.on && c.v > 0).map((c) => fmtPct(r.parts[cs.indexOf(c)].eff).replace(" %", "%"));
    const negTerms = cs.filter((c) => c.on && c.v < 0).map((c) => `(1 ${fmtPct(r.parts[cs.indexOf(c)].eff).replace(" %", "%")})`);
    const math = cs.filter((c) => c.on).length > 1
      ? `<div class="math">${posTerms.length ? `(100% ${posTerms.map((t) => "+ " + t.replace("+", "")).join(" ")})` : "100%"}${negTerms.length ? " × " + negTerms.join(" × ") : ""} = ${fmtPct(r.total + 1).replace("+", "")}${differs ? ` · soma simples daria ${fmtPct(naive)}` : ""}</div>` : "";
    const real = realEffect(stat, r.total, d.role, killer);
    return `<div class="stat"><div class="stat-top">${statIcon(stat)}<span class="sn">${esc(statName(stat))}${STAT_PT[stat] && I18N.lang !== "en" ? `<small>${esc(stat)}</small>` : ""}${real ? `<small class="real">${esc(real)}</small>` : ""}</span>
      <span class="sv ${r.total > 0 ? "pos" : r.total < 0 ? "neg" : ""}">${fmtPct(r.total)}</span></div>
      <div class="stat-rows">${rows}</div>${math}</div>`;
  }).join("");

  const pieces = (killer ? [`<div class="piece">${killerTile(killer)}<div><h6>${esc(kpw(killer))} <span class="k">Poder · ${esc(kdn(killer))}</span></h6>${killerStats(killer)}<div class="desc">${killer.powerDesc}</div></div></div>`] : [])
    .concat(eq.map((x) => `<div class="piece">${tile(x.kind, x.e, x.tier)}<div><h6>${esc(dn(x.e))} <span class="k">${esc(x.label)}${x.kind === "perks" ? " · Tier " + "I".repeat(x.tier) : ""}</span></h6><div class="desc">${descHtml(x.e)}</div></div></div>`));

  // ── resumo geral da build ──
  const calc = stats.map(([stat, cs]) => {
    const r = combine(cs);
    const act = cs.filter((c) => c.on);
    return { stat, cs, r, naive: naiveSum(cs), n: act.length, dr: act.filter((c) => !c.exempt).length > 1 };
  }).filter((x) => x.n > 0 && Math.abs(x.r.total) > 1e-9);
  const offCount = stats.reduce((t, [, cs]) => t + cs.filter((c) => !c.on).length, 0);
  const activeCount = calc.reduce((t, x) => t + x.n, 0);
  const lost = calc.filter((x) => x.dr && Math.abs(x.naive - x.r.total) > 1e-6);
  const notes = [];
  for (const x of eq) {
    const plain = x.e.desc.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    const tags = [];
    const st = new Set();
    for (const m of x.e.desc.matchAll(/<i><b>([^<]+)<\/b><\/i>/g)) { const n = m[1].trim(); if (STATUS_LIST.includes(n)) st.add(n); }
    if (st.size) tags.push([...st].join(", "));
    if (/\baura/i.test(plain)) tags.push("leitura de aura");
    const ch = plain.match(/(\d+) cargas/);
    if (x.kind === "items" && ch) tags.push(`${ch[1]} cargas`);
    if (/token/i.test(plain)) tags.push("usa tokens");
    if (/\b(Hex|Boon)\b/.test(x.e.name)) tags.push(/\bHex\b/.test(x.e.name) ? "totem amaldiçoado" : "totem abençoado");
    const noPct = !(x.e.mods || []).length;
    if (!tags.length && !noPct) continue;
    let first = "";
    if (noPct) {
      const li = x.e.desc.match(/<li>([\s\S]*?)<\/li>/);
      first = (li ? li[1] : plain).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      if (first.length > 150) first = first.slice(0, 147).replace(/\s\S*$/, "") + "…";
    }
    notes.push(`<div class="ov-note"><b>${esc(dn(x.e))}</b> <em>${esc(x.label)}</em>${tags.length ? `<span class="ov-tags">${tags.map((t) => `<i>${esc(t)}</i>`).join("")}</span>` : ""}${first ? `<p>${esc(first)}</p>` : ""}</div>`);
  }
  const warn = warningsOf(d, byName, { dn, deK });
  const totalsMap = Object.fromEntries(calc.map((x) => [x.stat, x.r.total]));
  const res = d.role === "S" && d.item ? itemResource(byName.items.get(d.item), d.addons.map((n) => n && byName.addons.get(n)).filter(Boolean), totalsMap) : null;
  const resBlock = res ? `<div class="ov-sec"><h6>${esc(DN("items", d.item))} na partida${helpBtn("resource")}</h6>${res.map(([k, v]) => `<div class="ov-kv"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("")}<p class="ov-foot">Aproximado: 1 carga por segundo de uso, com os bônus de velocidade desta build.</p></div>` : "";
  const mainPiece = d.role === "K" ? (killer ? `${esc(kdn(killer))} · ${esc(kpw(killer))}` : "sem killer") : (d.item ? esc(DN("items", d.item)) : "sem item");
  const nPerks = d.perks.filter(Boolean).length, nAdd = d.addons.filter(Boolean).length;
  const line = (x) => {
    const extra = [];
    if (x.n > 1) extra.push(`${x.n} fontes`);
    if (x.dr && Math.abs(x.naive - x.r.total) > 1e-6) extra.push(`soma simples daria ${fmtPct(x.naive)}`);
    const real = realEffect(x.stat, x.r.total, d.role, killer);
    return `<div class="ov-row">${statIcon(x.stat)}<span class="ov-n">${esc(statName(x.stat))}${extra.length ? `<small>${extra.join(" · ")}</small>` : ""}${real ? `<small class="real">${esc(real)}</small>` : ""}</span><span class="sv ${x.r.total > 0 ? "pos" : "neg"}">${fmtPct(x.r.total)}</span></div>`;
  };
  const pos = calc.filter((x) => x.r.total > 0).sort((a, b) => b.r.total - a.r.total);
  const neg = calc.filter((x) => x.r.total < 0).sort((a, b) => a.r.total - b.r.total);
  const overview = `
    <div class="sum-block ov"><h5>Resumo da build${helpBtn("overview")}</h5>
      <div class="ov-head">
        <div><span>Lado</span><b>${d.role === "K" ? "Killer" : "Survivor"}</b></div>
        <div><span>${d.role === "K" ? "Killer" : "Item"}</span><b>${mainPiece}</b></div>
        <div><span>Peças</span><b>${nPerks}/4 perks · ${nAdd}/2 add-ons · ${d.offering ? "1" : "0"}/1 oferenda</b></div>
        <div><span>Efeitos com %</span><b>${activeCount} ativos em ${calc.length} tipos${offCount ? ` · ${offCount} desligados` : ""}</b></div>
      </div>
      ${profileBars(d, eq)}
      ${resBlock}
      ${pos.length ? `<div class="ov-sec"><h6>Total de bônus${helpBtn("totals")}</h6>${pos.map(line).join("")}</div>` : ""}
      ${neg.length ? `<div class="ov-sec"><h6>Reduções e penalidades${helpBtn("penalties")}</h6>${neg.map(line).join("")}</div>` : ""}
      ${!calc.length ? `<p class="sum-empty">Nenhum bônus percentual ativo nesta combinação.</p>` : ""}
      ${warn.map((w) => `<p class="ov-warn">${esc(w)}</p>`).join("")}
      ${lost.length ? `<p class="ov-warn">Bônus repetidos: ${lost.map((x) => `${esc(statName(x.stat))} rende ${fmtPct(x.r.total)} em vez de ${fmtPct(x.naive)}`).join("; ")}. É a regra de redução do jogo (o maior vale inteiro, os seguintes valem menos).</p>` : ""}
      ${notes.length ? `<div class="ov-sec"><h6>Outros efeitos da build${helpBtn("others")}</h6>${notes.join("")}</div>` : ""}
    </div>`;

  box.innerHTML = notesBlock() + tagsBlock() + overview + `
    <div class="sum-block"><h5>Bônus combinados (detalhado)${helpBtn("detailed")}</h5>
      <p class="sum-note">Efeitos iguais não somam direto. Pela regra atual do jogo (patch 9.6.0), o maior vale 100 %, o 2º vale 50 %, o 3º 25 %, o 4º 12,5 % e os demais 5 %. Add-ons ficam fora dessa redução. Bônus positivos se somam e penalidades se multiplicam. Desmarque um efeito se a condição dele não estiver ativa.</p>
      ${statHtml || `<p class="sum-empty">As peças escolhidas não têm bônus percentuais que se acumulem. Veja abaixo o que cada uma faz.</p>`}
    </div>
    <div class="sum-block"><h5>Descrição completa${helpBtn("pieces")}</h5>${pieces.join("")}</div>`;
  if (miniOn) pushMini();
}

/* ───────────── busca geral por nome ───────────── */
const KIND_PT = { perks: "Perk", items: "Item", addons: "Add-on", offerings: "Oferenda", killers: "Killer" };
function searchPool() {
  const d = ui.draft;
  const pool = [];
  for (const p of DBD.perks) if (p.role === d.role) pool.push({ kind: "perks", e: p });
  if (d.role === "S") for (const i of DBD.items) pool.push({ kind: "items", e: i });
  else for (const k of DBD.killers) pool.push({ kind: "killers", e: k });
  for (const a of DBD.addons) if (a.role === d.role) pool.push({ kind: "addons", e: a });
  for (const o of DBD.offerings) if (o.role === "both" || o.role === d.role) pool.push({ kind: "offerings", e: o });
  return pool;
}
function addonFits(a) {
  const d = ui.draft;
  if (a.role === "K") return d.killer === a.killer ? null : (d.killer ? `É do poder ${deK(a.killer)}` : `Escolha ${KDN(a.killer)} primeiro`);
  const it = d.item && byName.items.get(d.item);
  if (!it) return `Escolha um item de ${CAT_PT[a.category] || a.category} primeiro`;
  return it.category === a.category ? null : `Só serve em ${CAT_PT[a.category] || a.category}`;
}
function searchResults(q) {
  q = fold(q.trim());
  if (!q) return [];
  const scored = [];
  for (const x of searchPool()) {
    const n = (x.kind === "killers" ? "The " + x.e.name + " " + x.e.name + " " + (x.e.name_pt || "") + " " + (x.e.realName || "") + " " + x.e.power + " " + (x.e.power_pt || "") : x.e.name + " " + (x.e.name_pt || ""));
    const n2 = fold(n);
    const i = n2.indexOf(q);
    if (i < 0) continue;
    const wordStart = i === 0 || /[\s:'"(-]/.test(n2[i - 1]);
    scored.push({ ...x, s: (i === 0 ? 0 : wordStart ? 1 : 2) * 1000 + n2.length });
  }
  return scored.sort((a, b) => a.s - b.s).slice(0, 60);
}
async function openSearch() {
  if (ui.view !== "build") return;
  const layer = $("#layer");
  if ($(".modal.search-modal")) return;
  const veil = document.createElement("div");
  veil.className = "veil";
  const m = document.createElement("div");
  m.className = "modal search-modal";
  m.style.setProperty("--w", "820px");
  m.innerHTML = `<div class="modal-head"><h3>Pesquisar por nome${helpBtn("search")}</h3><button class="x-btn" data-sclose>${XSVG}</button></div>
    <div class="modal-body" style="padding-top:4px">
      <div class="search" style="position:relative"><svg viewBox="0 0 16 16" style="position:absolute;left:11px;top:11px;width:14px;height:14px;color:var(--ink-4)"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10.4 10.4 14 14" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
      <input class="field" id="gsearch" style="padding-left:32px;height:38px;font-size:14px" placeholder="Digite o nome em inglês: perk, item, add-on, oferenda${ui.draft.role === "K" ? " ou killer" : ""}…" spellcheck="false" autocomplete="off"></div>
      <div id="gres" style="margin-top:12px"><div class="inv-hint" style="padding:26px">Ex.: “Adrenaline”, “Commodious”, “Brand New Part”, “Streamers”.</div></div>
    </div>`;
  const close = () => { veil.classList.add("out"); m.classList.add("out"); document.removeEventListener("keydown", onKey); setTimeout(() => { veil.remove(); m.remove(); }, 180); };
  const draw = () => {
    const q = $("#gsearch", m).value;
    const res = searchResults(q);
    $("#gres", m).innerHTML = !q.trim() ? `<div class="inv-hint" style="padding:26px">Ex.: “Adrenaline”, “Commodious”, “Brand New Part”, “Streamers”.</div>`
      : !res.length ? `<div class="inv-hint" style="padding:26px">Nada com “${esc(q)}”.</div>`
      : res.map((x, i) => {
        const why = x.kind === "addons" ? addonFits(x.e) : null;
        const sub = x.kind === "perks" ? (x.e.owner ? `Perk de ${esc(ownerDn(x.e.owner))}` : "Perk geral")
          : x.kind === "items" ? esc(CAT_PT[x.e.category] || x.e.category)
          : x.kind === "addons" ? esc(x.e.role === "K" ? `Add-on · ${KDN(x.e.killer)}` : `Add-on · ${CAT_PT[x.e.category] || x.e.category}`)
          : x.kind === "killers" ? esc(kpw(x.e)) : "Oferenda";
        const ic = x.kind === "killers" ? killerTile(x.e) : tile(x.kind, x.e, 3);
        return `<button class="opt ${why ? "taken" : ""}" data-gpick="${i}" ${why ? `title="${esc(why)}"` : ""}>
          <span class="o-ic">${ic}</span>
          <span class="o-name"><b>${esc(x.kind === "killers" ? kdn(x.e) : dn(x.e))}</b><span class="rar ${x.e.rarity || ""}" style="${x.e.rarity ? "" : "display:none"}">${RAR_PT[x.e.rarity] || ""}</span><span>${KIND_PT[x.kind]} · ${sub}</span>${why ? `<span style="color:var(--amber)">${esc(why)}</span>` : ""}</span>
          <span class="o-desc desc">${x.kind === "killers" ? x.e.powerDesc : x.e.desc}</span>${optTerms(x.e)}</button>`;
      }).join("");
    m._res = res;
  };
  const onKey = (e) => { if (e.key === "Escape") close(); if (e.key === "Enter") { const b = $("[data-gpick]:not(.taken)", m); if (b) b.click(); } };
  m.addEventListener("input", draw);
  m.addEventListener("click", (e) => {
    if (e.target.closest("[data-sclose]")) return close();
    const b = e.target.closest("[data-gpick]");
    if (!b) return;
    const x = m._res[+b.dataset.gpick];
    if (equipFromSearch(x)) close();
  });
  veil.addEventListener("click", close);
  document.addEventListener("keydown", onKey);
  layer.append(veil, m);
  setTimeout(() => $("#gsearch", m).focus(), 30);
}
function equipFromSearch(x) {
  const d = ui.draft;
  const name = x.e.name;
  if (x.kind === "perks") {
    if (d.perks.includes(name)) { toast("Essa perk já está equipada."); return false; }
    const active = ui.slot && ui.slot.startsWith("perk") ? +ui.slot.slice(4) : -1;
    const empty = d.perks.findIndex((p) => !p);
    const target = active >= 0 && !d.perks[active] ? active : empty >= 0 ? empty : active;
    if (target < 0) { toast("Os 4 espaços de perk estão ocupados. Clique na perk que quer trocar e pesquise de novo."); return false; }
    ui.slot = "perk" + target;
  } else if (x.kind === "addons") {
    const why = addonFits(x.e);
    if (why) { toast(why + "."); return false; }
    if (d.addons.includes(name)) { toast("Esse add-on já está equipado."); return false; }
    const active = ui.slot && ui.slot.startsWith("addon") ? +ui.slot.slice(5) : -1;
    const empty = d.addons.findIndex((a) => !a);
    const target = active >= 0 && !d.addons[active] ? active : empty >= 0 ? empty : active;
    if (target < 0) { toast("Os 2 espaços de add-on estão ocupados. Clique no que quer trocar e pesquise de novo."); return false; }
    ui.slot = "addon" + target;
  } else if (x.kind === "items") ui.slot = "item";
  else if (x.kind === "killers") ui.slot = "killer";
  else ui.slot = "offering";
  ui.search = ""; ui.filter = "all";
  pick(name);
  toast(`${x.kind === "killers" ? kdn(x.e) : dn(x.e)} equipado.`);
  return true;
}

/* ───────────── navegação ───────────── */
async function confirmLeave() {
  if (!isDirty()) return true;
  const r = await modal({
    title: "Salvar alterações?",
    body: `<p class="dlg-text">O perfil <b>${esc(ui.draft.name || "Sem nome")}</b> tem mudanças que ainda não foram salvas.</p>`,
    actions: [
      { label: "Cancelar", cls: "ghost", value: () => "cancel" },
      { label: "Descartar", cls: "danger", value: () => "discard" },
      { label: "Salvar", cls: "primary", def: true, value: () => "save" },
    ],
  });
  if (r === "save") { await saveDraft(); return true; }
  return r === "discard";
}
const UIC = (n) => `img/ui/${n}.webp`;
/* ───────────── 7. etiquetas ───────────── */
function allTags(list) {
  const n = new Map();
  for (const p of list) for (const t of p.tags || []) n.set(t, (n.get(t) || 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"));
}
function tagsBlock() {
  const d = ui.draft;
  const known = allTags(store.profiles).map(([t]) => t).filter((t) => !(d.tags || []).includes(t));
  return `<div class="sum-block"><h5>Etiquetas${helpBtn("tags")}</h5><div class="tagbox">
    ${(d.tags || []).map((t, i) => `<span class="tagchip no-tr">${esc(t)}<button data-untag="${i}" title="Tirar etiqueta" aria-label="Tirar etiqueta">${XSVG}</button></span>`).join("")}
    ${(d.tags || []).length < 8 ? `<input class="field tagin" id="btag" maxlength="24" list="btaglist" placeholder="Nova etiqueta + Enter" spellcheck="false" autocomplete="off"><datalist id="btaglist">${known.map((t) => `<option value="${esc(t)}">`).join("")}</datalist>` : ""}
  </div></div>`;
}
function addTag(raw) {
  const t = String(raw || "").replace(/\s+/g, " ").trim().slice(0, 24);
  const d = ui.draft;
  if (!t) return;
  d.tags ||= [];
  if (d.tags.some((x) => fold(x) === fold(t))) { toast("Essa etiqueta já está no perfil."); return; }
  if (d.tags.length >= 8) { toast("No máximo 8 etiquetas por perfil."); return; }
  pushUndo();
  const same = allTags(store.profiles).find(([x]) => fold(x) === fold(t)); // reaproveita a grafia que já existe
  d.tags.push(same ? same[0] : t);
  markDirty();
  renderSummary();
  const f = $("#btag"); if (f) f.focus();
}

/* ───────────── 8. estados ───────────── */
const STATUS_LIST = ["Haste", "Hindered", "Endurance", "Exposed", "Exhausted", "Blindness", "Broken", "Deep Wound", "Mangled", "Hemorrhage", "Oblivious", "Undetectable", "Elusive", "Incapacitated", "Expertise", "Cursed", "Madness", "Reassurance", "Lullaby"];
const STATUS_RE = STATUS_LIST.map((st) => [st, new RegExp(`\\b${st.replace(" ", "\\s+").replace("Hem", "Ha?em")}\\b`)]);
function statusesOf(e) {
  const t = e.text || e.desc || "";
  return STATUS_RE.filter(([, re]) => re.test(t)).map(([st]) => st);
}

/* ───────────── 9. personagem do perfil ───────────── */
const CHARS = new Map(ROSTER.survivors.map((c) => [c.name, c]));
const charOf = (n) => CHARS.get(n) || null;
function charSlot(d) {
  const c = d.char && charOf(d.char);
  return `<button class="bchar ${c ? "" : "empty"}" data-act="char" title="${c ? esc(c.name) + " · clique para trocar o personagem" : "Escolher personagem"}" aria-label="Personagem">
      ${c ? `<img src="${c.img}" alt="">` : `<img class="sil" src="${UIC("survivor")}" alt=""><i>+</i>`}</button>`;
}
async function pickChar() {
  const d = ui.draft;
  const perksOf = (name) => DBD.perks.filter((p) => p.owner === name).length;
  const grid = (q) => ROSTER.survivors.filter((c) => !q || fold(c.name).includes(fold(q))).map((c) => `
    <button class="chpick ${d.char === c.name ? "on" : ""}" data-mval="${esc(c.name)}" title="${esc(c.name)}"><img src="${c.img}" alt="" loading="lazy"><b class="no-tr">${esc(c.name)}</b>${perksOf(c.name) ? `<span>${perksOf(c.name)} perks</span>` : ""}</button>`).join("");
  setTimeout(() => {
    const f = $("#chq"); if (!f) return;
    f.addEventListener("input", () => { $("#chgrid").innerHTML = grid(f.value); });
  }, 0);
  const r = await modal({
    title: "Personagem da build", w: 860, help: "char",
    body: `<p class="dlg-text">Escolha o Survivor que vai usar esta build. O retrato aparece no editor, nos cartões, no painel lateral, na imagem e na mini janela.</p>
      <input class="field" id="chq" placeholder="Buscar personagem…" spellcheck="false" autocomplete="off"><div class="chgrid" id="chgrid">${grid("")}</div>`,
    actions: [{ label: "Cancelar", cls: "ghost", value: () => undefined }, { label: "Sem personagem", value: () => "" }],
  });
  if (r === undefined || r === null) return;
  if ((r || null) === (d.char || null)) return;
  pushUndo();
  d.char = r || null;
  markDirty();
  renderBuilder();
}

/* ───────────── 12. mini janela ───────────── */
let miniOn = false, miniTimer = 0, miniPid = null;
const MINIICON = `<svg viewBox="0 0 16 16"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="8" y="8" width="5" height="4" rx=".6" fill="currentColor"/></svg>`;
/** Perfis que as setas da mini janela percorrem: os fixados (ou todos, se nenhum estiver fixado). */
function miniCycle() {
  const all = [...profilesOf("S"), ...profilesOf("K")].filter((p) => !String(p.id).startsWith("__tour"));
  const pinned = all.filter((p) => p.pinned);
  return pinned.length ? pinned : all;
}
function miniModel(d) {
  if (!d) return null;
  const en = I18N.lang === "en";
  const T = (kind, e, tier = 3) => e ? { name: kind === "killers" ? kdn(e) : dn(e), img: e.img, bg: kind === "killers" ? null : bgFor(kind, e, tier) } : null;
  const K = d.role === "K";
  const main = K ? T("killers", d.killer && killers.get(d.killer)) : T("items", d.item && byName.items.get(d.item));
  const c = !K && d.char && charOf(d.char);
  const cyc = miniCycle(), at = cyc.findIndex((p) => p.id === d.id);
  return {
    lang: I18N.lang, cb: !!store.prefs.cb, name: d.name || (en ? "No name" : "Sem nome"), role: d.role,
    nav: cyc.length > 1, pos: at >= 0 && cyc.length > 1 ? `${at + 1}/${cyc.length}` : "",
    char: c ? { name: c.name, img: c.img } : null, main,
    addons: d.addons.map((n) => T("addons", n && byName.addons.get(n))),
    offering: T("offerings", d.offering && byName.offerings.get(d.offering)),
    perks: d.perks.map((n, i) => { const e = n && byName.perks.get(n); return e ? { ...T("perks", e, d.tiers[i]), tier: d.tiers[i] } : null; }),
    bonuses: totalsOf(d).slice(0, 6).map((x) => [statName(x.stat), tr(fmtPct(x.total)).replace(/(\d),(\d)/g, en ? "$1.$2" : "$1,$2"), x.total > 0]),
    notes: d.notes || "",
    labels: en ? { bonuses: "Total bonuses", notes: "Notes", pin: "Always on top", close: "Close", prev: "Previous pinned profile", next: "Next pinned profile" }
      : { bonuses: "Total de bônus", notes: "Notas", pin: "Sempre por cima", close: "Fechar", prev: "Perfil fixado anterior", next: "Próximo perfil fixado" },
  };
}
/** O que a mini janela mostra: o rascunho aberto (se for o mesmo perfil) ou o perfil salvo. */
function miniSource() {
  if (ui.draft && (!miniPid || ui.draft.id === miniPid)) return ui.draft;
  return store.profiles.find((p) => p.id === miniPid) || ui.draft || miniCycle()[0] || null;
}
async function openMini() {
  if (!invoke) return toast("A mini janela só funciona no programa (EXE).");
  const src = ui.draft || miniSource();
  if (!src) return toast("Crie um perfil primeiro: a mini janela mostra uma build.");
  miniPid = src.id;
  try { await invoke("open_mini", { json: JSON.stringify(miniModel(src)) }); miniOn = true; }
  catch (e) { toast("Não consegui abrir a mini janela: " + e); }
}
function pushMini(force) {
  if (!force && ui.draft && miniPid && ui.draft.id !== miniPid) return; // mini mostra outro perfil
  clearTimeout(miniTimer);
  miniTimer = setTimeout(() => { const m = miniModel(miniSource()); if (m && invoke) invoke("update_mini", { json: JSON.stringify(m) }).catch(() => {}); }, 150);
}
function miniNav(dir) {
  const cyc = miniCycle();
  if (!cyc.length) return;
  const at = cyc.findIndex((p) => p.id === miniPid);
  const nx = cyc[((at < 0 ? 0 : at + dir) % cyc.length + cyc.length) % cyc.length];
  miniPid = nx.id;
  const src = ui.draft && ui.draft.id === nx.id ? ui.draft : nx;
  if (invoke) invoke("update_mini", { json: JSON.stringify(miniModel(src)) }).catch(() => {});
}
if (tauri) {
  tauri.event.listen("mini-nav", (e) => miniNav(+e.payload || 1));
  tauri.event.listen("mini-hotkey", () => openMini());
}

/* ───────────── 3. ranking por efeito ───────────── */
function rankPool(d) {
  const okRole = (e) => !e.role || e.role === "both" || e.role === d.role;
  const pool = [];
  for (const p of DBD.perks) if (p.role === d.role) pool.push(["perks", p]);
  if (d.role === "S") for (const it of DBD.items) pool.push(["items", it]);
  for (const a of DBD.addons) if (okRole(a)) pool.push(["addons", a]);
  for (const o of DBD.offerings) if (okRole(o)) pool.push(["offerings", o]);
  return pool.filter(([, e]) => (e.mods || []).length);
}
async function openRanking() {
  const d = ui.draft;
  if (!d) return;
  const pool = rankPool(d);
  const count = {};
  for (const [, e] of pool) for (const m of e.mods) count[m.stat] = (count[m.stat] || 0) + 1;
  const stats = Object.keys(count).sort((a, b) => count[b] - count[a] || statName(a).localeCompare(statName(b)));
  let stat = ui.rankStat && count[ui.rankStat] ? ui.rankStat : stats[0];
  let kinds = ui.rankKinds || "all";
  const KN = { perks: "Perk", items: "Item", addons: "Add-on", offerings: "Oferenda" };
  const list = () => {
    const rows = [];
    for (const [kind, e] of pool) {
      if (kinds !== "all" && kind !== kinds) continue;
      (e.mods || []).forEach((m) => { if (m.stat === stat) rows.push({ kind, e, v: modValue(m, 3), tiers: m.v.length > 1 ? m.v : null }); });
    }
    rows.sort((a, b) => b.v - a.v);
    return rows.slice(0, 60).map((r, i) => {
      const fit = r.kind === "addons" ? addonFits(r.e) : null;
      const tiers = r.tiers ? `<small>${r.tiers.map((v, k) => `${"I".repeat(k + 1)} ${fmtPct(v)}`).join(" · ")}</small>` : "";
      return `<div class="rk-row"><span class="rk-n">${i + 1}</span><span class="rk-ic">${tile(r.kind, r.e, 3)}</span>
        <span class="rk-name"><b class="no-tr">${esc(dn(r.e))}</b><span>${KN[r.kind]}${r.e.owner ? " · " + esc(ownerDn(r.e.owner)) : r.e.killer ? " · " + esc(KDN(r.e.killer)) : r.e.category ? " · " + esc(CAT_PT[r.e.category] || r.e.category) : ""}${fit ? ` · <em>${esc(fit)}</em>` : ""}</span></span>
        <span class="rk-v ${r.v > 0 ? "pos" : "neg"}">${fmtPct(r.v)}${tiers}</span>
        <button class="btn sm" data-mval="${r.kind}|${esc(r.e.name)}" ${fit ? "disabled" : ""}>Equipar</button></div>`;
    }).join("") || `<p class="sum-empty">Nada com esse efeito neste lado.</p>`;
  };
  const draw = () => { $("#rklist").innerHTML = list(); translateDom($("#rklist")); };
  setTimeout(() => {
    $("#rkstat")?.addEventListener("change", (ev) => { stat = ui.rankStat = ev.target.value; draw(); });
    $("#rkkind")?.addEventListener("change", (ev) => { kinds = ui.rankKinds = ev.target.value; draw(); });
  }, 0);
  const r = await modal({
    title: "Ranking por efeito", w: 820, help: "ranking",
    body: `<p class="dlg-text">Todas as peças deste lado que dão o efeito escolhido, do maior para o menor valor (perks no tier III; os outros tiers aparecem embaixo do número).</p>
      <div class="rk-pick"><select class="field" id="rkstat">${stats.map((st) => `<option value="${esc(st)}" ${st === stat ? "selected" : ""}>${esc(statName(st))} (${count[st]})</option>`).join("")}</select>
      <select class="field" id="rkkind">${[["all", "Todas as peças"], ["perks", "Só perks"], ...(d.role === "S" ? [["items", "Só itens"]] : []), ["addons", "Só add-ons"], ["offerings", "Só oferendas"]].map(([k, l]) => `<option value="${k}" ${k === kinds ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      <div class="rk-list" id="rklist">${list()}</div>`,
    actions: [{ label: "Fechar", cls: "primary", def: true, value: () => null }],
  });
  if (!r) return;
  const [kind, name] = r.split("|");
  const e = (kind === "perks" ? byName.perks : kind === "items" ? byName.items : kind === "addons" ? byName.addons : byName.offerings).get(name);
  if (e) equipFromSearch({ kind, e });
}

/* ───────────── 2. builds de equipe (SWF) ───────────── */
const SWF_KEY = ["gen", "heal", "hook", "chase", "aura", "info", "totem", "end", "stealth", "items"];
function teamReport(members) {
  const cover = {}, perkBy = new Map(), offBy = new Map(), items = [];
  for (const m of members) {
    for (const x of equippedOf(m)) {
      const w = x.kind === "perks" ? 1 : x.kind === "items" ? 0.75 : x.kind === "addons" ? 0.5 : 0.25;
      for (const t of (x.e._tags ||= tagsOf(x.e, "S"))) (cover[t] ||= { v: 0, who: new Set() }), cover[t].v += w, cover[t].who.add(m.name || "?");
    }
    for (const n of m.perks.filter(Boolean)) perkBy.set(n, [...(perkBy.get(n) || []), m.name]);
    if (m.offering) offBy.set(m.offering, [...(offBy.get(m.offering) || []), m.name]);
    if (m.item) items.push(m.item);
  }
  const rows = SWF_KEY.filter((t) => TAGS[t] && TAGS[t].roles.includes("S")).map((t) => [t, cover[t] || { v: 0, who: new Set() }]);
  const max = Math.max(2, ...rows.map(([, c]) => c.v));
  return {
    bars: rows.map(([t, c]) => `<div class="pbar swf ${c.v ? "" : "gap"}"><span>${esc(TAGS[t].label)}</span><i><b style="width:${Math.round(c.v / max * 100)}%"></b></i><em>${String(Math.round(c.v * 10) / 10).replace(".", ",")}</em><small class="no-tr">${[...c.who].map(esc).join(", ") || "—"}</small></div>`).join(""),
    gaps: rows.filter(([, c]) => !c.v).map(([t]) => TAGS[t].label),
    dupes: [...perkBy.entries()].filter(([, w]) => w.length > 1),
    offDupes: [...offBy.entries()].filter(([, w]) => w.length > 1),
    items,
  };
}
async function openTeams() {
  const surv = profilesOf("S").filter((p) => !String(p.id).startsWith("__tour"));
  if (!surv.length) return toast("Crie pelo menos um perfil de Survivor para montar um time.");
  store.teams ||= [];
  const BOX = "swfbox" + Date.now(), PICK = "swfpick" + Date.now();
  let cur = store.teams.find((t) => t.id === ui.teamId) || store.teams[0] || null;
  const opts = (sel) => `<option value="">— vazio —</option>` + surv.map((p) => `<option value="${p.id}" ${p.id === sel ? "selected" : ""}>${esc(p.name || "Sem nome")}</option>`).join("");
  const draw = () => {
    const box = $("#" + BOX);
    if (!box) return;
    if (!cur) { box.innerHTML = `<p class="dlg-text">Você ainda não tem times. Clique em <b>Novo time</b> para juntar até 4 builds de Survivor e ver o que o grupo cobre.</p>`; translateDom(box); return; }
    const mem = cur.members.map((id) => store.profiles.find((p) => p.id === id)).filter(Boolean);
    const rep = teamReport(mem);
    box.innerHTML = `<div class="swf-head"><input class="field" id="swfname" maxlength="40" value="${esc(cur.name)}" spellcheck="false"></div>
      <div class="swf-slots">${[0, 1, 2, 3].map((i) => { const p = store.profiles.find((x) => x.id === cur.members[i]); const ch = p && p.char && charOf(p.char);
        return `<label class="swf-slot"><span class="swf-av">${ch ? `<img src="${ch.img}" alt="">` : `<img class="sil" src="${UIC("survivor")}" alt="">`}</span><select class="field swfsel" data-swf="${i}">${opts(cur.members[i])}</select></label>`; }).join("")}</div>
      ${mem.length ? `<h6 class="upd-h">Cobertura do grupo</h6><div class="swf-bars">${rep.bars}</div>
      ${rep.gaps.length ? `<p class="ov-warn">Ninguém cobre: ${rep.gaps.map(esc).join(", ")}.</p>` : `<p class="dlg-text">O grupo cobre todas as funções principais.</p>`}
      ${rep.dupes.length ? `<p class="ov-warn">Perks repetidas: ${rep.dupes.map(([n, w]) => `<b class="no-tr">${esc(DN("perks", n))}</b> (${w.map(esc).join(", ")})`).join("; ")}.</p>` : ""}
      ${rep.offDupes.length ? `<p class="ov-warn">Oferendas iguais: ${rep.offDupes.map(([n, w]) => `<b class="no-tr">${esc(DN("offerings", n))}</b> (${w.map(esc).join(", ")})`).join("; ")}.</p>` : ""}
      <p class="dlg-text"><b>Itens:</b> <span class="no-tr">${rep.items.map((n) => esc(DN("items", n))).join(", ") || "nenhum"}</span>.</p>` : `<p class="dlg-text">Escolha as builds de cada jogador acima.</p>`}`;
    translateDom(box);
    $("#" + BOX + " #swfname").addEventListener("input", (ev) => { cur.name = ev.target.value.trim() || "Time"; saveStore(); });
    box.querySelectorAll(".swfsel").forEach((sel) => sel.addEventListener("change", () => { cur.members[+sel.dataset.swf] = sel.value || null; saveStore(); draw(); }));
  };
  const teamOpts = () => store.teams.map((t) => `<option value="${t.id}" ${cur && t.id === cur.id ? "selected" : ""}>${esc(t.name)}</option>`).join("");
  setTimeout(() => {
    draw();
    $("#" + PICK)?.addEventListener("change", (ev) => { cur = store.teams.find((t) => t.id === ev.target.value) || null; ui.teamId = cur && cur.id; draw(); });
  }, 0);
  const r = await modal({
    title: "Builds de equipe (SWF)", w: 900, help: "swf",
    body: `<div class="swf-top">${store.teams.length ? `<select class="field" id="${PICK}">${teamOpts()}</select>` : ""}</div><div id="${BOX}"></div>`,
    actions: [{ label: "Fechar", cls: "ghost", value: () => null }, ...(cur ? [{ label: "Excluir time", cls: "danger", value: () => "del" }, { label: "Copiar time", value: () => "copy" }] : []), { label: "Novo time", cls: "primary", value: () => "new" }],
  });
  if (r === "new") {
    const t = { id: uid(), name: `Time ${store.teams.length + 1}`, members: [ui.draft && ui.draft.role === "S" ? ui.draft.id : null, null, null, null] };
    store.teams.push(t); ui.teamId = t.id; await saveStore(); return openTeams();
  }
  if (r === "del" && cur) {
    const ok = await modal({ title: "Excluir time?", body: `<p class="dlg-text">O time <b class="no-tr">${esc(cur.name)}</b> será apagado. Os perfis continuam salvos.</p>`, actions: [{ label: "Cancelar", cls: "ghost", value: () => false }, { label: "Excluir", cls: "danger", def: true, value: () => true }] });
    if (ok) { store.teams = store.teams.filter((t) => t !== cur); ui.teamId = null; await saveStore(); }
    return openTeams();
  }
  if (r === "copy" && cur) {
    const mem = cur.members.map((id) => store.profiles.find((p) => p.id === id)).filter(Boolean);
    const rep = teamReport(mem);
    const txt = [`${cur.name} (SWF, ${mem.length} ${mem.length === 1 ? "build" : "builds"})`, "", ...mem.map((m) => shareText(m) + "\n"),
      rep.gaps.length ? `Ninguém cobre: ${rep.gaps.join(", ")}.` : "O grupo cobre todas as funções principais."].join("\n");
    await copy(txt, "Time copiado: o texto tem a build e o código de cada jogador.");
    return openTeams();
  }
}

/* ───────────── 9. ações em lote ───────────── */
function batchBar() {
  if (!ui.sel) return "";
  const n = ui.sel.size;
  return `<div class="batch"><b>${n} ${n === 1 ? "selecionado" : "selecionados"}</b>
    <button class="fchip" data-batch="all">Selecionar todos</button><span class="fsep"></span>
    <button class="fchip" data-batch="pin" ${n ? "" : "disabled"}>Fixar</button><button class="fchip" data-batch="unpin" ${n ? "" : "disabled"}>Desafixar</button>
    <button class="fchip" data-batch="tag" ${n ? "" : "disabled"}>Etiquetar…</button><button class="fchip" data-batch="untag" ${n ? "" : "disabled"}>Tirar etiqueta…</button>
    <button class="fchip" data-batch="file" ${n ? "" : "disabled"}>Salvar em arquivo</button><button class="fchip danger" data-batch="del" ${n ? "" : "disabled"}>Excluir</button>
    <span style="flex:1"></span><button class="fchip ghost" data-batch="exit">Concluir</button></div>`;
}
async function batchAction(k) {
  const sel = () => store.profiles.filter((p) => ui.sel.has(p.id));
  if (k === "exit") { ui.sel = null; return renderList(); }
  if (k === "all") { const vis = [...document.querySelectorAll(".pgrid .pcard[data-pdrag]")].map((c) => c.dataset.pdrag); ui.sel = new Set(vis.every((id) => ui.sel.has(id)) ? [] : vis); return renderList(); }
  if (k === "pin" || k === "unpin") { for (const p of sel()) p.pinned = k === "pin"; await saveStore(); renderRail(); toast(k === "pin" ? "Perfis fixados." : "Perfis desafixados."); return renderList(); }
  if (k === "tag") {
    const t = await modal({ title: "Etiquetar perfis", body: `<label class="lab">Etiqueta para os ${ui.sel.size} perfis</label><input class="field" id="bt" maxlength="24" list="btl" spellcheck="false" autocomplete="off" placeholder="Ex.: Torneio"><datalist id="btl">${allTags(store.profiles).map(([x]) => `<option value="${esc(x)}">`).join("")}</datalist>`,
      actions: [{ label: "Cancelar", cls: "ghost", value: () => null }, { label: "Etiquetar", cls: "primary", def: true, value: (m) => m.querySelector("#bt").value }] });
    const tag = String(t || "").replace(/\s+/g, " ").trim().slice(0, 24);
    if (!tag) return;
    const same = allTags(store.profiles).find(([x]) => fold(x) === fold(tag)); const name = same ? same[0] : tag;
    let skipped = 0;
    for (const p of sel()) { p.tags ||= []; if (p.tags.some((x) => fold(x) === fold(name))) continue; if (p.tags.length >= 8) { skipped++; continue; } p.tags.push(name); }
    await saveStore(); toast(skipped ? `Etiqueta adicionada (${skipped} perfil(s) já tinham 8 etiquetas).` : "Etiqueta adicionada."); return renderList();
  }
  if (k === "untag") {
    const tags = allTags(sel());
    if (!tags.length) return toast("Os perfis selecionados não têm etiquetas.");
    const t = await modal({ title: "Tirar etiqueta", body: `<label class="lab">Etiqueta</label><select class="field" id="bt">${tags.map(([x, n]) => `<option value="${esc(x)}">${esc(x)} (${n})</option>`).join("")}</select>`,
      actions: [{ label: "Cancelar", cls: "ghost", value: () => null }, { label: "Tirar", cls: "primary", def: true, value: (m) => m.querySelector("#bt").value }] });
    if (!t) return;
    for (const p of sel()) p.tags = (p.tags || []).filter((x) => x !== t);
    await saveStore(); toast("Etiqueta removida."); return renderList();
  }
  if (k === "file") {
    const ps = sel();
    const json = JSON.stringify({ app: "DBD Builds", v: 1, date: new Date().toISOString(), profiles: ps }, null, 1);
    const fname = ps.length === 1 ? ((ps[0].name || "perfil").replace(/[\\/:*?"<>|]+/g, "-").trim() || "perfil") + ".json" : `${ps.length} perfis.json`;
    if (!invoke) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([json], { type: "application/json" })); a.download = fname; a.click(); return; }
    try { const path = await invoke("save_profile_as", { json, name: fname }); if (path) toast("Perfis salvos em " + path); } catch (e) { toast("Erro ao salvar: " + e); }
    return;
  }
  if (k === "del") {
    const ps = sel();
    const ok = await modal({ title: "Excluir perfis?", body: `<p class="dlg-text">Vai excluir <b>${ps.length}</b> ${ps.length === 1 ? "perfil" : "perfis"}: <span class="no-tr">${ps.slice(0, 8).map((p) => esc(p.name || "Sem nome")).join(", ")}${ps.length > 8 ? "…" : ""}</span>.</p><p class="dlg-text">Não dá para desfazer (os backups automáticos continuam com eles).</p>`,
      actions: [{ label: "Cancelar", cls: "ghost", value: () => false }, { label: "Excluir", cls: "danger", def: true, value: () => true }] });
    if (!ok) return;
    const ids = new Set(ps.map((p) => p.id));
    store.profiles = store.profiles.filter((p) => !ids.has(p.id));
    for (const t of store.teams || []) t.members = t.members.map((id) => (ids.has(id) ? null : id));
    ui.sel = new Set();
    await saveStore(); renderRail(); toast(`${ps.length} ${ps.length === 1 ? "perfil excluído" : "perfis excluídos"}.`); return renderList();
  }
}

/* ───────────── configurações ───────────── */
const GEAR = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8Zm8.2 4.6-1.9 1.1.2 2.2-1.6 1.6-2.2-.2-1.1 1.9h-2.3l-1.1-1.9-2.2.2-1.6-1.6.2-2.2-1.9-1.1v-2.3l1.9-1.1-.2-2.2 1.6-1.6 2.2.2 1.1-1.9h2.3l1.1 1.9 2.2-.2 1.6 1.6-.2 2.2 1.9 1.1Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
let appVer = "";
if (invoke) invoke("app_version").then((v) => { appVer = v; }).catch(() => {});
const HOTKEYS = ["", "F6", "F7", "F8", "F9", "F10", "F11", "F12"];
function applyCb() { document.documentElement.classList.toggle("cb", !!store.prefs.cb); }
async function applyHotkey() {
  if (!invoke) return;
  try { await invoke("set_hotkey", { key: store.prefs.hotkey ?? "F9" }); }
  catch (e) { toast("Não consegui registrar a tecla " + store.prefs.hotkey + ": " + e); }
}
function settingsBody() {
  const pr = store.prefs;
  const row = (id, on, title, desc) => `<label class="set-row"><input type="checkbox" id="${id}" ${on ? "checked" : ""}><span class="set-sw"></span><span class="set-tx"><b>${title}</b><small>${desc}</small></span></label>`;
  const hk = pr.hotkey ?? "F9";
  return `<div class="set-list">
    ${row("set-cb", !!pr.cb, "Cores para daltonismo", "Troca o verde e o vermelho dos bônus por azul e laranja e acrescenta ▲ ▼ ao lado dos números (no programa, na imagem e na mini janela).")}
    <div class="set-row"><span class="set-tx"><b>Tecla da mini janela</b><small>Mostra ou esconde a mini janela mesmo com o jogo em foco. Se ela nunca foi aberta, abre com a build aberta (ou o primeiro perfil fixado).</small></span>
      <select class="field" id="set-hk">${HOTKEYS.map((k) => `<option value="${k}" ${k === hk ? "selected" : ""}>${k || "Desligada"}</option>`).join("")}</select></div>
    ${row("set-patch", pr.patchCheck !== false, "Avisar quando o jogo tiver novidades", "Confere uma vez por dia, sem baixar nem aplicar nada, e acende o ! no ícone de atualizar.")}
    ${row("set-bak", pr.autoBackup !== false, "Backup automático diário", "Guarda uma cópia de todos os perfis por dia em Documentos › DBD Builds › Automático (os 10 mais recentes).")}
    <div class="set-row"><span class="set-tx"><b>Versão do programa</b><small class="no-tr">${esc(appVer || "?")}</small></span>
      <button class="btn" data-appupd>Procurar atualização agora</button></div>
    <div class="set-row"><span class="set-tx"><b>Tamanho da interface</b><small>Também nos botões − e + ao lado das bandeiras (Ctrl −, Ctrl +, Ctrl 0).</small></span>
      <span class="tb-zoom set-zoom"><button data-zoom="-1">−</button><button data-zoom="0" class="zv">${Math.round((pr.zoom || 1) * 100)}%</button><button data-zoom="1">+</button></span></div>
  </div>`;
}
function openSettings() {
  return modal({ title: "Configurações", w: 640, help: "settings", body: settingsBody(), actions: [{ label: "Fechar", cls: "primary", def: true, value: () => null }] });
}
async function settingChanged(t) {
  const pr = store.prefs;
  if (t.id === "set-cb") { pr.cb = t.checked; applyCb(); render(); if (miniOn) pushMini(true); }
  else if (t.id === "set-hk") { pr.hotkey = t.value; await applyHotkey(); toast(t.value ? `Tecla da mini janela: ${t.value}.` : "Tecla da mini janela desligada."); }
  else if (t.id === "set-patch") { pr.patchCheck = t.checked; if (!t.checked) { pr.updNotice = null; renderNav(); } }
  else if (t.id === "set-bak") pr.autoBackup = t.checked;
  else return false;
  await saveStore();
  return true;
}

/* ───────────── 19. zoom da interface ───────────── */
const ZOOMS = [0.8, 0.9, 1, 1.1, 1.2, 1.3];
async function setZoom(z) {
  z = Math.min(1.3, Math.max(0.8, Math.round(z * 10) / 10));
  let applied = z;
  if (invoke) { try { applied = await invoke("set_zoom", { scale: z }); } catch { applied = z; } }
  else document.documentElement.style.zoom = String(z);
  if (applied < z - 0.001) toast(`Zoom limitado a ${Math.round(applied * 100)} % para a janela caber na tela.`);
  store.prefs.zoom = applied;
  saveStore();
  renderLang();
  const zv = $(".set-zoom .zv"); if (zv) zv.textContent = Math.round(applied * 100) + "%";
}
function stepZoom(dir) {
  const cur = store.prefs.zoom || 1;
  const i = ZOOMS.findIndex((z) => Math.abs(z - cur) < 0.05);
  const next = dir === 0 ? 1 : ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, (i < 0 ? 2 : i) + dir))];
  return setZoom(next);
}

/* ───────────── 14. backup automático · 15. aviso de patch ───────────── */
const today = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
async function autoBackup() {
  if (!invoke || !store.profiles.length || store.prefs.autoBackup === false) return;
  const json = JSON.stringify({ app: "DBD Builds", v: 1, date: new Date().toISOString(), auto: true, profiles: store.profiles.filter((p) => !String(p.id).startsWith("__tour")), owned: store.owned }, null, 1);
  try { await invoke("auto_backup", { json, day: today() }); } catch { /* silencioso: o backup manual continua disponível */ }
}
async function patchNotice() {
  if (!invoke || store.prefs.updCheckDay === today() || store.prefs.patchCheck === false) return;
  try {
    const r = await quickCheck({ known: KNOWN, DBD, extra: EXTRA, fetchText: (url) => invoke("fetch_text", { url }) });
    store.prefs.updCheckDay = today();
    const prev = store.prefs.updNotice;
    store.prefs.updNotice = r.novos + r.alterados ? { n: r.novos, c: r.alterados } : null;
    await saveStore();
    renderNav();
    const nu = store.prefs.updNotice;
    if (nu && (!prev || prev.n !== nu.n || prev.c !== nu.c)) toast(`Há dados novos do jogo: ${nu.n} novos e ${nu.c} com texto alterado. Clique em Atualizar dados do jogo (ícone com "!").`);
  } catch { /* sem internet: tenta de novo na próxima abertura */ }
}

/* ───────────── atualização do programa (GitHub Releases) ─────────────
   Versão nova publicada = aviso OBRIGATÓRIO: não fecha com Esc, clique fora ou X.
   Só some quando o programa atualiza (ou quando a pessoa fecha o programa). */
let updOpen = false;
async function checkAppUpdate(manual) {
  if (!invoke || updOpen) return;
  let r;
  try { r = await invoke("app_update_check"); }
  catch (e) { if (manual) toast("Não consegui procurar atualização: " + e); return; } // sem internet: o programa segue normal
  if (!r.newer) { if (manual) toast(`Você já está na versão mais nova (${r.current}).`); return; }
  updOpen = true;
  mandatoryUpdate(r);
}
/** Novidades da release como HTML. Texto da release: parte em português, depois
    uma linha "---en---" e a parte em inglês (opcional). Linhas com "-", "*" ou "•"
    viram itens de lista; "**texto**" fica em negrito; títulos "#" viram subtítulos. */
function releaseNotes(body) {
  let t = String(body || "").replace(/\r/g, "").trim();
  if (!t) return "";
  const parts = t.split(/^\s*-{3}\s*en\s*-{3}\s*$/im);
  t = (I18N.lang === "en" && parts[1] ? parts[1] : parts[0]).trim().slice(0, 3000);
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`(.+?)`/g, "<code>$1</code>");
  let html = "", list = false;
  for (const raw of t.split("\n")) {
    const line = raw.trim();
    const item = line.match(/^[-*•]\s+(.*)$/);
    if (item) { if (!list) { html += "<ul>"; list = true; } html += `<li>${inline(item[1])}</li>`; continue; }
    if (list) { html += "</ul>"; list = false; }
    if (!line) continue;
    const h = line.match(/^#{1,4}\s+(.*)$/);
    html += h ? `<h5>${inline(h[1])}</h5>` : `<p>${inline(line)}</p>`;
  }
  return html + (list ? "</ul>" : "");
}
function mandatoryUpdate(r) {
  const layer = $("#layer");
  const veil = document.createElement("div");
  veil.className = "veil upd-veil";
  const m = document.createElement("div");
  m.className = "modal upd-modal";
  m.setAttribute("role", "alertdialog");
  m.setAttribute("aria-modal", "true");
  m.style.setProperty("--w", "540px");
  // trava o teclado do resto do programa enquanto o aviso estiver aberto
  const block = (e) => { if (!m.contains(e.target) || e.key === "Escape") { e.stopPropagation(); if (e.key !== "Tab") e.preventDefault(); } };
  window.addEventListener("keydown", block, true);
  const notes = releaseNotes(r.notes);
  const mb = r.size ? ` (${(r.size / 1048576).toFixed(1).replace(".", ",")} MB)` : "";
  const ask = () => {
    m.innerHTML = `<div class="modal-head"><h3>Nova versão do DBD Builds${helpBtn("appupdate")}</h3></div><div class="modal-body">
      <p class="dlg-text upd-lead">A versão ${esc(r.latest)} está disponível${mb}. Você está usando a ${esc(r.current)}.</p>`
      + (notes ? `<h4 class="upd-h">O que mudou na versão ${esc(r.latest)}</h4><div class="upd-notes no-tr">${notes}</div>` : "")
      + `<p class="dlg-text">Para continuar usando o programa, atualize agora. Ele baixa a versão nova, troca o arquivo e reinicia sozinho. Seus perfis continuam onde estão.</p></div>
      <div class="modal-foot"><button class="btn primary" data-upd="go">Atualizar agora</button></div>`;
    m.querySelector("[data-upd=go]").focus();
  };
  const fail = (err) => {
    m.innerHTML = `<div class="modal-head"><h3>A atualização não deu certo</h3></div><div class="modal-body">
      <p class="dlg-text no-tr">${esc(String(err))}</p><p class="dlg-text">Nada foi alterado. Confira a internet e tente de novo.</p></div>
      <div class="modal-foot"><button class="btn ghost" data-upd="quit">Fechar o programa</button><button class="btn primary" data-upd="go">Tentar de novo</button></div>`;
  };
  const go = async () => {
    m.innerHTML = `<div class="modal-head"><h3>Atualizando o DBD Builds</h3></div><div class="modal-body">
      <p class="dlg-text upd-msg">Baixando a versão ${esc(r.latest)}…</p>
      <div class="upd-bar"><i></i></div><p class="upd-num no-tr">0%</p></div>`;
    const bar = m.querySelector(".upd-bar i"), num = m.querySelector(".upd-num");
    const un = await tauri.event.listen("app-update-progress", (e) => {
      const { got, total } = e.payload || {};
      const p = total ? Math.min(100, Math.round((got / total) * 100)) : 0;
      bar.style.width = p + "%";
      num.textContent = total ? `${p}% · ${(got / 1048576).toFixed(1)} / ${(total / 1048576).toFixed(1)} MB` : `${(got / 1048576).toFixed(1)} MB`;
      if (p >= 100) m.querySelector(".upd-msg").textContent = tr("Conferindo e reiniciando…");
    });
    try {
      if (isDirty()) await saveDraft(); // a build aberta é salva antes de reiniciar
      await saveStore();
      await invoke("app_update_install"); // sucesso: o programa fecha e abre a versão nova
    } catch (e) { un(); fail(e); }
  };
  m.addEventListener("click", (e) => {
    const b = e.target.closest("[data-upd]");
    if (!b) return;
    if (b.dataset.upd === "go") go();
    else if (b.dataset.upd === "quit") tauri.window.getCurrentWindow().close();
  });
  ask();
  layer.append(veil, m);
}

const TOURICON = `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m20.6 11.4-2.9 6.3-6.3 2.9 2.9-6.3z" fill="currentColor"/><circle cx="16" cy="16" r="1.4" fill="#141417"/><path d="M16 2.5v3M16 26.5v3M2.5 16h3M26.5 16h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const AIICON = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 8.5A3.5 3.5 0 0 1 9.5 5h13A3.5 3.5 0 0 1 26 8.5v9a3.5 3.5 0 0 1-3.5 3.5H14l-5.5 5v-5h0A2.5 2.5 0 0 1 6 18.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="11.5" cy="13" r="1.6" fill="currentColor"/><circle cx="16" cy="13" r="1.6" fill="currentColor"/><circle cx="20.5" cy="13" r="1.6" fill="currentColor"/></svg>`;
let AI = null; // motor da IA (criado na primeira vez que o painel abre)
/* ───────────── tour guiado ───────────── */
// perfil de exemplo só em memória: nunca é salvo; o estado da tela volta ao sair
const TOUR_ID = "__tour__";
function tourDemo(role) {
  const en = I18N.lang === "en";
  const p = blank(role);
  p.id = role === "S" ? TOUR_ID : TOUR_ID + "K";
  p.name = en ? "Sample build (tour)" : "Build de exemplo (tour)";
  p.updated = Date.now();
  if (role === "S") {
    Object.assign(p, { perks: ["Prove Thyself", "Resilience", "Sprint Burst", "Botany Knowledge"], item: "Commodious Toolbox", addons: ["Wire Spool", null], offering: "Bloody Party Streamers",
      char: charOf("Meg Thomas") ? "Meg Thomas" : null, tags: ["Gen rush", "Solo"],
      notes: en ? "Gen rush: repair together and run away with Sprint Burst." : "Gen rush: consertar em grupo e fugir com Sprint Burst." });
  } else Object.assign(p, { perks: ["Hex: Ruin", "Hex: Undying", null, null], killer: "Trapper" });
  for (const k of ["perks", "addons"]) p[k] = p[k].map((n) => (n && (byName[k].get(n) ? n : null)));
  if (p.item && !byName.items.get(p.item)) p.item = null;
  if (p.offering && !byName.offerings.get(p.offering)) p.offering = null;
  if (p.killer && !killers.get(p.killer)) p.killer = DBD.killers[0].name;
  return p;
}
let tourSnap = null, tourAt = "";
const tourApi = {
  lang: () => I18N.lang,
  async prepare(at, slot) {
    const key = at + "|" + (slot || "");
    if (key === tourAt) return;
    const prevAt = tourAt.split("|")[0];
    tourAt = key;
    // o perfil de exemplo só existe nos passos de lista/editor (as contagens da tela inicial continuam reais)
    const has = store.profiles.some((x) => x.id === TOUR_ID);
    if (at === "home" && has) store.profiles = store.profiles.filter((x) => x.id !== TOUR_ID);
    if (at !== "home" && !has) store.profiles.push(tourDemo("S"));
    if (at === "home") { ui.view = "home"; ui.role = null; ui.draft = null; ui.slot = null; }
    else if (at === "list") { ui.view = "list"; ui.role = "S"; ui.draft = null; ui.slot = null; ui.listQ = ""; }
    else {
      const role = at === "buildK" ? "K" : "S";
      if (prevAt !== at || !ui.draft) {
        ui.draft = tourDemo(role); ui.savedJson = JSON.stringify(ui.draft);
        ui.undo = []; ui.redo = []; ui.locks = new Set(); ui.search = ""; ui.filter = "all"; ui.tag = null; ui.status = null; ui.ownedOnly = false;
      }
      ui.role = role; ui.view = "build"; ui.slot = slot || null; ui.search = ""; ui.filter = "all";
    }
    render();
    await new Promise((r) => setTimeout(r, 60));
  },
  async restore() {
    store.profiles = store.profiles.filter((x) => !String(x.id).startsWith(TOUR_ID));
    if (tourSnap) Object.assign(ui, tourSnap);
    tourSnap = null; tourAt = "";
    render();
  },
};
async function openTour() {
  if ($(".modal")) return;
  tourSnap = { ...ui, locks: new Set(ui.locks), undo: [...ui.undo], redo: [...ui.redo] };
  tourAt = "";
  return startTour(tourApi);
}
function renderNav() {
  const b = (attr, icon, label, on) => `<button class="nv ${on ? "on" : ""}" ${attr} title="${label}" aria-label="${label}"><img src="${UIC(icon)}" alt=""></button>`;
  $("#nav").innerHTML = b(`data-nav="home"`, "logo", "Início", ui.view === "home")
    + `<span class="nv-sep"></span>`
    + b(`data-role="S"`, "survivor", "Survivor", ui.view !== "home" && ui.role === "S")
    + b(`data-role="K"`, "killer", "Killer", ui.view !== "home" && ui.role === "K")
    + `<span style="flex:1"></span>`
    + (ui.view === "build" ? b(`data-act="search"`, "loadout", "Pesquisar (Ctrl F)", false) : "")
    + b(`data-act="info"`, "bloodpoints", "Informações Gerais: dicas, mapas, killers e Bloodpoints até P3", ui.view === "info")
    + `<button class="nv nv-svg nv-ai ${aiIsOpen() ? "on" : ""}" data-act="ai" title="IA do DBD Builds: pergunte qualquer coisa sobre o jogo" aria-label="IA do DBD Builds">${AIICON}</button>`
    + `<button class="nv nv-tour" data-act="tour" title="Tour pelo programa" aria-label="Tour pelo programa">${TOURICON}</button>`
    + b(`data-act="shrine"`, "shrine", "Santuário dos Segredos da semana", false)
    + (pendingTranslations(DBD).length ? b(`data-act="translations"`, "note", "Traduções pendentes", false).replace("</button>", `<span class="nv-badge">${pendingTranslations(DBD).length}</span></button>`) : "")
    + b(`data-act="keys"`, "info", "Atalhos do teclado (?)", false)
    + `<button class="nv nv-svg" data-act="settings" title="Configurações" aria-label="Configurações">${GEAR}</button>`
    + (store.prefs && store.prefs.updNotice ? b(`data-act="update"`, "bloodweb", "Há dados novos do jogo: clique para ver e atualizar", false).replace("</button>", `<span class="nv-badge upd">!</span></button>`) : b(`data-act="update"`, "bloodweb", "Atualizar dados do jogo", false));
}
async function goBack() {
  if ($(".modal")) return;
  if (ui.view === "info") { ui.view = ui.infoBack || "home"; if (ui.view !== "build" && ui.view !== "list") ui.role = null; return render(); }
  if (ui.view === "build") { if (!(await confirmLeave())) return; ui.view = "list"; ui.draft = null; ui.slot = null; return render(); }
  if (ui.view === "list") { ui.view = "home"; ui.role = null; ui.sel = null; return render(); }
}
const BACK = `<button class="gback" data-act="back"><svg viewBox="0 0 10 16"><path d="M8 2 2 8l6 6" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>Voltar<kbd>Esc</kbd></button>`;
function render() {
  $("#shell").classList.toggle("no-rail", ui.view === "home" || ui.view === "info"); // início: sem painel lateral, conteúdo centralizado
  renderNav();
  renderRail();
  if (ui.view === "home") renderHome();
  else if (ui.view === "info") renderInfo();
  else if (ui.view === "list") renderList();
  else renderBuilder();
}
async function setRole(role) {
  if (!(await confirmLeave())) return;
  ui.role = role; ui.view = "list"; ui.draft = null; ui.slot = null;
  render();
}
async function openProfile(id) {
  if (ui.draft && ui.draft.id === id) return;
  if (!(await confirmLeave())) return;
  const p = store.profiles.find((x) => x.id === id);
  if (!p) return;
  ui.draft = JSON.parse(JSON.stringify(p));
  ui.savedJson = JSON.stringify(ui.draft);
  ui.role = p.role; ui.view = "build"; ui.slot = p.role === "K" && !p.killer ? "killer" : p.role === "S" && !p.item ? "perk0" : "perk0";
  ui.search = ""; ui.filter = "all"; ui.tag = null; ui.status = null;
  ui.undo = []; ui.redo = []; ui.locks = new Set();
  render();
}
async function newProfile() {
  if (!(await confirmLeave())) return;
  const name = await askName();
  if (!name) return;
  const p = blank(ui.role);
  p.name = name;
  p.updated = Date.now();
  store.profiles.push(p);
  await saveStore();
  ui.draft = null;
  await openProfile(p.id);
  ui.slot = ui.role === "K" ? "killer" : "perk0";
  renderBuilder();
}
async function renameProfile(id) {
  const p = store.profiles.find((x) => x.id === id);
  const draftIsIt = ui.draft && ui.draft.id === id;
  const current = draftIsIt ? ui.draft.name : p ? p.name : "";
  const name = await askName(current || "Sem nome");
  if (!name || name === current) return;
  if (p) { p.name = name; p.updated = Date.now(); await saveStore(); }
  if (draftIsIt) {
    ui.draft.name = name;
    if (ui.savedJson) { const sv = JSON.parse(ui.savedJson); sv.name = name; ui.savedJson = JSON.stringify(sv); }
    const inp = $("#bname"); if (inp) inp.value = name;
    markDirty();
  }
  toast("Nome do perfil atualizado.");
  renderRail();
  if (ui.view === "list") renderList();
}
async function saveDraft() {
  const d = ui.draft;
  d.name = (d.name || "").trim() || "Sem nome";
  d.updated = Date.now();
  const i = store.profiles.findIndex((p) => p.id === d.id);
  const copy = JSON.parse(JSON.stringify(d));
  if (i >= 0) store.profiles[i] = copy; else store.profiles.push(copy);
  try {
    await saveStore();
    ui.savedJson = JSON.stringify(d);
    toast("Perfil salvo.");
    autoBackup();
  } catch (e) {
    toast("Erro ao salvar: " + e);
  }
  renderRail();
  if (ui.view === "build") { const b = $(".dirty"); if (b) b.remove(); }
}

/* ───────────── 8. build aleatória ───────────── */
const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
function randomBuild() {
  const d = ui.draft;
  pushUndo();
  const L = (k) => ui.locks.has(k);
  const ownP = owned("perks"), ownK = owned("killers");
  let pool = DBD.perks.filter((p) => p.role === d.role);
  if (ownP.size) pool = pool.filter((p) => ownP.has(p.name));
  const keep = d.perks.filter((n, i) => n && L("perk" + i));
  for (let i = 0; i < 4; i++) {
    if (L("perk" + i) && d.perks[i]) continue;
    const opts = pool.filter((p) => !keep.includes(p.name));
    d.perks[i] = opts.length ? pickOne(opts).name : null;
    if (d.perks[i]) keep.push(d.perks[i]);
  }
  let addonPool;
  if (d.role === "K") {
    if (!(L("killer") && d.killer)) {
      let ks = DBD.killers;
      if (ownK.size) ks = ks.filter((k) => ownK.has(k.name));
      const nk = pickOne(ks).name;
      if (nk !== d.killer) { d.addons = [null, null]; ui.locks.delete("addon0"); ui.locks.delete("addon1"); }
      d.killer = nk;
    }
    addonPool = DBD.addons.filter((a) => a.role === "K" && a.killer === d.killer);
  } else {
    if (!(L("item") && d.item)) {
      const ni = pickOne(DBD.items.filter((i) => !["unused", "limited", "event"].includes(i.rarity) && DBD.addons.some((a) => a.role === "S" && a.category === i.category)));
      if (!d.item || byName.items.get(d.item).category !== ni.category) { d.addons = [null, null]; ui.locks.delete("addon0"); ui.locks.delete("addon1"); }
      d.item = ni.name;
    }
    const cat = byName.items.get(d.item).category;
    addonPool = DBD.addons.filter((a) => a.role === "S" && a.category === cat);
  }
  for (let i = 0; i < 2; i++) {
    if (L("addon" + i) && d.addons[i]) continue;
    const opts = addonPool.filter((a) => !d.addons.includes(a.name) && a.rarity !== "unused");
    d.addons[i] = opts.length ? pickOne(opts).name : null;
  }
  if (!(L("offering") && d.offering)) {
    const offs = DBD.offerings.filter((o) => (o.role === "both" || o.role === d.role) && o.rarity !== "unused");
    d.offering = pickOne(offs).name;
  }
  d.off = {};
  renderBuilder();
  toast(ownP.size ? "Build aleatória (só com as perks que você marcou como suas)." : "Build aleatória gerada. Trave o que quiser manter e role de novo.");
}

/* ───────────── 3. compartilhar, importar, backup ───────────── */
function shareText(p) {
  const tier = (i) => " " + "I".repeat(p.tiers[i] || 3);
  const lines = [`${p.name || "Build"} (${p.role === "K" ? "Killer" : "Survivor"})`];
  if (p.role === "K") lines.push(`Killer: ${p.killer ? KDN(p.killer) : "-"}`); else { if (p.char) lines.push(`Personagem: ${p.char}`); lines.push(`Item: ${p.item ? DN("items", p.item) : "-"}`); }
  lines.push(`Add-ons: ${p.addons.filter(Boolean).map((n) => DN("addons", n)).join(", ") || "-"}`);
  lines.push(`Oferenda: ${p.offering ? DN("offerings", p.offering) : "-"}`);
  lines.push(`Perks: ${p.perks.map((n, i) => (n ? DN("perks", n) + tier(i) : null)).filter(Boolean).join(", ") || "-"}`);
  if (p.notes) lines.push(`Notas: ${p.notes}`);
  lines.push(`Código (DBD Builds): ${encodeBuild(p, DBD)}`);
  return lines.join("\n");
}
async function copy(txt, msg) {
  try { await navigator.clipboard.writeText(txt); toast(msg); } catch { toast("Não consegui copiar. Selecione o texto e use Ctrl+C."); }
}
async function shareBuild(p) {
  const txt = shareText(p);
  const r = await modal({
    title: "Compartilhar build", w: 640, help: "share",
    body: `<p class="dlg-text">Cole este texto no Discord ou onde quiser. Quem tiver o DBD Builds importa com o botão <b>Importar build</b> (o código no fim do texto basta).</p>
      <textarea class="field share" readonly spellcheck="false">${esc(txt)}</textarea>`,
    actions: [{ label: "Fechar", cls: "ghost", value: () => null }, { label: "Salvar em arquivo…", value: () => "file" }, { label: "Copiar só o código", value: () => "code" }, { label: "Copiar texto", cls: "primary", def: true, value: () => "text" }],
  });
  if (r === "file") return saveProfileFile(p);
  if (r === "text") copy(txt, "Texto da build copiado.");
  if (r === "code") copy(encodeBuild(p, DBD), "Código copiado.");
}
/** Salva um perfil num arquivo .json (mesmo formato do backup: Restaurar lê). O nome do arquivo já vem com o nome do perfil. */
async function saveProfileFile(p) {
  const fname = ((p.name || "").replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").trim().replace(/^[.\s]+|[.\s]+$/g, "") || "perfil").slice(0, 80) + ".json";
  const json = JSON.stringify({ app: "DBD Builds", v: 1, date: new Date().toISOString(), profiles: [p] }, null, 1);
  if (!invoke) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([json], { type: "application/json" })); a.download = fname; a.click(); return; }
  try {
    const path = await invoke("save_profile_as", { json, name: fname });
    if (!path) return;
    const r = await modal({ title: "Perfil salvo", body: `<p class="dlg-text"><b>${esc(path)}</b></p><p class="dlg-text">Para abrir de novo: Lista de perfis › <b>Restaurar</b> › Juntar.</p>`,
      actions: [{ label: "OK", cls: "ghost", value: () => null }, { label: "Mostrar na pasta", cls: "primary", def: true, value: () => "show" }] });
    if (r === "show") invoke("reveal_backup", { path });
  } catch (e) { toast("Erro ao salvar o perfil: " + e); }
}
function cleanImported(o) {
  // mantém só nomes que existem nos dados; avisa sobre o resto
  const miss = [];
  const ok = (kind, n) => { if (!n) return null; const e = byName[kind].get(deaccent(n)); if (!e) { miss.push(n); return null; } return e.name; };
  const p = blank(o.role);
  Object.assign(p, { name: o.name, notes: o.notes, tiers: o.tiers.map((t) => [1, 2, 3].includes(t) ? t : 3) });
  p.perks = o.perks.map((n) => { const e = ok("perks", n); return e && byName.perks.get(e).role === o.role ? e : null; });
  p.offering = ok("offerings", o.offering);
  if (o.role === "K") { const k = o.killer && killers.get(deaccent(o.killer)); if (o.killer && !k) miss.push(o.killer); p.killer = k ? k.name : null; }
  else p.item = ok("items", o.item);
  p.addons = o.addons.map((n) => ok("addons", n));
  return { p, miss };
}
async function importBuild() {
  const txt = await modal({
    title: "Importar build", w: 620, help: "import",
    body: `<p class="dlg-text">Cole o texto ou o código que recebeu (um código como <b>2rizn7ad-9ils-pdix-...</b>; códigos antigos <b>DBDB2:</b> e <b>DBDB1:</b> também funcionam).</p><textarea class="field share" id="imptxt" spellcheck="false" placeholder="xxxxxxxx-xxxx-xxxx-…"></textarea>`,
    actions: [{ label: "Cancelar", cls: "ghost", value: () => null }, { label: "Importar", cls: "primary", value: (m) => m.querySelector("#imptxt").value }],
  });
  if (!txt) return;
  let o;
  try { o = decodeBuild(txt, DBD); } catch (e) { toast(e.message || "Código inválido."); return; }
  const { p, miss } = cleanImported(o);
  // DBDB2 de alguém com dados mais novos: a peça não existe aqui (fica vazia, como no DBDB1)
  for (const k of o.unknownIds || []) miss.push(`${k} que ainda não está nos seus dados (use Atualizar dados do jogo)`);
  p.updated = Date.now();
  store.profiles.push(p);
  await saveStore();
  toast(miss.length ? `Importado. Não existem nos dados: ${miss.join(", ")}.` : "Build importada.");
  ui.draft = null;
  await openProfile(p.id);
}
async function backupAll() {
  const json = JSON.stringify({ app: "DBD Builds", v: 1, date: new Date().toISOString(), profiles: store.profiles, owned: store.owned }, null, 1);
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");
  const name = `perfis-${stamp}.json`;
  if (!invoke) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([json], { type: "application/json" })); a.download = name; a.click();
    return toast("Backup baixado.");
  }
  try {
    const path = await invoke("save_backup", { json, name });
    const r = await modal({ title: "Backup salvo", body: `<p class="dlg-text">${store.profiles.length} perfis salvos em:<br><b>${esc(path)}</b></p>`,
      actions: [{ label: "OK", cls: "ghost", value: () => null }, { label: "Mostrar na pasta", cls: "primary", def: true, value: () => "show" }] });
    if (r === "show") invoke("reveal_backup", { path });
  } catch (e) { toast("Erro ao salvar o backup: " + e); }
}
function restoreBackup() {
  const inp = document.createElement("input");
  inp.type = "file"; inp.accept = ".json,application/json";
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    let data;
    try { data = JSON.parse(await f.text()); if (!Array.isArray(data.profiles)) throw 0; } catch { toast("Esse arquivo não é um backup do DBD Builds."); return; }
    const mode = await modal({
      title: "Restaurar backup", help: "restore",
      body: `<p class="dlg-text">O backup tem <b>${data.profiles.length}</b> perfis. Você tem <b>${store.profiles.length}</b> agora.</p><p class="dlg-text"><b>Juntar</b> mantém os atuais e adiciona os do backup (os iguais são atualizados). <b>Substituir</b> apaga os atuais e fica só com o backup.</p>`,
      actions: [{ label: "Cancelar", cls: "ghost", value: () => null }, { label: "Substituir", value: () => "replace" }, { label: "Juntar", cls: "primary", def: true, value: () => "merge" }],
    });
    if (!mode) return;
    if (!(await confirmLeave())) return;
    const valid = data.profiles.filter((p) => p && (p.role === "S" || p.role === "K") && Array.isArray(p.perks));
    if (mode === "replace") store.profiles = valid;
    else for (const p of valid) { const i = store.profiles.findIndex((x) => x.id === p.id); if (i >= 0) store.profiles[i] = p; else store.profiles.push(p); }
    if (data.owned && mode === "replace") store.owned = data.owned;
    storeDefaults();
    await saveStore();
    ui.draft = null; if (ui.view === "build") ui.view = "list";
    render();
    toast(`${valid.length} perfis restaurados.`);
  };
  inp.click();
}

/* ───────────── 5. comparar builds ───────────── */
function compareBuilds() {
  const list = profilesOf(ui.role);
  if (list.length < 2) return toast("Você precisa de pelo menos 2 perfis deste lado.");
  const opts = (sel) => list.map((p) => `<option value="${p.id}" ${p.id === sel ? "selected" : ""}>${esc(p.name || "Sem nome")}</option>`).join("");
  const p = modal({
    title: "Comparar builds", w: 900, help: "compare",
    body: `<div class="cmp-pick"><select class="field" id="cmpa">${opts(list[0].id)}</select><span>contra</span><select class="field" id="cmpb">${opts(list[1].id)}</select></div><div id="cmpout"></div>`,
    actions: [{ label: "Fechar", cls: "primary", def: true, value: () => null }],
  });
  const draw = () => {
    const A = store.profiles.find((x) => x.id === $("#cmpa").value), B = store.profiles.find((x) => x.id === $("#cmpb").value);
    const ta = new Map(totalsOf(A).map((x) => [x.stat, x.total])), tb = new Map(totalsOf(B).map((x) => [x.stat, x.total]));
    const stats = [...new Set([...ta.keys(), ...tb.keys()])].sort((x, y) => statName(x).localeCompare(statName(y), "pt-BR"));
    const cell = (v) => v === undefined ? `<span class="faint">—</span>` : `<b class="${v > 0 ? "pos" : "neg"}">${fmtPct(v)}</b>`;
    const diff = (a = 0, b = 0) => { const v = b - a; return Math.abs(v) < 1e-9 ? `<span class="faint">igual</span>` : `<b class="${v > 0 ? "pos" : "neg"}">${fmtPct(v)}</b>`; };
    const perksOf = (P) => P.perks.map((n) => (n ? DN("perks", n) : "—")).join(", ");
    const both = new Set(A.perks.filter((n) => n && B.perks.includes(n)));
    $("#cmpout").innerHTML = `<div class="cmp-cards">${[A, B].map((P) => profCard(P).replace("<button", "<div").replace(/<\/button>\s*$/, "</div>").replace(/data-open="[^"]*"/, "")).join("")}</div>
      <table class="cmp"><thead><tr><th>Efeito</th><th>${esc(A.name)}</th><th>${esc(B.name)}</th><th>Diferença (2ª − 1ª)</th></tr></thead><tbody>
      ${stats.map((st) => `<tr><td>${statIcon(st)}${esc(statName(st))}</td><td>${cell(ta.get(st))}</td><td>${cell(tb.get(st))}</td><td>${diff(ta.get(st), tb.get(st))}</td></tr>`).join("") || `<tr><td colspan="4" class="faint">Nenhuma das duas tem bônus em %.</td></tr>`}
      </tbody></table>
      <p class="dlg-text"><b>Perks em comum:</b> ${[...both].map((n) => esc(DN("perks", n))).join(", ") || "nenhuma"}.<br><b>${esc(A.name)}:</b> ${esc(perksOf(A))}<br><b>${esc(B.name)}:</b> ${esc(perksOf(B))}</p>`;
  };
  setTimeout(() => { draw(); $("#cmpa").addEventListener("change", draw); $("#cmpb").addEventListener("change", draw); }, 0);
  return p;
}

/* ───────────── 12. atualizar dados do jogo ───────────── */
async function updateData() {
  if (!invoke) return toast("A atualização só funciona no programa (EXE).");
  const go = await modal({
    title: "Atualizar dados do jogo", w: 600, help: "update",
    body: `<p class="dlg-text">Compara os dados embutidos (${esc(DBD.scraped)}${DBD.extraDate ? `, atualizados em ${esc(DBD.extraDate)}` : ""}) com o texto oficial do jogo (dbd.tricky.lol) e baixa os ícones do Dead by Daylight Wiki.</p>
      <p class="dlg-text">Perks, itens, add-ons, oferendas e killers <b>novos</b> entram com o texto oficial em inglês. Textos que <b>mudaram</b> num patch passam a mostrar a versão oficial nova (em inglês). Seus perfis não são alterados.</p>`,
    actions: [{ label: "Cancelar", cls: "ghost", value: () => false }, { label: "Verificar agora", cls: "primary", def: true, value: () => true }],
  });
  if (!go) return;
  const veil = document.createElement("div"); veil.className = "veil";
  const box = document.createElement("div"); box.className = "modal"; box.style.setProperty("--w", "520px");
  box.innerHTML = `<div class="modal-head"><h3>Atualizando…</h3></div><div class="modal-body"><p class="dlg-text" id="updmsg">Conectando…</p></div>`;
  $("#layer").append(veil, box);
  const done = () => { veil.remove(); box.remove(); };
  let res;
  try {
    res = await checkUpdate({
      known: KNOWN, DBD, prev: EXTRA,
      fetchText: (url) => invoke("fetch_text", { url }),
      fetchImage: (url) => invoke("fetch_image", { url }),
      progress: (m) => { const e = $("#updmsg"); if (e) e.textContent = m; },
    });
  } catch (e) { done(); return modal({ title: "Não foi possível atualizar", body: `<p class="dlg-text">${esc(String(e))}</p><p class="dlg-text">Confira a internet e tente de novo.</p>`, actions: [{ label: "OK", cls: "primary", def: true, value: () => null }] }); }
  done();
  const { extra, report } = res;
  if (!report.novos.length && !report.alterados.length) {
    if (store.prefs.updNotice) { store.prefs.updNotice = null; saveStore(); renderNav(); }
    return modal({ title: "Tudo em dia", body: `<p class="dlg-text">Nenhuma perk, item, add-on, oferenda ou killer novo, e nenhum texto mudou desde os dados embutidos.</p>`, actions: [{ label: "OK", cls: "primary", def: true, value: () => null }] });
  }
  const li = (a) => a.slice(0, 40).map((x) => `<li>${esc(x)}</li>`).join("") + (a.length > 40 ? `<li>… e mais ${a.length - 40}</li>` : "");
  const ok = await modal({
    title: "Atualização encontrada", w: 640,
    body: `${report.novos.length ? `<h6 class="upd-h">${report.novos.length} novos</h6><ul class="upd">${li(report.novos)}</ul>` : ""}
      ${report.alterados.length ? `<h6 class="upd-h">${report.alterados.length} com texto alterado</h6><ul class="upd">${li(report.alterados)}</ul>` : ""}
      <p class="dlg-text">Os novos aparecem com a etiqueta <b>Novo</b>. A soma de bônus em % usa os números lidos do texto oficial em inglês.</p>`,
    actions: [{ label: "Agora não", cls: "ghost", value: () => false }, { label: "Aplicar e recarregar", cls: "primary", def: true, value: () => true }],
  });
  if (!ok) return;
  if (!(await confirmLeave())) return;
  try { await saveExtra(extra); } catch (e) { return toast("Erro ao salvar os dados novos: " + e); }
  store.prefs.updNotice = null;
  await saveStore();
  location.reload();
}

/* ───────────── 1. Santuário dos Segredos ───────────── */
function shrinePerk(id) {
  const official = KNOWN.perkNames && KNOWN.perkNames[id];
  const key = (n) => fold(String(n || "")).replace(/[^a-z0-9]/g, "");
  const k = key(official || id);
  return DBD.perks.find((p) => key(p.name) === k || key(p.name_wiki) === k) || null;
}
async function openShrine() {
  let data = null, err = null;
  try {
    const txt = invoke ? await invoke("fetch_text", { url: "https://dbd.tricky.lol/api/shrine" }) : await (await fetch("https://dbd.tricky.lol/api/shrine")).text();
    data = JSON.parse(txt);
    store.prefs.shrine = data;
    saveStore();
  } catch (e) { err = String(e); data = store.prefs.shrine || null; }
  if (!data) return modal({ title: "Santuário dos Segredos", body: `<p class="dlg-text">Não consegui baixar o santuário desta semana (${esc(err)}). Confira a internet.</p>`, actions: [{ label: "OK", cls: "primary", def: true, value: () => null }] });
  const draw = () => {
    const own = owned("perks");
    const left = Math.max(0, data.end * 1000 - Date.now());
    const dd = Math.floor(left / 864e5), hh = Math.floor(left % 864e5 / 36e5);
    const cards = data.perks.map((x) => {
      const p = shrinePerk(x.id);
      if (!p) return `<div class="shr unknown"><b>${esc(KNOWN.perkNames[x.id] || x.id)}</b><span>Ainda não está nos dados. Use Atualizar dados do jogo.</span></div>`;
      const mine = own.has(p.name);
      return `<div class="shr ${mine ? "mine" : ""}">${tile("perks", p, 3)}<b>${esc(dn(p))}</b><span>${p.owner ? "Perk de " + esc(ownerDn(p.owner)) : "Perk geral"} · ${p.role === "K" ? "Killer" : "Survivor"}</span>
        <span class="shr-price"><img src="${UIC("shards")}" alt="">${(x.shards || 0).toLocaleString(I18N.lang === "en" ? "en-US" : "pt-BR")}</span>
        <button class="btn sm ${mine ? "" : "primary"}" data-shrown="${esc(p.name)}">${mine ? "Já é minha" : "Marcar como minha"}</button></div>`;
    }).join("");
    const missing = data.perks.map((x) => shrinePerk(x.id)).filter((p) => p && !own.has(p.name)).length;
    $("#shrbody").innerHTML = `<p class="dlg-text">Troca em <b>${dd} d ${hh} h</b>${err ? " · sem conexão, mostrando a última versão baixada" : ""}. ${missing ? `Você ainda não marcou <b>${missing}</b> destas como suas.` : "Você já tem todas."}</p><div class="shr-grid">${cards}</div>`;
  };
  setTimeout(() => {
    draw();
    $("#shrbody").addEventListener("click", async (e) => {
      const b = e.target.closest("[data-shrown]");
      if (!b) return;
      const set = owned("perks"); const n = b.dataset.shrown;
      if (set.has(n)) set.delete(n); else set.add(n);
      store.owned.perks = [...set]; await saveStore(); draw();
      if (ui.view === "build") renderInventory();
    });
  }, 0);
  return modal({ title: "Santuário dos Segredos", w: 820, help: "shrine", body: `<div id="shrbody"></div>`, actions: [{ label: "Fechar", cls: "primary", def: true, value: () => null }] });
}

/* ───────────── 4. build como imagem ───────────── */
const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
/* ───────────── 10. formatos da imagem ───────────── */
const IMG_FMTS = [["wide", "Larga", "1200 × 675: a build completa com bônus e notas"], ["tall", "Vertical", "1080 × 1920: para stories e status"], ["compact", "Compacta", "1000 × 520: perks e peças com nomes, para colar no Discord"]];
const posCol = (pos) => (store.prefs && store.prefs.cb ? (pos ? "#4aa3ff" : "#ff9f1a") : (pos ? "#7fb35a" : "#e0473f"));
const cbMark = (pos) => (store.prefs && store.prefs.cb ? (pos ? "▲ " : "▼ ") : "");
/** Ferramentas de desenho comuns aos formatos. */
function canvasKit(g) {
  const drawTile = async (kind, e, tier, x, y, sz) => {
    if (kind === "killers") { const im = await loadImg(e.img); if (im) g.drawImage(im, x, y, sz, sz); return; }
    const b = await loadImg(bgFor(kind, e, tier)); const ic = await loadImg(e.img);
    if (b) g.drawImage(b, x, y, sz, sz);
    const ins = kind === "perks" ? .06 : .08;
    if (ic) g.drawImage(ic, x + sz * ins, y + sz * ins, sz * (1 - 2 * ins), sz * (1 - 2 * ins));
  };
  const label = (t, x, y, w, max = 17) => {
    g.fillStyle = "#e8e4de"; g.textAlign = "center"; g.textBaseline = "middle";
    const txt = t.toUpperCase();
    let fs = max;
    for (; fs > 12; fs--) { g.font = `700 ${fs}px 'Roboto Condensed'`; if (g.measureText(txt).width <= w) break; }
    if (g.measureText(txt).width <= w) g.fillText(txt, x + w / 2, y);
    else {
      const words = txt.split(" "); let a1 = "";
      while (words.length && g.measureText(a1 + words[0]).width <= w) a1 += words.shift() + " ";
      g.fillText(a1.trim(), x + w / 2, y); g.fillText(words.join(" "), x + w / 2, y + fs + 2);
    }
    g.textAlign = "left";
  };
  // texto centralizado que encolhe até `min` e depois quebra em no máximo 2 linhas; devolve o y abaixo da última linha
  const fit = (txt, x, y, w, max, min, weight, col) => {
    g.fillStyle = col; g.textAlign = "center";
    let fs = max;
    for (; fs > min; fs--) { g.font = `${weight} ${fs}px 'Roboto Condensed'`; if (g.measureText(txt).width <= w) break; }
    g.font = `${weight} ${fs}px 'Roboto Condensed'`;
    const lines = []; let cur = "";
    for (const wd of txt.split(" ")) { const t = cur ? cur + " " + wd : wd; if (!cur || g.measureText(t).width <= w) cur = t; else { lines.push(cur); cur = wd; } }
    if (cur) lines.push(cur);
    if (lines.length > 2) {
      let l2 = lines.slice(1).join(" ");
      while (l2.length && g.measureText(l2 + "…").width > w) l2 = l2.slice(0, -1);
      lines.length = 1; lines.push(l2.trim() + "…");
    }
    lines.forEach((l, i) => g.fillText(l, x + w / 2, y + i * (fs + 2)));
    g.textAlign = "left";
    return y + lines.length * (fs + 2);
  };
  // nome em inglês (branco) e, embaixo, em português (cinza) quando for diferente
  const label2 = (kind, e, x, y, w, max = 17) => {
    const en = kind === "killers" ? "The " + e.name : e.name;
    const pt = e.name_pt && fold(e.name_pt) !== fold(en) ? e.name_pt : "";
    const ny = fit(en.toUpperCase(), x, y, w, max, Math.round(max * .72), 700, "#e8e4de");
    return pt ? fit(pt.toUpperCase(), x, ny + 1, w, Math.round(max * .82), Math.round(max * .62), 600, "#9d978f") : ny;
  };
  const portrait = async (ch, cx, cy, rad) => {
    const im = await loadImg(ch.img);
    if (!im) return;
    g.save(); g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.closePath(); g.fillStyle = "#1c1b20"; g.fill(); g.clip();
    g.drawImage(im, cx - rad, cy - rad, rad * 2, rad * 2); g.restore();
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.stroke();
  };
  return { drawTile, label, label2, portrait };
}
async function fontsReady() { await Promise.all(["800 64px 'Roboto Condensed'", "700 20px 'Roboto Condensed'", "400 16px Roboto"].map((f) => document.fonts.load(f))); }
async function drawWide(p) {
  await Promise.all(["800 64px 'Roboto Condensed'", "700 20px 'Roboto Condensed'", "400 16px Roboto"].map((f) => document.fonts.load(f)));
  const W = 1200, H = 675, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const K = p.role === "K";
  const bg = await loadImg(`img/poster_${K ? "killer" : "survivor"}.webp`);
  g.fillStyle = "#08080a"; g.fillRect(0, 0, W, H);
  if (bg) { const s = H / bg.height; g.globalAlpha = .55; g.drawImage(bg, W - bg.width * s * .95, 0, bg.width * s, H); g.globalAlpha = 1; }
  const grad = g.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, "rgba(6,6,8,.97)"); grad.addColorStop(.55, "rgba(6,6,8,.9)"); grad.addColorStop(1, "rgba(6,6,8,.35)");
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  const red = "#c4161d";
  g.fillStyle = red; g.fillRect(56, 54, 5, 22);
  g.fillStyle = "#c4bfb7"; g.font = "700 20px 'Roboto Condensed'"; g.textBaseline = "middle";
  g.fillText((K ? "KILLER" : "SURVIVOR") + (K && p.killer ? "  ·  " + KDN(p.killer).toUpperCase() : ""), 72, 66);
  g.fillStyle = "#fff"; g.font = "800 60px 'Roboto Condensed'";
  g.fillText((p.name || "Build").toUpperCase().slice(0, 30), 54, 122);
  const ch = !K && p.char && charOf(p.char);
  if (ch) {
    const im = await loadImg(ch.img);
    if (im) {
      g.save(); g.beginPath(); g.arc(1086, 86, 62, 0, Math.PI * 2); g.closePath();
      g.fillStyle = "#1c1b20"; g.fill(); g.clip(); g.drawImage(im, 1024, 20, 124, 124); g.restore();
      g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2; g.beginPath(); g.arc(1086, 86, 62, 0, Math.PI * 2); g.stroke();
      g.fillStyle = "#c4bfb7"; g.font = "700 15px 'Roboto Condensed'"; g.textAlign = "center"; g.fillText(ch.name.toUpperCase(), 1086, 166); g.textAlign = "left";
    }
  }
  // legendas: nome em inglês e, embaixo, em português (encolhe e quebra para as vizinhas nunca se sobreporem)
  const { drawTile, label2 } = canvasKit(g);
  for (let i = 0; i < 4; i++) {
    const e = p.perks[i] && byName.perks.get(p.perks[i]);
    const x = 54 + i * 168, y = 156;
    if (e) { await drawTile("perks", e, p.tiers[i], x + 7, y, 136); label2("perks", e, x, y + 152, 150); }
    else { g.strokeStyle = "rgba(255,255,255,.15)"; g.strokeRect(x + 40, y + 33, 70, 70); }
  }
  const gy = 392;
  const main = K ? p.killer && killers.get(p.killer) : p.item && byName.items.get(p.item);
  if (main) { await drawTile(K ? "killers" : "items", main, 3, 59, gy, 100); label2(K ? "killers" : "items", main, 40, gy + 116, 138); }
  for (let i = 0; i < 2; i++) { const a = p.addons[i] && byName.addons.get(p.addons[i]); if (a) { await drawTile("addons", a, 3, 214 + i * 120, gy + 8, 84); label2("addons", a, 200 + i * 120, gy + 116, 112); } }
  const off = p.offering && byName.offerings.get(p.offering);
  if (off) { await drawTile("offerings", off, 3, 524, gy + 4, 92); label2("offerings", off, 490, gy + 116, 160); }
  // bonuses
  const tot = totalsOf(p).slice(0, 7);
  let ty = 180;
  g.fillStyle = red; g.fillRect(760, 160, 4, 18);
  g.fillStyle = "#c4bfb7"; g.font = "700 18px 'Roboto Condensed'"; g.fillText(tr("BÔNUS SOMADOS"), 774, 170);
  ty = 210;
  for (const t of tot) {
    g.fillStyle = posCol(t.total > 0); g.font = "800 24px 'Roboto Condensed'"; g.fillText(cbMark(t.total > 0) + fmtPct(t.total), 760, ty);
    g.fillStyle = "#eeebe6"; g.font = "600 17px 'Roboto Condensed'"; g.fillText(statName(t.stat).toUpperCase().slice(0, 34), 860, ty);
    ty += 36;
  }
  if (!tot.length) { g.fillStyle = "#8f8a83"; g.font = "400 16px Roboto"; g.fillText(tr("Sem bônus em %"), 760, ty); }
  if (p.notes) {
    g.fillStyle = "#c4bfb7"; g.font = "italic 400 16px Roboto";
    const words = p.notes.split(/\s+/); let line = "", ny = Math.max(ty + 16, 470);
    for (const w of words) { if (g.measureText(line + w).width > 380) { g.fillText(line, 760, ny); ny += 22; line = ""; if (ny > 600) break; } line += w + " "; }
    if (ny <= 600) g.fillText(line, 760, ny);
  }
  const logo = await loadImg(UIC("logo"));
  if (logo) g.drawImage(logo, 54, 600, 30, 30);
  g.fillStyle = "#8f8a83"; g.font = "700 16px 'Roboto Condensed'"; g.fillText("DBD BUILDS", 92, 616);
  g.font = "400 13px Roboto"; g.fillText(tr("Código:") + " " + encodeBuild(p, DBD).slice(0, 60) + (encodeBuild(p, DBD).length > 60 ? "…" : ""), 220, 616);
  return c.toDataURL("image/png");
}
/** Vertical 1080 × 1920 (stories / status). */
async function drawTall(p) {
  await fontsReady();
  const W = 1080, H = 1920, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const { drawTile, label2, portrait } = canvasKit(g);
  const K = p.role === "K";
  g.fillStyle = "#08080a"; g.fillRect(0, 0, W, H);
  const bg = await loadImg(`img/poster_${K ? "killer" : "survivor"}.webp`);
  if (bg) { const s = H / bg.height; g.globalAlpha = .35; g.drawImage(bg, (W - bg.width * s) / 2, 0, bg.width * s, H); g.globalAlpha = 1; }
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "rgba(6,6,8,.55)"); gr.addColorStop(.35, "rgba(6,6,8,.88)"); gr.addColorStop(1, "rgba(6,6,8,.97)");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const red = "#c4161d";
  g.textBaseline = "middle";
  let y = 150;
  const ch = !K && p.char && charOf(p.char);
  if (ch) { await portrait(ch, W / 2, 190, 110); y = 340; }
  else if (K && p.killer && killers.get(p.killer)) { await drawTile("killers", killers.get(p.killer), 3, W / 2 - 110, 80, 220); y = 340; }
  g.fillStyle = red; g.fillRect(W / 2 - 60, y - 4, 120, 5);
  g.fillStyle = "#c4bfb7"; g.font = "700 30px 'Roboto Condensed'"; g.textAlign = "center";
  g.fillText((K ? "KILLER" : "SURVIVOR") + (ch ? "  ·  " + ch.name.toUpperCase() : K && p.killer ? "  ·  " + KDN(p.killer).toUpperCase() : ""), W / 2, y + 40);
  g.fillStyle = "#fff";
  let fs = 92; const name = (p.name || "Build").toUpperCase().slice(0, 30);
  for (; fs > 48; fs -= 4) { g.font = `800 ${fs}px 'Roboto Condensed'`; if (g.measureText(name).width <= W - 120) break; }
  g.fillText(name, W / 2, y + 120); g.textAlign = "left";
  // perks 2 × 2 (nome em inglês e, embaixo, em português)
  const py = y + 200, sz = 240;
  for (let i = 0; i < 4; i++) {
    const e = p.perks[i] && byName.perks.get(p.perks[i]);
    const x = i % 2 ? W / 2 + 40 : W / 2 - 40 - sz, yy = py + Math.floor(i / 2) * (sz + 150);
    if (e) { await drawTile("perks", e, p.tiers[i], x, yy, sz); label2("perks", e, x - 30, yy + sz + 24, sz + 60, 30); }
    else { g.strokeStyle = "rgba(255,255,255,.15)"; g.strokeRect(x + 60, yy + 60, 120, 120); }
  }
  // linha das peças
  const gy = py + 2 * (sz + 150) + 10;
  const gear = [];
  const main = K ? null : p.item && byName.items.get(p.item);
  if (main) gear.push(["items", main]);
  p.addons.forEach((n) => { const a = n && byName.addons.get(n); if (a) gear.push(["addons", a]); });
  const off = p.offering && byName.offerings.get(p.offering);
  if (off) gear.push(["offerings", off]);
  const gs = 140, gap = 100, gw = gear.length * gs + Math.max(0, gear.length - 1) * gap;
  let gb = gy;
  for (let i = 0; i < gear.length; i++) { const x = (W - gw) / 2 + i * (gs + gap); await drawTile(gear[i][0], gear[i][1], 3, x, gy, gs); gb = Math.max(gb, label2(gear[i][0], gear[i][1], x - gap / 2 + 4, gy + gs + 24, gs + gap - 8, 27)); }
  // bonuses
  const tot = totalsOf(p).slice(0, 6);
  // sobe os bônus só o necessário para a última linha caber na imagem
  let by = Math.min(gear.length ? gb + 50 : gy, H - 60 - 52 - Math.max(0, tot.length - 1) * 44);
  if (tot.length) {
    g.fillStyle = red; g.fillRect(90, by - 14, 5, 28);
    g.fillStyle = "#c4bfb7"; g.font = "700 28px 'Roboto Condensed'"; g.fillText(tr("BÔNUS SOMADOS"), 110, by); by += 52;
    for (const t of tot) {
      g.fillStyle = posCol(t.total > 0); g.font = "800 36px 'Roboto Condensed'"; g.fillText(cbMark(t.total > 0) + fmtPct(t.total), 90, by);
      g.fillStyle = "#eeebe6"; g.font = "600 27px 'Roboto Condensed'"; g.fillText(statName(t.stat).toUpperCase().slice(0, 34), 320, by);
      by += 44;
    }
  }
  // marca no canto de cima (embaixo ficam os bônus)
  const logo = await loadImg(UIC("logo"));
  if (logo) g.drawImage(logo, 60, 48, 44, 44);
  g.fillStyle = "#8f8a83"; g.font = "700 26px 'Roboto Condensed'"; g.fillText("DBD BUILDS", 116, 70);
  return c.toDataURL("image/png");
}
/** Compacta 1000 × 520: perks e peças com nomes em inglês e português (para colar no Discord). */
async function drawCompact(p) {
  await fontsReady();
  const W = 1000, H = 520, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const { drawTile, label2 } = canvasKit(g);
  const K = p.role === "K";
  g.fillStyle = "#0b0b0d"; g.fillRect(0, 0, W, H);
  g.textBaseline = "middle";
  g.fillStyle = "#c4161d"; g.fillRect(30, 26, 4, 22);
  g.fillStyle = "#fff"; g.font = "800 28px 'Roboto Condensed'"; g.fillText((p.name || "Build").toUpperCase().slice(0, 40), 44, 38);
  for (let i = 0; i < 4; i++) {
    const e = p.perks[i] && byName.perks.get(p.perks[i]);
    const x = 40 + i * 240, y = 66, sz = 160;
    if (e) { await drawTile("perks", e, p.tiers[i], x + 20, y, sz); label2("perks", e, x - 10, y + sz + 22, 220, 20); }
    else { g.strokeStyle = "rgba(255,255,255,.15)"; g.strokeRect(x + 65, y + 45, 70, 70); }
  }
  // linha das peças: item (ou killer), add-ons e oferenda
  const gear = [];
  const main = K ? p.killer && killers.get(p.killer) : p.item && byName.items.get(p.item);
  if (main) gear.push([K ? "killers" : "items", main]);
  p.addons.forEach((n) => { const a = n && byName.addons.get(n); if (a) gear.push(["addons", a]); });
  const off = p.offering && byName.offerings.get(p.offering);
  if (off) gear.push(["offerings", off]);
  const gy = 330, gs = 84;
  if (gear.length) { g.strokeStyle = "rgba(255,255,255,.08)"; g.beginPath(); g.moveTo(40, gy - 20); g.lineTo(W - 40, gy - 20); g.stroke(); }
  for (let i = 0; i < gear.length; i++) {
    const cx = 40 + i * 240 + 100;
    await drawTile(gear[i][0], gear[i][1], 3, cx - gs / 2, gy, gs);
    label2(gear[i][0], gear[i][1], cx - 110, gy + gs + 20, 220, 18);
  }
  return c.toDataURL("image/png");
}
async function exportImage(p) {
  if (!p) return;
  let fmt = IMG_FMTS.some(([k]) => k === store.prefs.imgFmt) ? store.prefs.imgFmt : "wide";
  let url, r;
  const dir = invoke ? await invoke("image_folder").catch(() => "") : "";
  for (;;) {
  url = await (fmt === "tall" ? drawTall(p) : fmt === "compact" ? drawCompact(p) : drawWide(p));
  r = await modal({
    title: "Build como imagem", w: 900, help: "image",
    body: `<div class="fmt-pick"><span class="flab">Formato</span>${IMG_FMTS.map(([k, l, d]) => `<button class="fchip ${fmt === k ? "on" : ""}" data-mval="fmt:${k}" title="${d}">${l}</button>`).join("")}</div>
      <img class="exp-img ${fmt}" src="${url}" alt="">${dir ? `<p class="exp-dir"><span>Pasta das imagens:</span> <b class="no-tr">${esc(dir)}</b></p>` : ""}`,
    actions: [{ label: "Fechar", cls: "ghost", value: () => null }, { label: "Copiar imagem", value: () => "copy" },
      ...(invoke ? [{ label: "Salvar em…", value: () => "saveas" }] : []),
      { label: invoke ? "Salvar PNG" : "Baixar PNG", cls: "primary", def: true, value: () => "save" }],
  });
  if (typeof r === "string" && r.startsWith("fmt:")) { fmt = r.slice(4); store.prefs.imgFmt = fmt; saveStore(); continue; }
  break;
  }
  const fname = `build-${(p.name || "build").normalize("NFD").replace(/[^\w-]+/g, "-").replace(/-+/g, "-").slice(0, 40)}${fmt === "wide" ? "" : "-" + fmt}.png`;
  if (r === "copy") {
    try { const blob = await (await fetch(url)).blob(); await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]); toast("Imagem copiada. Cole no Discord com Ctrl+V."); }
    catch { toast("Não consegui copiar a imagem. Use Salvar PNG."); }
  }
  if (r === "save" || r === "saveas") {
    if (!invoke) { const a = document.createElement("a"); a.href = url; a.download = fname; a.click(); return; }
    try {
      // "Salvar em…" abre a janela do Windows; a pasta escolhida vira a pasta das imagens
      const path = await invoke(r === "saveas" ? "save_png_as" : "save_png", { b64: url.split(",")[1], name: fname });
      if (!path) return;
      const s2 = await modal({ title: "Imagem salva", body: `<p class="dlg-text"><b>${esc(path)}</b></p>`, actions: [{ label: "OK", cls: "ghost", value: () => null }, { label: "Mostrar na pasta", cls: "primary", def: true, value: () => "show" }] });
      if (s2 === "show") invoke("reveal_backup", { path });
    } catch (e) { toast("Erro ao salvar a imagem: " + e); }
  }
}

/* ───────────── 12. atalhos ───────────── */
/** Janela de ajuda de uma parte (texto no idioma atual). */
function showHelp(key) {
  const h = HELP[key];
  if (!h) return;
  const en = I18N.lang === "en" ? 1 : 0;
  return modal({ title: h.t[en], w: 660, body: `<div class="no-tr help-body">${h.b[en]}</div>`,
    actions: [{ label: "Entendi", cls: "primary", def: true, value: () => null }] });
}
function showKeys() {
  const rows = [["Ctrl + F", "Pesquisar perk, item, add-on, oferenda ou killer pelo nome"], ["Ctrl + S", "Salvar o perfil aberto"], ["Ctrl + Z", "Desfazer a última mudança na build"],
    ["Ctrl + Y", "Refazer (também Ctrl + Shift + Z)"], ["Esc", "Voltar: build → lista → início (ou fechar janela aberta)"], ["Enter", "Confirmar a janela aberta / equipar o 1º resultado da pesquisa"],
    ["Arrastar perk", "Arraste uma perk sobre outra para trocar as duas de lugar"], ["Cadeado", "Trava um espaço: a build aleatória não mexe nele"], ["?", "Mostrar esta lista"]];
  return modal({ title: "Atalhos", w: 620, body: `<table class="keys">${rows.map(([k, v]) => `<tr><td>${k.split(" + ").map((x) => `<kbd>${esc(x)}</kbd>`).join(" + ")}</td><td>${esc(v)}</td></tr>`).join("")}</table>`,
    actions: [{ label: "Fechar", cls: "primary", def: true, value: () => null }] });
}

/* ───────────── 13. traduções pendentes ───────────── */
async function openTranslations() {
  const pend = pendingTranslations(DBD);
  if (!pend.length) return toast("Nenhuma tradução pendente.");
  const KPT = { perks: "Perk", items: "Item", addons: "Add-on", offerings: "Oferenda", killers: "Poder do killer" };
  const ask = () => {
    const j = {};
    for (const p of pend) (j[p.kind] ||= {})[p.name] = p.en;
    return `Traduza para pt-BR natural os textos oficiais abaixo do Dead by Daylight (DBD Builds). Mantenha os nomes em inglês, os mesmos números e as mesmas tags HTML. Devolva só o JSON com a mesma estrutura.\n\n${JSON.stringify(j, null, 1)}`;
  };
  const r = await modal({
    title: "Traduções pendentes", w: 760, help: "translations",
    body: `<p class="dlg-text">${pend.length} textos chegaram em inglês pela atualização. Copie o pedido, mande para o Claude e cole aqui o JSON que ele devolver.</p>
      <ul class="upd">${pend.slice(0, 60).map((p) => `<li>${esc(p.name)} <span class="faint">· ${KPT[p.kind]}</span></li>`).join("")}${pend.length > 60 ? `<li>… e mais ${pend.length - 60}</li>` : ""}</ul>
      <label class="lab">JSON traduzido</label><textarea class="field share" id="trjson" spellcheck="false" placeholder='{"perks": {"Nome": "texto em pt-BR"}}'></textarea>`,
    actions: [{ label: "Fechar", cls: "ghost", value: () => null }, { label: "Copiar pedido", value: () => "copy" }, { label: "Aplicar traduções", cls: "primary", value: (m) => ({ text: m.querySelector("#trjson").value }) }],
  });
  if (r === "copy") { await copy(ask(), "Pedido de tradução copiado."); return openTranslations(); }
  if (!r || !r.text.trim()) return;
  let res;
  try { res = parseTranslations(r.text, pend); } catch (e) { return toast(e.message || "JSON inválido."); }
  const n = Object.values(res.ok).reduce((t, m) => t + Object.keys(m).length, 0);
  if (!n) return toast(res.bad.length ? `Nada aplicado: números diferentes do original em ${res.bad.join(", ")}.` : "Nenhum texto do JSON corresponde aos pendentes.");
  const x = EXTRA || { date: DBD.extraDate, perks: [], items: [], addons: [], offerings: [], killers: [], changed: {} };
  x.translations ||= {};
  for (const [k, m] of Object.entries(res.ok)) Object.assign((x.translations[k] ||= {}), m);
  if (!(await confirmLeave())) return;
  await saveExtra(x);
  toast(`${n} traduções aplicadas${res.bad.length ? `; ${res.bad.length} recusadas por números diferentes` : ""}.`);
  setTimeout(() => location.reload(), 600);
}

/* ───────────── eventos ───────────── */
document.addEventListener("click", async (ev) => {
  const t = ev.target;
  const win = t.closest("[data-win]");
  if (win && tauri) {
    const w = tauri.window.getCurrentWindow();
    if (win.dataset.win === "min") w.minimize();
    else if (win.dataset.win === "max") w.toggleMaximize();
    else if (await confirmLeave()) w.close();
    return;
  }
  const hq = t.closest("[data-help]");
  if (hq) { ev.preventDefault(); return showHelp(hq.dataset.help); }
  const lg = t.closest("[data-lang]");
  if (lg) return langClick(lg.dataset.lang);
  if (langMenuOpen && !t.closest(".lang-menu")) { langMenuOpen = false; renderLang(); }
  const nav = t.closest("[data-nav]");
  if (nav) { if (ui.view === "home") return; if (!(await confirmLeave())) return; ui.view = "home"; ui.role = null; ui.draft = null; ui.slot = null; return render(); }
  const role = t.closest("[data-role]");
  if (role) return setRole(role.dataset.role);
  const gm = t.closest("[data-gmap]");
  if (gm && !t.closest("[data-gjump]")) return gMapPop(gm.dataset.gmap);
  const gk = t.closest("[data-gkiller]");
  if (gk && !t.closest("[data-gjump]")) return gKillerPop(gk.dataset.gkiller);
  const gs = t.closest("[data-gsurv]");
  if (gs && !t.closest("[data-gjump]")) return gSurvPop(gs.dataset.gsurv);
  const gt = t.closest("[data-gtab]");
  if (gt) { ui.gtab = gt.dataset.gtab; ui.gq = ""; return renderInfo(); }
  const gj = t.closest("[data-gjump]");
  if (gj) { ui.gtab = gj.dataset.gjump; ui.gq = ""; renderInfo(); const el = gj.dataset.gid && document.getElementById(gj.dataset.gid); if (el) el.scrollIntoView({ block: "start" }); return; }
  // 9. modo seleção: clicar no cartão marca/desmarca
  const bt = t.closest("[data-batch]");
  if (bt) return batchAction(bt.dataset.batch);
  if (ui.sel && ui.view === "list") {
    const pc = t.closest(".pgrid .pcard[data-pdrag]");
    if (pc) { ev.stopPropagation(); const id = pc.dataset.pdrag; ui.sel.has(id) ? ui.sel.delete(id) : ui.sel.add(id); return renderList(); }
  }
  const pin = t.closest("[data-pin]");
  if (pin) {
    ev.stopPropagation();
    const pr = store.profiles.find((x) => x.id === pin.dataset.pin);
    if (pr) { pr.pinned = !pr.pinned; if (ui.draft && ui.draft.id === pr.id) { ui.draft.pinned = pr.pinned; const sv = JSON.parse(ui.savedJson); sv.pinned = pr.pinned; ui.savedJson = JSON.stringify(sv); } await saveStore(); renderRail(); if (ui.view === "list") renderList(); }
    return;
  }
  const own = t.closest("[data-own]");
  if (own) {
    ev.stopPropagation();
    const [kind, nm] = own.dataset.own.split("|");
    const set = owned(kind);
    if (set.has(nm)) set.delete(nm); else set.add(nm);
    store.owned[kind] = [...set];
    await saveStore();
    return renderInventory();
  }
  const ownAll = t.closest("[data-own-all]");
  if (ownAll) {
    const kind = ownAll.dataset.ownAll;
    const names = [...document.querySelectorAll(`#inv [data-own^="${kind}|"]`)].map((x) => x.dataset.own.split("|")[1]);
    store.owned[kind] = [...new Set([...owned(kind), ...names])];
    await saveStore();
    toast(`${names.length} marcados como seus.`);
    return renderInventory();
  }
  if (t.closest("[data-owned-only]")) { ui.ownedOnly = !ui.ownedOnly; return renderInventory(); }
  const lt = t.closest("[data-ltag]");
  if (lt) { ui.listTag = lt.dataset.ltag || null; return renderList(); }
  const ut = t.closest("[data-untag]");
  if (ut) { pushUndo(); ui.draft.tags.splice(+ut.dataset.untag, 1); markDirty(); return renderSummary(); }
  const ss = t.closest("[data-status]");
  if (ss) { ui.status = ss.dataset.status || null; renderInventory(); $("#inv .inv-list").scrollTop = 0; return; }
  const zb = t.closest("[data-zoom]");
  if (zb) return stepZoom(+zb.dataset.zoom);
  if (t.closest("[data-appupd]")) return checkAppUpdate(true);
  const tg2 = t.closest("[data-tag]");
  if (tg2) { ui.tag = ui.tag === tg2.dataset.tag ? null : tg2.dataset.tag; renderInventory(); $("#inv .inv-list").scrollTop = 0; return; }
  const lk = t.closest("[data-lock]");
  if (lk) { ev.stopPropagation(); const k = lk.dataset.lock; if (ui.locks.has(k)) ui.locks.delete(k); else ui.locks.add(k); return renderBuilder(); }
  const ren = t.closest("[data-rename]");
  if (ren) { ev.stopPropagation(); return renameProfile(ren.dataset.rename); }
  const open = t.closest("[data-open]");
  if (open) return openProfile(open.dataset.open);
  const act = t.closest("[data-act]");
  if (act) {
    const a = act.dataset.act;
    if (a === "new") return newProfile();
    if (a === "back") return goBack();
    if (a === "rename") return renameProfile(ui.draft.id);
    if (a === "undo") return undoRedo(true);
    if (a === "redo") return undoRedo(false);
    if (a === "random") return randomBuild();
    if (a === "share") return shareBuild(ui.draft);
    if (a === "import") return importBuild();
    if (a === "compare") return compareBuilds();
    if (a === "backup") return backupAll();
    if (a === "restore") return restoreBackup();
    if (a === "update") return updateData();
    if (a === "shrine") return openShrine();
    if (a === "ai") return toggleAI();
    if (a === "info") return openInfo();
    if (a === "keys") return showKeys();
    if (a === "tour") return openTour();
    if (a === "char") return pickChar();
    if (a === "mini") return openMini();
    if (a === "settings") return openSettings();
    if (a === "ranking") return openRanking();
    if (a === "teams") return openTeams();
    if (a === "select") { ui.sel = ui.sel ? null : new Set(); return renderList(); }
    if (a === "translations") return openTranslations();
    if (a === "image") return exportImage(ui.draft);
    if (a === "search") return openSearch();
    if (a === "save") return saveDraft();
    if (a === "dup") {
      if (!(await confirmLeave())) return;
      const c = JSON.parse(ui.savedJson || JSON.stringify(ui.draft));
      c.id = uid(); c.name = (c.name || "Sem nome") + " (cópia)"; c.updated = Date.now();
      store.profiles.push(c); await saveStore(); ui.draft = null;
      toast("Perfil duplicado.");
      return openProfile(c.id);
    }
    if (a === "del") {
      const ok = await modal({
        title: "Excluir perfil?",
        body: `<p class="dlg-text">O perfil <b>${esc(ui.draft.name || "Sem nome")}</b> será apagado de vez. Isso não pode ser desfeito.</p>`,
        actions: [{ label: "Cancelar", cls: "ghost", value: () => false }, { label: "Excluir", cls: "primary", value: () => true }],
      });
      if (!ok) return;
      store.profiles = store.profiles.filter((p) => p.id !== ui.draft.id);
      await saveStore();
      ui.draft = null; ui.view = "list";
      toast("Perfil excluído.");
      return render();
    }
  }
  const clear = t.closest("[data-clear]");
  if (clear) { ev.stopPropagation(); return clearSlot(clear.dataset.clear); }
  const tier = t.closest("[data-tier]");
  if (tier) {
    const [i, v] = tier.dataset.tier.split(":").map(Number);
    pushUndo();
    ui.draft.tiers[i] = v;
    return renderBuilder();
  }
  const slot = t.closest("[data-slot]");
  if (slot) {
    if (ui.slot !== slot.dataset.slot) { ui.slot = slot.dataset.slot; ui.search = ""; ui.filter = "all"; ui.tag = null; ui.status = null; }
    return renderBuilder();
  }
  const pk = t.closest("[data-pick]");
  if (pk) return pick(pk.dataset.pick);
  const f = t.closest("[data-filter]");
  if (f) { ui.filter = f.dataset.filter; renderInventory(); $("#inv .inv-list").scrollTop = 0; return; }
  const tg = t.closest("[data-toggle]");
  if (tg) {
    const k = tg.dataset.toggle;
    pushUndo();
    if (ui.draft.off[k]) delete ui.draft.off[k]; else ui.draft.off[k] = true;
    renderSummary();
    markDirty();
  }
});
function markDirty() {
  const head = $(".b-head");
  if (!head) return;
  const has = $(".dirty", head);
  if (isDirty() && !has) $("#bname").insertAdjacentHTML("afterend", `<span class="dirty">não salvo</span>`);
  if (!isDirty() && has) has.remove();
}
document.addEventListener("input", (ev) => {
  if (ev.target.id === "isearch") {
    ui.search = ev.target.value;
    const pos = ev.target.selectionStart;
    renderInventory();
    const s = $("#isearch"); s.focus(); s.setSelectionRange(pos, pos);
  }
  if (ev.target.id === "bname") { ui.draft.name = ev.target.value; markDirty(); }
  if (ev.target.id === "bnotes") { ui.draft.notes = ev.target.value; markDirty(); }
  if (ev.target.id === "gsearch") {
    ui.gq = ev.target.value;
    const pos = ev.target.selectionStart;
    renderInfoBody();
    const s3 = $("#gsearch"); s3.focus(); s3.setSelectionRange(pos, pos);
  }
  if (ev.target.id === "lsearch") {
    ui.listQ = ev.target.value;
    const pos = ev.target.selectionStart;
    renderList();
    const s2 = $("#lsearch"); s2.focus(); s2.setSelectionRange(pos, pos);
  }
});
document.addEventListener("change", async (ev) => {
  if (ev.target.id === "lm-names" || ev.target.id === "lm-desc") return setLangMode("mix", ev.target.id === "lm-names" ? ev.target.value : null, ev.target.id === "lm-desc" ? ev.target.value : null);
  if (ev.target.id && ev.target.id.startsWith("set-") && (await settingChanged(ev.target))) return;
  if (ev.target.id === "tagsel") { ui.tag = ev.target.value || null; renderInventory(); $("#inv .inv-list").scrollTop = 0; return; }
  if (ev.target.id === "statsel") { ui.status = ev.target.value || null; renderInventory(); $("#inv .inv-list").scrollTop = 0; return; }
  if (ev.target.id === "lsort") { store.prefs.sort = ev.target.value; await saveStore(); renderList(); renderRail(); }
});
// 18. arrastar cartões de perfil para a ordem manual
let cardDrag = null;
document.addEventListener("dragstart", (ev) => {
  const c = ev.target.closest && ev.target.closest("[data-pdrag]");
  if (!c) return;
  cardDrag = c.dataset.pdrag;
  ev.dataTransfer.effectAllowed = "move";
  ev.dataTransfer.setData("text/plain", cardDrag);
  c.classList.add("dragging");
});
document.addEventListener("dragover", (ev) => {
  const c = cardDrag && ev.target.closest && ev.target.closest("[data-pdrag]");
  if (!c) return;
  ev.preventDefault();
  document.querySelectorAll(".pcard.dropover").forEach((x) => x.classList.remove("dropover"));
  if (c.dataset.pdrag !== cardDrag) c.classList.add("dropover");
});
document.addEventListener("drop", async (ev) => {
  const c = cardDrag && ev.target.closest && ev.target.closest("[data-pdrag]");
  if (!c) return;
  ev.preventDefault();
  const from = cardDrag, to = c.dataset.pdrag;
  cardDrag = null;
  if (from === to) return renderList();
  const ids = profilesOf(ui.role).map((p) => p.id);
  const fi = ids.indexOf(from), ti = ids.indexOf(to);
  ids.splice(fi, 1);
  ids.splice(ti, 0, from);
  ids.forEach((id, i) => { const p = store.profiles.find((x) => x.id === id); if (p) p.order = i; });
  const was = store.prefs.sort;
  store.prefs.sort = "manual";
  await saveStore();
  renderList(); renderRail();
  if (was !== "manual") toast("Ordem salva. A lista agora usa \"Minha ordem\".");
});
document.addEventListener("dragend", () => { cardDrag = null; });
// 11. arrastar perks para trocar de lugar
let dragFrom = null;
document.addEventListener("dragstart", (ev) => {
  const sl = ev.target.closest && ev.target.closest("[data-drag][draggable]");
  if (!sl) return;
  dragFrom = +sl.dataset.drag;
  ev.dataTransfer.effectAllowed = "move";
  ev.dataTransfer.setData("text/plain", String(dragFrom));
  sl.classList.add("dragging");
});
document.addEventListener("dragend", () => { dragFrom = null; document.querySelectorAll(".dragging,.dropover").forEach((x) => x.classList.remove("dragging", "dropover")); });
document.addEventListener("dragover", (ev) => {
  const sl = ev.target.closest && ev.target.closest("[data-drag]");
  if (sl && dragFrom !== null) { ev.preventDefault(); document.querySelectorAll(".dropover").forEach((x) => x.classList.remove("dropover")); sl.classList.add("dropover"); }
});
document.addEventListener("drop", (ev) => {
  const sl = ev.target.closest && ev.target.closest("[data-drag]");
  if (!sl || dragFrom === null) return;
  ev.preventDefault();
  const to = +sl.dataset.drag, from = dragFrom;
  dragFrom = null;
  if (to === from) return renderBuilder();
  swapPerks(from, to);
});
function swapPerks(a, b) {
  const d = ui.draft;
  pushUndo();
  [d.perks[a], d.perks[b]] = [d.perks[b], d.perks[a]];
  [d.tiers[a], d.tiers[b]] = [d.tiers[b], d.tiers[a]];
  // efeitos desligados acompanham a perk deles
  const off = {};
  for (const [k, v] of Object.entries(d.off || {})) {
    const m = k.match(/^perk(\d)\|(.*)$/);
    if (m && (+m[1] === a || +m[1] === b)) off[`perk${+m[1] === a ? b : a}|${m[2]}`] = v; else off[k] = v;
  }
  d.off = off;
  const la = ui.locks.has("perk" + a), lb = ui.locks.has("perk" + b);
  ui.locks.delete("perk" + a); ui.locks.delete("perk" + b);
  if (la) ui.locks.add("perk" + b);
  if (lb) ui.locks.add("perk" + a);
  if (ui.slot === "perk" + a) ui.slot = "perk" + b; else if (ui.slot === "perk" + b) ui.slot = "perk" + a;
  renderBuilder();
}
document.addEventListener("keydown", (ev) => {
  if (ev.target.id === "btag" && ev.key === "Enter") { ev.preventDefault(); return addTag(ev.target.value); }
  if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && ["=", "+", "-", "_", "0"].includes(ev.key)) {
    ev.preventDefault();
    return ev.key === "0" ? setZoom(1) : stepZoom(ev.key === "-" || ev.key === "_" ? -1 : 1);
  }
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "s" && ui.view === "build") { ev.preventDefault(); saveDraft(); }
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "f" && ui.view === "build") { ev.preventDefault(); openSearch(); }
  const typing = ev.target.closest && ev.target.closest("input,textarea,select");
  if (ev.key === "?" && !typing && !$(".modal")) { ev.preventDefault(); showKeys(); }
  if ((ev.ctrlKey || ev.metaKey) && ui.view === "build" && !typing && !$(".modal")) {
    const k = ev.key.toLowerCase();
    if (k === "z" && !ev.shiftKey) { ev.preventDefault(); undoRedo(true); }
    if (k === "y" || (k === "z" && ev.shiftKey)) { ev.preventDefault(); undoRedo(false); }
  }
  if (ev.key === "Escape" && ui.sel && ui.view === "list" && !$(".modal")) { ui.sel = null; return renderList(); }
  if (ev.key === "Escape" && !ev.defaultPrevented && !$(".modal") && !$(".veil") && !(ev.target.closest && ev.target.closest("input,textarea"))) goBack();
});

/* ───────────── start ───────────── */
for (const kind of ["items", "addons", "perks", "offerings"]) {
  for (const e of DBD[kind]) e.text = e.desc.replace(/<[^>]+>/g, " ") + " " + (e.en || "");
}
await loadStore();
storeDefaults();
applyLangPrefs();
document.documentElement.lang = I18N.lang === "en" ? "en" : "pt-BR";
swapTexts();
renderLang();
watch();
render();
translateDom(document.body);
if (tauri) tauri.window.getCurrentWindow().show();
if (store.prefs.zoom && Math.abs(store.prefs.zoom - 1) > 0.001) setZoom(store.prefs.zoom);
applyCb();
applyHotkey();
autoBackup();
setTimeout(patchNotice, 4000);
checkAppUpdate(false); // ao abrir: versão nova no GitHub = aviso obrigatório
setInterval(() => checkAppUpdate(false), 30 * 60 * 1000); // e a cada 30 min com o programa aberto

/* ───────────── 16. prévia ao passar o mouse nos espaços da build ─────────────
   Mostra ao lado do espaço o mesmo cartão da lista de seleção (ícone, nome, raridade, dono, descrição). */
const hov = { el: null, timer: 0, slot: null };
function slotEntry(key) {
  const d = ui.draft;
  if (!d) return null;
  if (key === "killer") { const k = d.killer && killers.get(d.killer); return k ? { kind: "killers", e: k } : null; }
  if (key === "item") { const e = d.item && byName.items.get(d.item); return e ? { kind: "items", e } : null; }
  if (key === "offering") { const e = d.offering && byName.offerings.get(d.offering); return e ? { kind: "offerings", e } : null; }
  if (key.startsWith("addon")) { const e = d.addons[+key.slice(5)] && byName.addons.get(d.addons[+key.slice(5)]); return e ? { kind: "addons", e } : null; }
  if (key.startsWith("perk")) { const i = +key.slice(4); const e = d.perks[i] && byName.perks.get(d.perks[i]); return e ? { kind: "perks", e, tier: d.tiers[i] } : null; }
  return null;
}
function hoverCardHtml({ kind, e, tier = 3 }) {
  if (kind === "killers") {
    return `<div class="opt hc-opt"><span class="o-ic">${killerTile(e)}</span>
      <span class="o-name"><b>${esc(kdn(e))}</b><span>${esc(kpw(e))}</span>${killerStats(e, true)}</span>
      <span class="o-desc desc">${e.powerDesc || ""}</span></div>`;
  }
  const sub = kind === "perks" ? (e.owner ? `Perk de ${esc(ownerDn(e.owner))}` : "Perk geral")
    : kind === "items" ? esc(CAT_PT[e.category] || e.category)
    : kind === "offerings" ? (e.role === "both" ? "Survivor e Killer" : e.role === "S" ? "Survivor" : "Killer") : "";
  return `<div class="opt hc-opt"><span class="o-ic">${tile(kind, e, tier)}</span>
    <span class="o-name"><b>${esc(dn(e))}</b>${kind !== "perks" && e.rarity ? `<span class="rar ${e.rarity}">${RAR_PT[e.rarity] || e.rarity}</span>` : ""}<span>${sub}</span></span>
    <span class="o-desc desc">${e.desc || ""}</span>${optTerms(e)}</div>`;
}
function hideHoverCard() {
  clearTimeout(hov.timer); hov.slot = null;
  if (hov.el) hov.el.classList.remove("show");
}
function showHoverCard(slot) {
  const info = slotEntry(slot.dataset.slot);
  if (!info || !slot.isConnected) return;
  if (!hov.el) { hov.el = document.createElement("div"); hov.el.className = "hovcard"; hov.el.setAttribute("role", "tooltip"); document.body.appendChild(hov.el); }
  hov.el.innerHTML = hoverCardHtml(info);
  const r = slot.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  hov.el.style.left = "0px"; hov.el.style.top = "0px"; hov.el.classList.add("show");
  const cw = hov.el.offsetWidth, ch = hov.el.offsetHeight, gap = 14;
  let x = r.right + gap;
  if (x + cw > W - 8) x = r.left - gap - cw; // sem espaço à direita: do lado esquerdo
  if (x < 8) x = Math.max(8, Math.min(W - cw - 8, r.left + r.width / 2 - cw / 2)); // nem à esquerda: embaixo
  let y = x === r.right + gap || x === r.left - gap - cw ? r.top + r.height / 2 - ch / 2 : r.bottom + gap;
  y = Math.max(8, Math.min(H - ch - 8, y));
  hov.el.style.left = Math.round(x) + "px"; hov.el.style.top = Math.round(y) + "px";
}
document.addEventListener("mouseover", (ev) => {
  const slot = ev.target.closest && ev.target.closest(".builder .slot[data-slot]");
  if (slot === hov.slot) return;
  hideHoverCard();
  if (!slot || document.body.classList.contains("dragging")) return;
  hov.slot = slot;
  hov.timer = setTimeout(() => showHoverCard(slot), 220);
});
for (const t of ["mousedown", "dragstart", "wheel", "keydown", "blur"]) window.addEventListener(t, hideHoverCard, true);


/* ───────────── IA do DBD Builds ─────────────
   Sistema especialista próprio (ai.js + ai_kb.js): roda dentro do programa, sem internet e sem outras IAs.
   A conversa fica salva em store.ai (perfis.json) e só some com "Resetar". */
function aiEngine() {
  if (!AI) AI = createAI(DBD, { guide: G, ksum: KSUM, dn, kdn: (k) => (k ? (LANG.names === "pt" && k.name_pt) || k.name : ""), owned: () => (store.owned && store.owned.perks) || [], tile: (kind, e) => tile(kind, e, 3), ktile: (k) => killerTile(k), descOf: descHtml,
    profiles: () => store.profiles.filter((p) => !String(p.id).startsWith("__tour")),
    history: () => aiState().msgs.filter((m) => m.who === "a" && m.build),
    mapinfo: MAPINFO, wchars: WCHARS,
    ownerCost: (o) => (((WCHARS.S || {})[o] || (WCHARS.K || {})[o] || {}).ac || 0),
    statName: (st) => statName(st),
    shrine: () => aiShrine(),
    brief: () => !!(store.prefs && store.prefs.aiBrief),
    usage: () => (store.prefs && store.prefs.aiUsage) || null });
  return AI;
}
// santuário da semana para a IA (o mesmo que o botão Santuário baixa)
let AI_SHRINE_OFFLINE = false;
function aiShrine() {
  const d = store.prefs && store.prefs.shrine;
  if (!d || !Array.isArray(d.perks)) return null;
  if (d.end * 1000 < Date.now() && !AI_SHRINE_OFFLINE) return null;
  return { end: d.end, offline: AI_SHRINE_OFFLINE, perks: d.perks.map((x) => { const p = shrinePerk(x.id); return { name: p ? p.name : null, label: (KNOWN.perkNames && KNOWN.perkNames[x.id]) || x.id, shards: x.shards }; }) };
}
async function aiFetchShrine() {
  try {
    const txt = invoke ? await invoke("fetch_text", { url: "https://dbd.tricky.lol/api/shrine" }) : await (await fetch("https://dbd.tricky.lol/api/shrine")).text();
    store.prefs.shrine = JSON.parse(txt); AI_SHRINE_OFFLINE = false;
  } catch (e) { AI_SHRINE_OFFLINE = true; }
  return !!(store.prefs.shrine && store.prefs.shrine.perks);
}
function aiIsOpen() { const el = document.getElementById("aipanel"); return !!(el && el.classList.contains("open")); }
function aiState() { store.ai ||= { msgs: [], ctx: {} }; return store.ai; }
function aiPanel() {
  let el = document.getElementById("aipanel");
  if (el) return el;
  el = document.createElement("aside");
  el.id = "aipanel"; el.className = "ai-panel"; el.setAttribute("aria-label", "IA do DBD Builds");
  el.innerHTML = `<header class="ai-head"><span><span class="ai-title">IA do DBD Builds</span><br><span class="ai-sub">própria do programa, funciona sem internet</span></span><span class="sp"></span>${helpBtn("ai")}<button class="ai-reset" data-ai-opts title="Modo resumido, busca por significado, IA local de texto, exportar respostas ruins">Opções</button><button class="ai-reset" data-ai-reset>Resetar</button><button class="ai-x" data-ai-close aria-label="Fechar">×</button></header>
    <div class="ai-log" id="ailog" aria-live="polite"></div>
    <form class="ai-form" id="aiform"><div class="ai-att" id="aiatt" hidden></div><button class="ai-pic" type="button" data-ai-pic title="Enviar imagem: print do jogo, loadout, placar ou um ícone. Também dá para colar (Ctrl+V) ou arrastar a imagem aqui." aria-label="Enviar imagem">${IMGICON}</button><input type="file" id="aifile" accept="image/*" multiple hidden><textarea id="aiin" rows="2" placeholder="Pergunte ou cole um print (Ctrl+V): melhor build anti gen, o que faz Lithe, que perks são essas..." spellcheck="false"></textarea><button class="ai-send" type="submit">Enviar</button></form>`;
  document.body.appendChild(el);
  el.addEventListener("submit", (e) => { e.preventDefault(); const b = el.querySelector(".ai-send"); if (b && b.dataset.parar) { if (invoke) invoke("ia_parar"); return; } aiSend(); });
  // imagem: botão, colar e arrastar
  const fileIn = el.querySelector("#aifile");
  fileIn.addEventListener("change", async () => { const fs = [...(fileIn.files || [])]; fileIn.value = ""; for (const f of fs) await aiAttach(f); });
  el.addEventListener("paste", async (e) => {
    const its = [...((e.clipboardData && e.clipboardData.items) || [])].filter((x) => x.kind === "file" && /^image\//.test(x.type));
    if (!its.length) return;
    e.preventDefault();
    for (const it of its) { const f = it.getAsFile(); if (f) await aiAttach(f); }
  });
  el.addEventListener("dragover", (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes("Files")) { e.preventDefault(); el.classList.add("ai-dropping"); } });
  el.addEventListener("dragleave", (e) => { if (!el.contains(e.relatedTarget)) el.classList.remove("ai-dropping"); });
  el.addEventListener("drop", (e) => {
    el.classList.remove("ai-dropping");
    const fs = [...((e.dataTransfer && e.dataTransfer.files) || [])].filter((x) => /^image\//.test(x.type));
    if (!fs.length) return;
    e.preventDefault(); e.stopPropagation();
    (async () => { for (const f of fs) await aiAttach(f); })();
  });
  el.addEventListener("mousedown", aiRegionStart);
  el.querySelector("#aiin").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); const b = el.querySelector(".ai-send"); if (!(b && b.dataset.parar)) aiSend(); }
    if (e.key === "Escape") { e.stopPropagation(); closeAI(); }
    e.stopPropagation(); // atalhos do programa não disparam enquanto digita
  });
  el.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-ai-close]")) return closeAI();
    if (t.closest("[data-ai-reset]")) return aiReset();
    if (t.closest("[data-ai-pic]")) return el.querySelector("#aifile").click();
    if (t.closest("[data-ai-unatt]")) return aiAttachClear();
    if (t.closest("[data-ai-opts]")) return aiOptions();
    if (t.closest("[data-ai-completar]")) return iaCompletar();
    const inp = el.querySelector("#aiin");
    const ed = t.closest("[data-ai-edit]");
    if (ed) { inp.value = ed.dataset.aiEdit; inp.focus(); return; }
    const ue = t.closest("[data-ai-uedit]");
    if (ue) { const m = aiState().msgs[+ue.dataset.aiUedit]; if (m) { inp.value = m.text || ""; inp.focus(); } return; }
    const mp = t.closest("[data-ai-map]");
    if (mp) return gMapPop(mp.dataset.aiMap);
    const cp = t.closest("[data-ai-copy]");
    if (cp) return aiCopy(+cp.dataset.aiCopy);
    const im = t.closest("[data-ai-img]");
    if (im) return aiAnswerImage(+im.dataset.aiImg);
    const fb = t.closest("[data-ai-fb]");
    if (fb) { const [i, v] = fb.dataset.aiFb.split(":").map(Number); return aiFeedback(i, v); }
    const help = t.closest("[data-help]");
    if (help) return; // o "?" é tratado pelo clique global
    const say = t.closest("[data-ai-say]");
    if (say) return aiSend(say.dataset.aiSay);
    const pk = t.closest("[data-ai-perk]");
    if (pk) return aiSend("o que faz " + pk.dataset.aiPerk);
    const kk = t.closest("[data-ai-killer]");
    if (kk) return aiSend("como jogar de " + kk.dataset.aiKiller);
    const mk = t.closest("[data-ai-make]");
    if (mk) return aiMakeProfile(+mk.dataset.aiMake);
  });
  return el;
}
function aiRenderLog() {
  const st = aiState();
  const log = document.getElementById("ailog");
  if (!log) return;
  const hh = (t) => { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); };
  let lastU = -1; st.msgs.forEach((m, i) => { if (m.who === "u" && m.text) lastU = i; });
  const tools = (m, i) => /data-ai-wait/.test(m.html || "") ? "" : `<div class="ai-tools"><button data-ai-copy="${i}" title="Copiar o texto da resposta">Copiar</button>${m.build ? `<button data-ai-img="${i}" title="Gerar a imagem desta build">Imagem</button>` : ""}<span class="sp"></span><button class="${m.fb === 1 ? "on" : ""}" data-ai-fb="${i}:1" title="Resposta útil">Útil</button><button class="${m.fb === -1 ? "on bad" : ""}" data-ai-fb="${i}:-1" title="Resposta errada ou fraca: vira caso de teste">Não útil</button></div>`;
  const body = st.msgs.length ? st.msgs.map((m, i) => m.who === "u"
    ? `<div class="ai-msg u">${m.img ? `<img class="ai-uimg" src="${esc(m.img)}" alt="Imagem enviada">` : ""}${(m.imgs || []).map((x) => `<img class="ai-uimg" src="${esc(x)}" alt="Imagem enviada">`).join("")}${esc(m.text)}${i === lastU ? `<button class="ai-uedit" data-ai-uedit="${i}" title="Editar e enviar de novo">Editar</button>` : ""}<span class="ai-time">${hh(m.t)}</span></div>`
    : `<div class="ai-msg a" data-mi="${i}">${noFlavor(m.html).replace(/data-ai-make="1"/g, `data-ai-make="${i}"`)}${tools(m, i)}<span class="ai-time">${hh(m.t)}</span></div>`).join("")
    : `<div class="ai-msg a">${IA.estado && IA.estado.cerebro && store.prefs.aiViva !== false ? `<p>Oi! Sou a IA do DBD Builds. Rodo aqui no seu computador, sem internet, e conheço os dados oficiais do jogo: perks, killers, add-ons, itens, oferendas, mapas e as últimas mudanças.</p><p>Pode perguntar do seu jeito: o que uma perk faz, qual build usar, como jogar contra um killer, ou mande um print de perks para eu dizer quais são.</p>` : aiEngine().greet()}</div>${iaFaltaHtml()}`;
  log.innerHTML = body;
  log.scrollTop = log.scrollHeight;
}
// quem atualizou de uma versão sem a IA dentro: o programa precisa se completar uma vez (continua um arquivo só)
function iaFaltaHtml() {
  const e = IA.estado;
  if (!e || !e.motor || e.cerebro || !e.processador) return e && e.motor && !e.processador ? `<p class="ai-mut">A IA de conversa precisa de um processador com AVX2 (quase todos desde 2015). Neste computador uso as respostas do motor de dados.</p>` : "";
  return `<div class="ai-msg a"><p><b>A IA de conversa vem dentro do programa a partir desta versão.</b> Para ela funcionar, o programa precisa baixar a versão completa uma única vez (cerca de 300 MB). Continua sendo um arquivo só, e depois as atualizações voltam a ser pequenas.</p><div class="ai-acts"><button class="ai-btn" data-ai-completar>Baixar a versão completa</button></div><p class="ai-mut" id="iacompl"></p></div>`;
}
async function iaCompletar() {
  const b = document.querySelector("[data-ai-completar]"), m = document.getElementById("iacompl");
  if (b) b.disabled = true;
  const un = tauri && tauri.event ? await tauri.event.listen("app-update-progress", (ev) => { const p = ev.payload || {}; if (m) m.textContent = `Baixando: ${Math.round((p.got || 0) / 1048576)} MB${p.total ? " de " + Math.round(p.total / 1048576) + " MB" : ""}`; }) : null;
  try { await invoke("ia_completar"); } catch (e) { if (m) m.textContent = "Não consegui: " + e; if (b) b.disabled = false; }
  if (un) un();
}
async function openAI() {
  await iaEstadoAtual();
  const el = aiPanel();
  aiRenderLog();
  el.classList.add("open");
  renderNav();
  setTimeout(() => { const i = document.getElementById("aiin"); if (i) i.focus(); }, 60);
}
function closeAI() { const el = document.getElementById("aipanel"); if (el) el.classList.remove("open"); renderNav(); }
function toggleAI() { aiIsOpen() ? closeAI() : openAI(); }
async function aiSend(text) {
  const inp = document.getElementById("aiin");
  const q = String(text ?? (inp ? inp.value : "")).trim();
  if (text === undefined && AI_ATT.length) {
    const atts = AI_ATT.slice();
    if (inp) inp.value = "";
    aiAttachClear();
    for (const att of atts) await aiImage(att, q, atts.length > 1 ? atts.indexOf(att) + 1 : 0);
    return;
  }
  if (!q) return;
  if (inp && text === undefined) inp.value = "";
  const st = aiState();
  const vc = await aiVisionCorrect(q);
  if (vc) {
    st.msgs.push({ who: "u", text: q, t: Date.now() });
    st.msgs.push({ who: "a", html: vc, t: Date.now() });
    aiRenderLog();
    try { await saveStore(); } catch (e) { toast("Não consegui salvar a conversa: " + e); }
    return;
  }
  const visaoSeg = await iaUsavel() ? aiVisionFollowIA(q) : null;
  const vq = visaoSeg ? null : aiVisionFollow(q);
  if (visaoSeg || vq) {
    st.msgs.push({ who: "u", text: q, t: Date.now() });
    const m = { who: "a", html: vq || "", t: Date.now() };
    st.msgs.push(m);
    if (visaoSeg) await iaResponder(m, q, null, st.ctx || {}, visaoSeg); else aiRenderLog();
    try { await saveStore(); } catch (e) { toast("Não consegui salvar a conversa: " + e); }
    return;
  }
  st.msgs.push({ who: "u", text: q, t: Date.now() });
  const antes = st.ctx || {};
  let res;
  try { res = consulta(q, aiEngine(), antes); }
  catch (e) { console.error(e); res = { html: `<p>Tive um problema ao responder essa pergunta (${esc(e.message || e)}). Tente escrever de outro jeito.</p>`, ctx: st.ctx }; }
  if (res.need === "shrine") {
    aiRenderLog();
    await aiFetchShrine();
    try { res = aiEngine().answer(q, st.ctx || {}); } catch (e) { console.error(e); }
    if (res.need) res = { ...res, html: `<p>Não consegui baixar o santuário desta semana. Confira a internet e tente de novo.</p>` };
  }
  if (res.fallback && store.prefs.aiSemantic) {
    try {
      const { semanticMatch } = await import("./semantic.js");
      const m = await semanticMatch(q);
      if (m) { const r2 = aiEngine().answer(m.q, st.ctx || {}); if (!r2.fallback) res = { ...r2, html: `<p class="ai-und" data-ai-edit="${esc(q)}" title="Clique para corrigir a pergunta">Entendi pelo significado: "${esc(m.q)}". <span class="ai-und-fix">corrigir</span></p>` + r2.html }; }
    } catch (e) { console.warn("busca por significado:", e); }
  }
  st.ctx = res.ctx || {};
  // a build de cada resposta fica guardada na mensagem, para "Criar perfil" funcionar mesmo depois de reabrir
  const msg = { who: "a", html: res.html, t: Date.now() };
  if (res.ctx && res.ctx.last && res.ctx.last.type === "build" && /data-ai-make/.test(res.html)) msg.build = { role: res.ctx.last.req.role, killer: (res.ctx.last.loadout && res.ctx.last.loadout.killer) || res.ctx.last.req.killer || null, perks: res.ctx.last.perks.slice(), lo: res.ctx.last.loadout || null };
  st.msgs.push(msg);
  if (st.msgs.length > 400) st.msgs.splice(0, st.msgs.length - 400);
  if (await iaUsavel()) await iaResponder(msg, q, res, antes, null);
  else aiRenderLog();
  try { await saveStore(); } catch (e) { toast("Não consegui salvar a conversa: " + e); }
}

/* ───────────── IA de verdade (modelo dentro do EXE) ─────────────
   O modelo lê a conversa e os dados oficiais que o programa separou para a pergunta (ia_viva.js) e escreve a resposta,
   palavra por palavra. O motor de dados antigo só busca os fatos e calcula builds; quem responde é o modelo. */
const IA = { estado: null, prox: 1, vivas: new Map(), ouvindo: false };
async function iaEstadoAtual(forca) {
  if (!invoke) return null;
  if (!IA.estado || forca) try { IA.estado = await invoke("ia_estado"); } catch { IA.estado = null; }
  return IA.estado;
}
async function iaUsavel() {
  const e = await iaEstadoAtual();
  return !!(e && e.motor && e.processador && e.cerebro && store.prefs.aiViva !== false);
}
function iaOuvir() {
  if (IA.ouvindo || !tauri || !tauri.event) return;
  IA.ouvindo = true;
  tauri.event.listen("ia-texto", (ev) => {
    const v = IA.vivas.get(ev.payload.id); if (!v) return;
    v.texto += ev.payload.t;
    const el = document.querySelector(`[data-viva="${ev.payload.id}"]`);
    if (el && !v.oculto) { el.innerHTML = formata(v.texto) || "<p class=\"ai-mut\">...</p>"; const log = document.getElementById("ailog"); if (log && log.scrollHeight - log.scrollTop - log.clientHeight < 140) log.scrollTop = log.scrollHeight; }
  });
  tauri.event.listen("ia-fim", (ev) => { const v = IA.vivas.get(ev.payload.id); if (v) { IA.vivas.delete(ev.payload.id); v.fim(ev.payload); } });
}
function iaPedir(ms, semente, temperatura, oculto) {
  const id = IA.prox++, v = { texto: "", oculto };
  const p = new Promise((res) => { v.fim = (r) => res({ ...r, texto: v.texto }); });
  IA.vivas.set(id, v);
  invoke("ia_gerar", { pedido: { id, ...paraMotor(ms), max: 420, temperatura, semente } }).catch((e) => { IA.vivas.delete(id); v.fim({ id, erro: String(e) }); });
  return { id, p };
}
/** Escreve a resposta da IA dentro de `msg` (na tela, enquanto é gerada). `res` = resultado do motor de dados. */
async function iaResponder(msg, q, res, antes, visao, pre = "") {
  iaOuvir();
  const st = aiState(), A = aiEngine();
  const hist = [];
  for (let i = st.msgs.indexOf(msg) - 2; i >= 0 && hist.length < 6; i--) { const m = st.msgs[i]; if (m.who === "a" && m.texto) { const u = st.msgs[i - 1]; if (u && u.who === "u") hist.unshift({ role: "user", content: u.text || "" }, { role: "assistant", content: m.texto }); i--; } }
  const lang = LANG.desc === "en" ? "en" : "pt";
  const ms = mensagens(q, res || { html: "", ctx: antes }, A, { historico: hist, lang, antes, visao });
  // o que vem junto da resposta: a build calculada (com "Criar perfil") e os dados oficiais que a IA leu
  const last = res && res.ctx && res.ctx.last;
  let extra = "";
  if (msg.build && last && last.type === "build" && /Build de (?:killer|survivor) escolhida pelo programa/.test(ms[ms.length - 1].content)) {
    const ps = msg.build.perks.map((n) => DBD.perks.find((p) => p.name === n)).filter(Boolean);
    extra += `<div class="ai-viva-build">${ps.map((p) => `<span class="ai-tile" title="${esc(dn(p))}">${tile("perks", p, 3)}</span>`).join("")}</div><div class="ai-acts"><button class="ai-btn" data-ai-make="1">Criar perfil com esta build</button></div>`;
  }
  if (res && res.html && !res.fallback && limpo(res.html).length > 40) extra += `<details class="ai-dados"><summary>Dados oficiais que a IA consultou</summary>${res.html.replace(/<div class="ai-sugg">[\s\S]*?<\/div>/g, "")}</details>`;
  const idTela = "w" + IA.prox;
  msg.html = `${pre}<div class="ai-viva" data-viva="${IA.prox}"><p class="ai-mut">Pensando...</p></div>`;
  msg.ia = true;
  aiRenderLog();
  const btn = document.querySelector("#aiform .ai-send");
  if (btn) { btn.textContent = "Parar"; btn.dataset.parar = "1"; }
  // gera e confere: inventou, ignorou o fato, faltou o número pedido ou ficou vaga -> refaz com o fato em destaque
  const r = await responder((m, s, t, o) => iaPedir(m, s, t, o).p, ms, A, q), ruins = r.erro ? [] : r.av.ruins;
  if (btn) { btn.textContent = "Enviar"; delete btn.dataset.parar; }
  if (r.erro) {
    // sem a IA (faltou memória, processador antigo...): mostra a resposta do motor de dados
    msg.html = `${pre}<p class="ai-mut">A IA não conseguiu responder agora (${esc(r.erro)}). Mostrando os dados do jogo:</p>${res ? res.html : ""}`;
    msg.ia = false;
  } else {
    msg.texto = r.texto.trim();
    msg.html = `${pre}<div class="ai-viva">${formata(msg.texto)}${r.fim === 1 ? `<p class="ai-mut">(interrompida)</p>` : ""}</div>${ruins.length ? `<p class="ai-mut">Confira nos dados oficiais abaixo: ${esc(ruins.join(", "))} não estava no que eu li.</p>` : ""}${extra}`;
  }
  msg.t = Date.now();
  void idTela;
  aiRenderLog();
}
// pergunta sobre a imagem já enviada ("e a segunda?", "o que essas fazem?"): a IA responde olhando o que foi reconhecido
function aiVisionFollowIA(q) {
  const st = aiState(), v = st.vision;
  if (!v || !v.dets || !v.dets.length) return null;
  const t = q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const lastA = [...st.msgs].reverse().find((m) => m.who === "a");
  const recente = lastA && /class="ai-vimg"|data-vis/.test(lastA.html || "");
  const ref = /\b(print|prints|imagem|imagens|foto|screenshot|captura|que mandei|que enviei|essas|esses|dessas|desses|delas|deles|elas|primeira|segunda|terceira|quarta|de cima|de baixo|da esquerda|da direita|do meio)\b/.test(t);
  if (!(ref && (recente || /\b(print|imagem|foto|screenshot)\b/.test(t)))) return null;
  return iaVisao(v.dets);
}
const iaVisao = (dets) => dets.map((d) => ({ kind: d.kind, e: d.e || (DBD[d.kind] || []).find((x) => x.name === d.name), conf: d.conf })).filter((d) => d.e);
async function aiReset() {
  const ok = await modal({ title: "Resetar a conversa", body: `<p class="dlg-text">Apaga todo o histórico de conversa com a IA. Os perfis de build não são afetados.</p>`, actions: [{ label: "Cancelar", cls: "ghost", value: () => false }, { label: "Resetar", cls: "primary", value: () => true }] });
  if (!ok) return;
  store.ai = { msgs: [], ctx: {} };
  await saveStore();
  aiRenderLog();
  toast("Conversa com a IA resetada.");
}
function aiPlain(html) {
  const d = document.createElement("div"); d.innerHTML = html;
  d.querySelectorAll(".ai-tools,.ai-sugg,.ai-acts,[hidden],.ai-und-fix,details").forEach((x) => x.remove());
  d.querySelectorAll("li").forEach((li) => li.prepend("• "));
  d.querySelectorAll("p,div,li,br").forEach((x) => x.append("\n"));
  return d.textContent.replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
}
async function aiCopy(i) {
  const m = aiState().msgs[i]; if (!m) return;
  try { await navigator.clipboard.writeText(aiPlain(m.html)); toast("Resposta copiada."); } catch (e) { toast("Não consegui copiar: " + e); }
}
async function aiAnswerImage(i) {
  const m = aiState().msgs[i];
  if (!m || !m.build) return toast("Essa resposta não tem uma build para virar imagem.");
  const b = m.build, p = blank(b.role);
  p.name = (b.role === "K" ? "Build de killer" : "Build de survivor") + (b.killer ? " " + b.killer : "");
  p.perks = b.perks.concat([null, null, null, null]).slice(0, 4);
  if (b.role === "K" && b.killer) p.killer = b.killer;
  if (b.lo) { if (b.role === "S" && b.lo.item) p.item = b.lo.item; if (b.lo.addons) p.addons = b.lo.addons.concat([null, null]).slice(0, 2); if (b.lo.offering) p.offering = b.lo.offering; }
  return exportImage(p);
}
async function aiFeedback(i, v) {
  const st = aiState(), m = st.msgs[i]; if (!m) return;
  m.fb = m.fb === v ? 0 : v;
  let qi = i - 1; while (qi >= 0 && st.msgs[qi].who !== "u") qi--;
  const q = qi >= 0 ? st.msgs[qi].text : "";
  store.aiFeedback = (store.aiFeedback || []).filter((x) => x.t !== m.t);
  if (m.fb) store.aiFeedback.push({ t: m.t, q, v: m.fb, a: aiPlain(m.html).slice(0, 600) });
  if (store.aiFeedback.length > 500) store.aiFeedback.splice(0, store.aiFeedback.length - 500);
  aiRenderLog();
  try { await saveStore(); } catch (e) { toast("Não consegui salvar: " + e); }
  if (m.fb === -1) toast("Marcada como não útil. Ela entra nos casos de teste (Opções > Exportar).");
}
async function aiOptions() {
  const P = store.prefs;
  const ia = await iaEstadoAtual(true);
  const bad = (store.aiFeedback || []).filter((x) => x.v === -1).length;
  const body = `<div id="aiopts">
    <label class="ai-opt"><input type="checkbox" data-o="aiBrief" ${P.aiBrief ? "checked" : ""}> <b>Respostas resumidas</b><span>Tira o texto oficial longo e as seções extras. Também dá para pedir "resumido" ou "detalhado" na pergunta.</span></label>
    <label class="ai-opt"><input type="checkbox" data-o="aiSemantic" ${P.aiSemantic ? "checked" : ""}> <b>Busca por significado</b><span>Quando eu não entender uma pergunta, comparo o significado dela com as que sei responder. Baixa o modelo multilingual-e5-small uma vez (cerca de 118 MB, precisa de internet só nessa hora) e guarda no computador.</span></label>
    <label class="ai-opt"><input type="checkbox" data-o="aiViva" ${P.aiViva !== false ? "checked" : ""} ${ia && ia.cerebro && ia.processador ? "" : "disabled"}> <b>IA de conversa</b><span>Um modelo de linguagem pequeno que vem dentro do programa (llama.cpp) escreve cada resposta, lendo os dados oficiais do jogo. Roda no processador, com prioridade baixa, e sai da memória depois de 3 minutos sem uso. Desligada, as respostas vêm só do motor de dados. Situação: <b>${!ia ? "indisponível aqui" : !ia.processador ? "este processador não tem AVX2" : ia.cerebro ? (ia.ligada ? "carregada agora" : "pronta") : "falta baixar a versão completa"}</b>.</span></label>
    <p class="dlg-text" id="llmmsg"></p>
    <div class="ai-opt"><b>Licenças da IA</b><span>O motor é o llama.cpp (MIT). O modelo é o LFM2.5-350M da Liquid AI (LFM Open License v1.0), modificado por este programa: treinado para Dead by Daylight e com o vocabulário reduzido.</span><div class="ai-acts"><button class="btn sm" data-oa="lic-modelo">Licença do modelo</button><button class="btn sm" data-oa="lic-motor">Licença do llama.cpp</button></div></div>
    <div class="ai-opt"><b>Respostas marcadas como não úteis: ${bad}</b><span>Viram casos de teste da bateria automática da IA.</span><div class="ai-acts"><button class="btn sm" data-oa="export" ${bad ? "" : "disabled"}>Exportar casos</button></div></div>
    <div class="ai-opt"><b>Preferências que a IA lembra</b><span>Lado favorito, main, estilo e perks que você não quer (você diz na conversa, por exemplo "meu main é a Nurse").</span><div class="ai-acts"><button class="btn sm" data-oa="forget">Esquecer preferências</button></div></div>
  </div>`;
  setTimeout(() => {
    const box = document.getElementById("aiopts"); if (!box) return;
    box.addEventListener("change", async (e) => {
      const c = e.target.closest("[data-o]"); if (!c) return;
      P[c.dataset.o] = c.checked; await saveStore(); aiRenderLog();
      if (c.dataset.o === "aiSemantic" && c.checked) {
        toast("Baixando o modelo da busca por significado...");
        try { const { semanticLoad } = await import("./semantic.js"); await semanticLoad((pc) => { const el = document.getElementById("llmmsg"); if (el) el.textContent = `Modelo da busca por significado: ${pc}%`; }); toast("Busca por significado pronta."); }
        catch (err) { P.aiSemantic = false; c.checked = false; await saveStore(); toast("Não consegui baixar o modelo: " + err); }
      }
    });
    box.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-oa]"); if (!b) return;
      const a = b.dataset.oa, msg = document.getElementById("llmmsg");
      if (a === "lic-modelo" || a === "lic-motor") {
        const txt = await (await fetch(a === "lic-modelo" ? "licencas/LFM-Open-License-1.0.txt" : "licencas/llama.cpp-MIT.txt")).text();
        return modal({ title: a === "lic-modelo" ? "LFM Open License v1.0" : "llama.cpp (MIT)", w: 720, body: `<pre class="ai-lic">${esc(txt)}</pre>`, actions: [{ label: "Fechar", cls: "primary", def: true, value: () => null }] });
      }
      if (a === "forget") { const st = aiState(); st.ctx = { ...(st.ctx || {}), prefs: {} }; await saveStore(); toast("Preferências esquecidas."); }
      if (a === "export") {
        const cases = (store.aiFeedback || []).filter((x) => x.v === -1).map((x) => ({ q: x.q, resposta: x.a, ok: "", no: "" }));
        const json = JSON.stringify(cases, null, 1);
        try { const path = invoke ? await invoke("save_backup", { json, name: "ia-casos-nao-uteis.json" }) : null; toast(path ? "Casos salvos em " + path : "Casos exportados."); }
        catch (err) { try { await navigator.clipboard.writeText(json); toast("Não consegui salvar o arquivo; copiei os casos."); } catch { toast("Não consegui exportar: " + err); } }
      }
    });
  }, 0);
  return modal({ title: "Opções da IA", w: 640, help: "ai", body, actions: [{ label: "Fechar", cls: "primary", def: true, value: () => null }] });
}
async function aiMakeProfile(i) {
  const m = aiState().msgs[i];
  if (!m || !m.build) return toast("Não achei a build dessa resposta.");
  const b = m.build;
  const p = blank(b.role);
  p.name = (b.role === "K" ? "IA: killer" : "IA: survivor") + (b.killer ? " " + b.killer : "") + " " + new Date().toLocaleDateString("pt-BR");
  p.perks = b.perks.concat([null, null, null, null]).slice(0, 4);
  if (b.role === "K" && b.killer) p.killer = b.killer;
  if (b.lo) {
    if (b.role === "S" && b.lo.item) p.item = b.lo.item;
    if (b.lo.addons) p.addons = b.lo.addons.concat([null, null]).slice(0, 2);
    if (b.lo.offering) p.offering = b.lo.offering;
  }
  p.tags = ["IA"];
  p.updated = Date.now();
  if (!(await confirmLeave())) return;
  store.profiles.push(p);
  await saveStore();
  closeAI();
  ui.draft = null;
  await openProfile(p.id);
  toast("Perfil criado com a build da IA.");
}

/* ───────────── IA: reconhecimento por imagem (vision.js) ─────────────
   O usuário cola, arrasta ou escolhe uma imagem; vision.js acha cada ícone (perk, add-on, item, oferenda, killer)
   e a IA responde com o ícone oficial e a descrição oficial de cada um. A imagem original só fica na memória desta
   sessão (para marcar uma região à mão); na conversa salva vai uma miniatura. */
let VISION = null;
// ícones de efeito de status que aparecem no HUD (img/ui/se-*.webp)
const STATUS_ICONS = [["bleeding", "Hemorragia", "Haemorrhage"], ["blessed", "Abençoado", "Blessed"], ["bloodLust", "Sede de sangue", "Bloodlust"], ["broken", "Quebrado", "Broken"], ["cursed", "Amaldiçoado", "Cursed"], ["deepWound", "Ferida profunda", "Deep Wound"], ["enduranceSurvivor", "Resistência", "Endurance"], ["exhausted", "Exausto", "Exhausted"], ["exposed", "Exposto", "Exposed"], ["haste", "Pressa", "Haste"], ["hindered", "Lentidão", "Hindered"], ["incapacitated", "Incapacitado", "Incapacitated"], ["luck", "Sorte", "Luck"], ["madness", "Loucura", "Madness"], ["mangled", "Dilacerado", "Mangled"], ["oblivious", "Alheio", "Oblivious"], ["revealed", "Revelado", "Revealed"], ["undetectable", "Indetectável", "Undetectable"]]
  .map(([f, pt, en]) => ({ name: en, name_pt: pt, img: `img/ui/se-${f}.webp` }));
const VIMGS = new Map();
function visionEngine() {
  if (!VISION) VISION = createVision({ IMG, sets: () => [{ kind: "perks", list: DBD.perks }, { kind: "addons", list: DBD.addons }, { kind: "items", list: DBD.items }, { kind: "offerings", list: DBD.offerings }, { kind: "killers", list: DBD.killers }, { kind: "survivors", list: ROSTER.survivors }, { kind: "status", list: STATUS_ICONS }] });
  return VISION;
}
function blobImage(b) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(b), im = new Image();
    im.onload = () => res(im);
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error("não consegui abrir essa imagem")); };
    im.src = u;
  });
}
function thumbOf(im, max = 560, crop) {
  const [sx, sy, sw, sh] = crop || [0, 0, im.naturalWidth, im.naturalHeight];
  const k = Math.min(1, max / Math.max(sw, sh));
  const cv = document.createElement("canvas");
  cv.width = Math.max(1, Math.round(sw * k)); cv.height = Math.max(1, Math.round(sh * k));
  const cx = cv.getContext("2d");
  cx.fillStyle = "#15171c"; cx.fillRect(0, 0, cv.width, cv.height);
  cx.imageSmoothingQuality = "high";
  cx.drawImage(im, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
  return cv.toDataURL("image/jpeg", 0.85);
}
async function aiVisionRun(userMsg, waitText, run) {
  const st = aiState();
  if (userMsg) st.msgs.push(userMsg);
  const wait = { who: "a", html: `<p class="ai-mut" data-ai-wait>${esc(waitText)}</p>`, t: Date.now() };
  st.msgs.push(wait);
  aiRenderLog();
  const setWait = (t) => { const p = document.querySelector("[data-ai-wait]"); if (p) p.textContent = t; };
  try {
    const r = await run(setWait);
    if (r && typeof r === "object") { wait.html = r.html; if (r.build) wait.build = r.build; if (r.viva) await iaResponder(wait, r.viva.q, null, st.ctx || {}, r.viva.visao, r.html); } else wait.html = r;
  }
  catch (e) { console.error(e); wait.html = `<p>Não consegui analisar essa imagem (${esc(e.message || e)}). Tente outra imagem ou um print maior.</p>`; }
  wait.t = Date.now();
  if (st.msgs.length > 400) st.msgs.splice(0, st.msgs.length - 400);
  aiRenderLog();
  try { await saveStore(); } catch (e) { toast("Não consegui salvar a conversa: " + e); }
}
const visionOpts = (setWait) => ({
  onProgress: (d, n) => setWait(`Preparando o reconhecimento (só na primeira vez): ${d} de ${n} ícones...`),
  onStage: () => setWait("Procurando perks, add-ons, itens, oferendas e killers na imagem..."),
});
let AI_ATT = []; // imagens anexadas esperando o envio: [{ im, id, thumb }]
async function aiAttach(file) {
  if (!/^image\//.test(file.type || "")) return toast("Esse arquivo não é uma imagem.");
  let im;
  try { im = await blobImage(file); } catch (e) { return toast(String(e.message || e)); }
  const id = "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  if (AI_ATT.length >= 6) return toast("No máximo 6 imagens de uma vez.");
  AI_ATT.push({ im, id, thumb: thumbOf(im, 200) });
  const box = document.getElementById("aiatt");
  if (box) {
    box.hidden = false;
    const n = AI_ATT.length;
    box.innerHTML = `${AI_ATT.map((a) => `<img src="${a.thumb}" alt="">`).join("")}<span class="ai-att-t"><b>${n === 1 ? "Imagem anexada" : n + " imagens anexadas"}.</b> Escreva algo para orientar a IA, se quiser (ex.: "são perks de killer", "qual é a de cima?", "avalia essa build", "qual é o mapa?", "lê o texto") e clique em Enviar.</span><button type="button" class="ai-att-x" data-ai-unatt title="Tirar as imagens" aria-label="Tirar as imagens">×</button>`;
  }
  if (!visionEngine().ready()) visionEngine().ensureIndex().catch(() => {}); // já vai preparando enquanto o usuário escreve
  const inp = document.getElementById("aiin");
  if (inp) inp.focus();
}
function aiAttachClear() {
  AI_ATT = [];
  const box = document.getElementById("aiatt");
  if (box) { box.hidden = true; box.innerHTML = ""; }
}
// lê o que o usuário escreveu junto com a imagem: lado, tipo, posição e se há uma pergunta para a IA responder
function visionHint(text) {
  const q = String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const hint = {};
  const K = /\b(killer|killers|assassino|assassina)\b/.test(q), S = /\b(survivor|survivors|surv|sobrevivente|sobreviventes)\b/.test(q);
  if (K !== S) hint.role = K ? "K" : "S";
  hint.explicit = /\b(so|apenas|somente)\b/.test(q);
  if (/\b(so|apenas|somente|sao|e|quais?|que|qual|identifica\w*|reconhe\w*|isso|esses?|essas?)\b[^.?!]{0,24}\b(perks?|add-?ons?|addons?|itens|item|oferendas?|offerings?)\b/.test(q)) {
    const kinds = [];
    if (/\bperks?\b/.test(q)) kinds.push("perks");
    if (/\badd-?ons?\b|\baddons?\b/.test(q)) kinds.push("addons");
    if (/\bitens\b|\bitem\b/.test(q)) kinds.push("items");
    if (/\boferendas?\b|\bofferings?\b/.test(q)) kinds.push("offerings");
    if (kinds.length) hint.kinds = kinds;
  }
  const ORD = { primeir: 1, "1a": 1, "1o": 1, segund: 2, "2a": 2, "2o": 2, terceir: 3, "3a": 3, "3o": 3, quart: 4, "4a": 4, "4o": 4, quint: 5, sext: 6 };
  for (const [w, n] of Object.entries(ORD)) if (new RegExp("\\b" + w + "\\w*\\b").test(q)) { hint.pos = { n }; break; }
  if (!hint.pos) {
    if (/\b(de cima|do topo|superior|em cima)\b/.test(q)) hint.pos = { side: "top" };
    else if (/\b(de baixo|inferior|embaixo|em baixo)\b/.test(q)) hint.pos = { side: "bottom" };
    else if (/\b(da esquerda|a esquerda|esquerdo)\b/.test(q)) hint.pos = { side: "left" };
    else if (/\b(da direita|a direita|direito)\b/.test(q)) hint.pos = { side: "right" };
    else if (/\b(do meio|central|do centro)\b/.test(q)) hint.pos = { side: "mid" };
  }
  hint.ask = /\b(avali\w*|nota|acha|combina\w*|sinergia|contra|counter\w*|como (?:jogar|usar|funciona)|melhor\w*|troc\w*|substitu\w*|no lugar|forte|fraca|meta|vale|serve|funciona|dica\w*|presta|build|sugest\w*|sugere|recomend\w*|o que faz\w*|explica\w*)\b/.test(q);
  return hint;
}
function pickByPos(dets, pos) {
  if (!pos || !dets.length) return null;
  if (pos.n) return dets[pos.n - 1] || null;
  const c = (d) => [(d.box[0] + d.box[2]) / 2, (d.box[1] + d.box[3]) / 2];
  const cs = dets.map(c), mx = cs.reduce((a, p) => a + p[0], 0) / cs.length, my = cs.reduce((a, p) => a + p[1], 0) / cs.length;
  const f = { top: (p) => p[1], bottom: (p) => -p[1], left: (p) => p[0], right: (p) => -p[0], mid: (p) => Math.hypot(p[0] - mx, p[1] - my) }[pos.side];
  let bi = 0;
  cs.forEach((p, i) => { if (f(p) < f(cs[bi])) bi = i; });
  return dets[bi];
}
async function aiImage(att, text = "", nth = 0) {
  const { im, id } = att;
  VIMGS.set(id, im);
  const thumb = thumbOf(im), hint = visionHint(text);
  const t0 = String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  await aiVisionRun({ who: "u", text: nth > 1 ? `(imagem ${nth}) ${text}`.trim() : text, img: thumbOf(im, 260), t: Date.now() }, nth ? `Analisando a imagem ${nth}...` : "Analisando a imagem...", async (setWait) => {
    if (!visionEngine().ready()) setWait("Preparando o reconhecimento (só na primeira vez)...");
    const r = await visionEngine().recognize(im, { ...visionOpts(setWait), hint });
    let h = (nth ? `<p class="ai-sec">Imagem ${nth}</p>` : "") + aiVisionHtml(r, id, thumb, hint);
    const A = aiEngine();
    // fichas (o número ao lado da perk no HUD)
    if (/\b(fichas?|tokens?|quantas? (?:tem|restam|sobra))\b/.test(t0)) {
      const rows = [];
      for (const d of r.dets.filter((x) => x.kind === "perks")) {
        const [x0, y0, x1, y1] = d.box, s0 = x1 - x0;
        try { setWait("Lendo as fichas..."); const n = await readDigits(im, [x0 + s0 * 0.55, y0 + s0 * 0.5, x1 + s0 * 0.25, y1 + s0 * 0.2]); if (n != null) rows.push(`${A.visionChip("perks", d.e)} <b>${n}</b> ficha${n === 1 ? "" : "s"}`); } catch (e) { console.warn(e); }
      }
      h += rows.length ? `<p class="ai-sec">Fichas lidas na imagem</p><ul>${rows.map((x) => `<li>${x}</li>`).join("")}</ul>` : `<p class="ai-mut">Não consegui ler o número de fichas: mande um print mais de perto da perk.</p>`;
    }
    // texto da imagem: nome de mapa, nomes de perks escritos (sites, dicas na tela), killers no lobby
    if (!r.dets.length || /\b(texto|ler|le o|leia|escrit\w*|nomes?|mapa|qual mapa|que mapa|lobby|placar|tela de carregamento)\b/.test(t0)) {
      try {
        const o = await readText(im, null, setWait);
        const ents = A.entitiesIn(o.text);
        const seen = new Set(r.dets.map((d) => d.kind + "|" + d.e.name));
        const KK = { perk: "perks", addon: "addons", item: "items", offering: "offerings", killer: "killers" };
        const extra = ents.filter((e) => KK[e.kind] && !seen.has(KK[e.kind] + "|" + (e.ref.name)));
        const maps = ents.filter((e) => e.kind === "map");
        if (maps.length || extra.length) {
          h += `<p class="ai-sec">Lido no texto da imagem</p>`;
          if (maps.length) h += `<p>Mapa: <b>${esc(maps[0].ref.n)}</b> <span class="ai-mut">${esc(maps[0].ref.realm || "")}</span></p><div class="ai-acts"><button class="ai-btn" data-ai-map="${esc(maps[0].ref.n)}">Abrir a ficha do mapa</button></div>`;
          if (extra.length) h += `<p>${extra.slice(0, 12).map((e) => A.visionChip(KK[e.kind], e.kind === "perk" ? e.ref.e : e.ref)).join(" ")}</p>`;
        } else if (!r.dets.length) h += `<p class="ai-mut">Também li o texto da imagem, mas não achei nomes de perks, killers ou mapas nele.</p>`;
      } catch (e) { console.warn("OCR:", e); h += `<p class="ai-mut">Não consegui ler o texto desta imagem (${esc(e.message || e)}).</p>`; }
    }
    // poder e add-ons do killer no HUD: os add-ons dizem quem é o killer
    const kadd = r.dets.filter((d) => d.kind === "addons" && d.e.role === "K" && d.e.killer && d.conf !== "baixa");
    if (kadd.length && !r.dets.some((d) => d.kind === "killers")) {
      const ks = [...new Set(kadd.map((d) => d.e.killer))];
      const kk = ks.length === 1 ? DBD.killers.find((k) => k.name === ks[0]) : null;
      if (kk) h += `<p>Pelos add-ons, o killer é ${A.visionChip("killers", kk)}.</p>`;
    }
    // pergunta junto com a imagem: a IA responde usando o que foi reconhecido
    aiState().vision = { dets: r.dets.map(visionEntry), t: Date.now(), id };
    // criar perfil direto da imagem
    let build = null;
    const pk = r.dets.filter((d) => d.kind === "perks" && d.conf !== "baixa");
    const role = pk.length && pk.every((d) => d.e.role === pk[0].e.role) ? pk[0].e.role : r.dets.some((d) => d.kind === "killers" || (d.kind === "addons" && d.e.role === "K")) ? "K" : r.dets.some((d) => d.kind === "items") ? "S" : null;
    if (role && (pk.length || r.dets.some((d) => d.kind === "items" || d.kind === "killers"))) {
      const kd = r.dets.find((d) => d.kind === "killers") || (kadd.length ? { e: DBD.killers.find((k) => k.name === kadd[0].e.killer) } : null);
      build = { role, killer: role === "K" && kd && kd.e ? kd.e.name : null, perks: pk.filter((d) => d.e.role === role).slice(0, 4).map((d) => d.e.name),
        lo: { item: (r.dets.find((d) => d.kind === "items") || {}).e?.name || null, addons: r.dets.filter((d) => d.kind === "addons" && (role === "K" ? d.e.role === "K" : d.e.role === "S")).slice(0, 2).map((d) => d.e.name), offering: (r.dets.find((d) => d.kind === "offerings") || {}).e?.name || null } };
      h += `<div class="ai-acts"><button class="ai-btn" data-ai-make="1">Criar perfil com o que está na imagem</button></div>`;
    }
    const viva = r.dets.length && await iaUsavel();
    if (viva) return { html: h, build, viva: { q: text || (r.dets.length === 1 ? "que peça é essa e o que ela faz?" : "o que são essas peças?"), visao: iaVisao(r.dets.filter((d) => d.conf !== "baixa").length ? r.dets.filter((d) => d.conf !== "baixa") : r.dets) } };
    if (hint.ask && r.dets.length) {
      const focus = pickByPos(r.dets, hint.pos);
      h += `<p class="ai-sec">Sobre o que você perguntou</p>` + aiVisionAnswer((focus ? [focus] : r.dets).map(visionEntry), text);
    }
    return { html: h, build };
  });
}
// "não, a 2 é a Lithe": corrige o que a imagem reconheceu e guarda o exemplo para as próximas imagens
async function aiVisionCorrect(q) {
  const st = aiState(), v = st.vision;
  if (!v || !v.dets || !v.dets.length) return null;
  const t = q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const lastA = [...st.msgs].reverse().find((m) => m.who === "a");
  if (!lastA || !/class="ai-vimg"|data-vis/.test(lastA.html || "")) return null;
  if (!/^(nao|errado|errou|na verdade|corrigindo|ta errado|esta errado)\b|\b(?:a|o) (?:\d|primeir\w*|segund\w*|terceir\w*|quart\w*|quint\w*|sext\w*|de cima|de baixo|da esquerda|da direita|do meio)\w* (?:e|eh|na verdade e) (?:a |o )?\w/.test(t)) return null;
  const A = aiEngine();
  const ents = A.entitiesIn(q).filter((e) => ["perk", "addon", "item", "offering", "killer"].includes(e.kind));
  if (!ents.length) return null;
  const KK = { perk: "perks", addon: "addons", item: "items", offering: "offerings", killer: "killers" };
  const e = ents[ents.length - 1], kind = KK[e.kind], name = e.kind === "perk" ? e.ref.name : e.ref.name;
  const hint = visionHint(q);
  const dm = t.match(/\b(?:a|o|icone|numero|n)\s*(\d)\b/);
  let i = dm ? +dm[1] - 1 : hint.pos && hint.pos.n ? hint.pos.n - 1 : -1;
  if (i < 0 && hint.pos && v.dets.every((d) => d.box)) i = v.dets.indexOf(pickByPos(v.dets, hint.pos));
  if (i < 0 && v.dets.length === 1) i = 0;
  if (i < 0 || !v.dets[i]) return `<p>Qual dos ícones é ${esc(name)}? Diga a posição, por exemplo "não, o 2 é ${esc(name)}".</p>`;
  const old = v.dets[i];
  v.dets[i] = { ...old, kind, name };
  let learned = false;
  const im = v.id && VIMGS.get(v.id);
  if (im && old.box) { try { learned = await visionEngine().learn(im, old.box, kind, name); } catch (err) { console.warn(err); } }
  const ent = (DBD[kind] || []).find((x) => x.name === name) || (e.kind === "perk" ? e.ref.e : e.ref);
  return `<span hidden data-vis></span><p>Anotado: o ícone <b>${i + 1}</b> é ${A.visionChip(kind, ent)}${old.name && old.name !== name ? `, não ${esc(old.name)}` : ""}.</p>` + A.visionCard(kind, ent, i + 1, "alta") + `<p class="ai-mut">${learned ? "Guardei esse exemplo neste computador: nas próximas imagens esse ícone deve sair certo." : "Corrigi a resposta. Para guardar o exemplo eu preciso da imagem aberta nesta sessão: mande a imagem de novo e corrija outra vez."}</p>`;
}
function aiVisionHtml(r0, id, thumb, hint = {}) {
  // incertos ficam fora dos cartões quando há achados firmes (costumam ser cenário parecido com ícone)
  const firm = r0.dets.filter((d) => d.conf !== "baixa"), maybe = firm.length ? r0.dets.filter((d) => d.conf === "baixa") : [];
  const r = { ...r0, dets: firm.length ? firm : r0.dets };
  const A = aiEngine(), n = r.dets.length, pc = (v, t) => (v / t * 100).toFixed(2) + "%";
  const boxes = r.dets.map((d, i) => { const [x0, y0, x1, y1] = d.box; return `<span class="ai-vbox ${d.conf}" style="left:${pc(x0, r.w)};top:${pc(y0, r.h)};width:${pc(x1 - x0, r.w)};height:${pc(y1 - y0, r.h)}"><b>${i + 1}</b></span>`; }).join("");
  const KIND = { perks: ["perk", "perks"], addons: ["add-on", "add-ons"], items: ["item", "itens"], offerings: ["oferenda", "oferendas"], killers: ["killer", "killers"] };
  const count = Object.entries(KIND).map(([k, [s, p]]) => { const c = r.dets.filter((d) => d.kind === k).length; return c ? `${c} ${c === 1 ? s : p}` : ""; }).filter(Boolean);
  let h = n ? `<p>Reconheci <b>${count.join(", ").replace(/, ([^,]*)$/, " e $1")}</b> nesta imagem:</p>`
    : `<p>Não achei nenhum ícone do jogo com segurança nesta imagem. Arraste sobre a imagem para marcar o ícone à mão, ou mande um print mais de perto.</p>`;
  h += `<div class="ai-vimg" data-vid="${id}" title="Arraste para marcar um ícone à mão"><img src="${thumb}" alt="">${boxes}</div>`;
  if (n) h += `<p class="ai-mut ai-vhint">Faltou algum ícone? Arraste sobre a imagem para marcar à mão.</p>`;
  const used = [hint.role && (hint.role === "K" ? "só perks de killer" : "só perks de survivor"), hint.kinds && !(hint.role && hint.kinds.length === 1 && hint.kinds[0] === "perks") && "só " + hint.kinds.map((k) => KIND[k][1]).join(" e ")].filter(Boolean);
  if (used.length && (hint.explicit || hint.role)) h += `<p class="ai-mut">Segui o que você escreveu: ${esc(used.join(", "))}.</p>`;
  const focus = pickByPos(r.dets, hint.pos);
  if (focus) h += `<p>Você perguntou sobre o ícone <b>${r.dets.indexOf(focus) + 1}</b>:</p>` + A.visionCard(focus.kind, focus.e, n > 1 ? r.dets.indexOf(focus) + 1 : 0, focus.conf) + (n > 1 ? `<p class="ai-sec">Todos os ícones da imagem</p>` : "");
  r.dets.forEach((d, i) => {
    if (focus && n === 1) return;
    h += A.visionCard(d.kind, d.e, n > 1 ? i + 1 : 0, d.conf);
    if (d.renamedFrom) h += `<p class="ai-mut ai-alts">É a mesma perk com outro nome: ${A.visionChip("perks", d.e)} é a versão geral de ${A.visionChip("perks", d.renamedFrom)} (${esc(ownerDn(d.renamedFrom.owner))}), com o mesmo efeito e o mesmo ícone, criada quando o personagem saiu da loja.</p>`;
    const tw = (d.twins || []).filter((a) => !a.renamed);
    if (tw.length) h += `<p class="ai-mut ai-alts">O ícone dessa ${d.kind === "perks" ? "perk" : "peça"} é idêntico ao de ${tw.map((a) => A.visionChip(a.kind, a.e)).join(" ")} nos dados do programa, então pode ser ${tw.length > 1 ? "qualquer uma delas" : "qualquer uma das duas"}.</p>`;
    if (d.conf !== "alta" && d.alts.length) h += `<p class="ai-mut ai-alts">Pode ser também: ${d.alts.slice(0, 3).map((a) => A.visionChip(a.kind, a.e)).join(" ")}</p>`;
  });
  if (maybe.length) h += `<p class="ai-mut ai-alts">Talvez também (incerto, pode ser parte do cenário): ${maybe.slice(0, 6).map((d) => A.visionChip(d.kind, d.e)).join(" ")}</p>`;
  const pk = r.dets.filter((d) => d.kind === "perks");
  if (!hint.ask && pk.length >= 3 && pk.every((d) => d.e.role === pk[0].e.role)) h += `<div class="ai-acts"><button class="ai-btn" data-ai-say="${esc("avalia essa build: " + pk.slice(0, 4).map((d) => d.e.name).join(", "))}">Avaliar essa build</button></div>`;
  return h;
}
function aiRegionStart(e) {
  const box = e.target.closest && e.target.closest(".ai-vimg[data-vid]");
  if (!box || e.button !== 0) return;
  e.preventDefault();
  const im = VIMGS.get(box.dataset.vid);
  if (!im) return toast("Para marcar à mão, envie a imagem de novo: a original não fica salva na conversa.");
  const rc = box.getBoundingClientRect(), sel = document.createElement("span");
  sel.className = "ai-vsel"; box.appendChild(sel);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const x0 = cl(e.clientX, rc.left, rc.right), y0 = cl(e.clientY, rc.top, rc.bottom);
  let x1 = x0, y1 = y0;
  const draw = () => { sel.style.left = Math.min(x0, x1) - rc.left + "px"; sel.style.top = Math.min(y0, y1) - rc.top + "px"; sel.style.width = Math.abs(x1 - x0) + "px"; sel.style.height = Math.abs(y1 - y0) + "px"; };
  const mv = (ev) => { x1 = cl(ev.clientX, rc.left, rc.right); y1 = cl(ev.clientY, rc.top, rc.bottom); draw(); };
  const up = () => {
    window.removeEventListener("mousemove", mv); window.removeEventListener("mouseup", up);
    sel.remove();
    if (Math.abs(x1 - x0) < 8 || Math.abs(y1 - y0) < 8) return;
    const sx = im.naturalWidth / rc.width, sy = im.naturalHeight / rc.height;
    aiRegion(im, [(Math.min(x0, x1) - rc.left) * sx, (Math.min(y0, y1) - rc.top) * sy, (Math.max(x0, x1) - rc.left) * sx, (Math.max(y0, y1) - rc.top) * sy]);
  };
  window.addEventListener("mousemove", mv); window.addEventListener("mouseup", up);
}
async function aiRegion(im, b) {
  const crop = [b[0], b[1], b[2] - b[0], b[3] - b[1]];
  await aiVisionRun({ who: "u", text: "Este ícone:", img: thumbOf(im, 160, crop), t: Date.now() }, "Analisando a região marcada...", async (setWait) => {
    const r = await visionEngine().recognize(im, { ...visionOpts(setWait), box: b });
    const A = aiEngine(), d = r.dets[0];
    if (!d) return `<p>Não reconheci nenhum ícone do jogo nessa região. Marque o ícone inteiro (o losango ou o quadrado todo), com uma pequena sobra em volta.</p>`;
    let h = `<p>${d.conf === "alta" ? "Esse ícone é:" : d.conf === "media" ? "Esse ícone provavelmente é:" : "Não tenho certeza; o mais parecido é:"}</p>` + A.visionCard(d.kind, d.e, 0, d.conf);
    if (d.twins && d.twins.length) h += `<p class="ai-mut ai-alts">O ícone dessa ${d.kind === "perks" ? "perk" : "peça"} é idêntico ao de ${d.twins.map((a) => A.visionChip(a.kind, a.e)).join(" ")} nos dados do programa, então pode ser ${d.twins.length > 1 ? "qualquer uma delas" : "qualquer uma das duas"}.</p>`;

    if (d.alts.length) h += `<p class="ai-mut ai-alts">${d.conf === "alta" ? "Outros parecidos" : "Pode ser também"}: ${d.alts.slice(0, 3).map((a) => A.visionChip(a.kind, a.e)).join(" ")}</p>`;
    return h;
  });
}

// o que a imagem reconheceu, na forma que a IA usa nas perguntas seguintes
function visionEntry(d) {
  const TIER = { amarelo: 1, verde: 2, roxo: 3 };
  return { kind: d.kind, name: d.e.name, tier: d.kind === "perks" ? TIER[d.color] || d.pips || 0 : 0, box: d.box };
}
// resposta sobre itens da imagem: avaliar usa o motor de builds; o resto é montado na hora pelo explicador
function aiVisionAnswer(entries, q) {
  const t = String(q || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const perks = entries.filter((x) => x.kind === "perks");
  if (/\b(avali\w*|nota|o que (?:voce )?acha|ta boa|esta boa|presta|vale a pena)\b/.test(t) && perks.length >= 3) {
    const st = aiState();
    try { const res = aiEngine().answer("avalia essa build: " + perks.map((x) => x.name).join(", "), st.ctx || {}); st.ctx = res.ctx || {}; return res.html; } catch (e) { console.error(e); }
  }
  return aiEngine().explainSet(entries, q);
}
// pergunta que se refere à última imagem ("dessa print", "essas perks", "a segunda", "a de cima")
function aiVisionFollow(q) {
  const st = aiState(), v = st.vision;
  if (!v || !v.dets || !v.dets.length) return null;
  const t = q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const refImg = /\b(print|prints|imagem|imagens|foto|screenshot|captura|tela que mandei|que mandei|que enviei)\b/.test(t);
  const refSet = /\b(essas|esses|dessas|desses|nessas|delas|deles|elas)\b/.test(t) && /\b(perks?|add-?ons?|itens|oferendas?|elas|delas)\b/.test(t);
  const hint = visionHint(q);
  // o último assunto da conversa precisa ser a imagem para "a segunda"/"a de cima" valerem sem citar a imagem
  const lastA = [...st.msgs].reverse().find((m) => m.who === "a");
  const recent = lastA && /class="ai-vimg"|data-vis/.test(lastA.html || "");
  if (!refImg && !refSet && !(hint.pos && recent)) return null;
  const dets = v.dets.map((e, i) => ({ ...e, i }));
  let pick = dets;
  if (hint.pos) {
    const n = hint.pos.n;
    if (n) pick = dets[n - 1] ? [dets[n - 1]] : dets;
    else if (dets.every((e) => e.box)) pick = [pickByPos(dets, hint.pos)];
  }
  if (hint.kinds) pick = pick.filter((e) => hint.kinds.includes(e.kind)) || pick;
  return `<span hidden data-vis></span>` + aiVisionAnswer(pick.length ? pick : dets, q);
}
