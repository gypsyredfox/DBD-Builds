// DBD Builds — idioma da interface (pt-BR / English).
// A interface é escrita em pt-BR; no modo inglês esta camada troca cada texto
// visível (nós de texto, title, placeholder, aria-label) pela versão do
// dicionário. Textos do jogo (descrições) são trocados pelos dados oficiais em
// inglês em app.js; nomes digitados pelo usuário nunca são traduzidos.
import EN_DICT, { EN_RULES, EN_PHRASES } from "./i18n_en.js";

export const I18N = { lang: "pt" };
const DICT = new Map(Object.entries(EN_DICT));
// conteúdo que não se traduz: descrições do jogo, campos, nomes de perfis e notas
const SKIP = ".desc, textarea, input, select option.user, .lbl, .pcard-name, .pnote, .no-tr, .slot-cap, .o-name b, .kcard b, .piece h6 > :not(.k), .shr b, #bname, .dlg-text b.user, .exp-img, kbd, .pp, .tile";
const PT_HINT = /[ãõçáéíóúâêôà]|\b(de|do|da|dos|das|para|com|não|que|uma|em|no|na|por|seu|sua|mais|cada|sem|todos|todas|já|só|ou|perfil|perfis|salvar|voltar|editar|nome|nada|abrir|copiar|fechar|cancelar|novo|nova|ainda|tenho|minhas|vazio|igual|contra|ordem|cargas|usos|rende|sozinho|gerador)\b/i;
export const missing = new Set();
export const untranslated = new Set(); // todo texto sem entrada no dicionário (para revisão)

function trCore(k) {
  if (DICT.has(k)) return DICT.get(k);
  for (const [re, rep] of EN_RULES) {
    const m = k.match(re);
    if (!m) continue;
    const out = typeof rep === "function" ? rep(...m) : k.replace(re, rep);
    if (out != null) return out;
  }
  // alternativa por frase para textos compostos (dicas)
  let v = k, hit = false;
  for (const [a, b] of EN_PHRASES) if (v.includes(a)) { v = v.split(a).join(b); hit = true; }
  return hit ? v : null;
}
/** Tradução de um texto solto (usada também pelo canvas da imagem). */
export function tr(s) {
  if (I18N.lang !== "en" || s == null) return s;
  const str = String(s);
  const k = str.replace(/\s+/g, " ").trim();
  if (!k) return str;
  let v = trCore(k);
  if (v == null) {
    v = k;
    if (PT_HINT.test(k)) missing.add(k);
    if (/[A-Za-zÀ-ú]{2}/.test(k)) untranslated.add(k);
  }
  // vírgula decimal -> ponto no inglês ("58,1 s" -> "58.1 s", "+87,25 %" -> "+87.25%")
  v = v.replace(/(\d),(\d)/g, "$1.$2").replace(/(\d) %/g, "$1%");
  const lead = str.match(/^\s*/)[0], trail = str.match(/\s*$/)[0];
  return lead + v + trail;
}
const ATTRS = ["title", "placeholder", "aria-label"];
function skipEl(el) { return el && el.closest && el.closest(SKIP); }
/** Traduz um pedaço da página (no modo inglês). */
export function translateDom(root) {
  if (I18N.lang !== "en" || !root) return;
  if (root.nodeType === 3) { if (!skipEl(root.parentElement)) { const v = tr(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; } return; }
  if (root.nodeType !== 1) return;
  if (skipEl(root)) { if (root.matches("input, textarea")) trPlaceholder(root); return; }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => n.nodeType === 1 && n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  const todo = [root];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) todo.push(n);
  for (const n of todo) {
    if (n.nodeType === 3) { if (n.nodeValue.trim()) { const v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; } continue; }
    for (const a of ATTRS) {
      const old = n.getAttribute && n.getAttribute(a);
      if (old) { const v = tr(old); if (v !== old) n.setAttribute(a, v); }
    }
    if (n.tagName === "OPTION" && !n.classList.contains("user")) { const v = tr(n.textContent); if (v !== n.textContent) n.textContent = v; }
  }
  // campos: o valor digitado nunca se traduz, mas a dica (placeholder) sim
  const fields = root.matches("input, textarea") ? [root] : [...root.querySelectorAll("input[placeholder], textarea[placeholder]")];
  for (const f of fields) trPlaceholder(f);
}
function trPlaceholder(f) {
  if (f.id === "trjson") return;
  const old = f.getAttribute("placeholder");
  if (old) { const v = tr(old); if (v !== old) f.setAttribute("placeholder", v); }
}
let obs = null;
export function watch() {
  if (obs) return;
  obs = new MutationObserver((list) => {
    if (I18N.lang !== "en") return;
    for (const m of list) {
      if (m.type === "childList") m.addedNodes.forEach((n) => translateDom(n));
      else if (m.type === "attributes" && m.attributeName === "placeholder" && m.target.matches("input, textarea")) trPlaceholder(m.target);
      else if (m.type === "attributes" && ATTRS.includes(m.attributeName) && !skipEl(m.target)) {
        const old = m.target.getAttribute(m.attributeName); const v = tr(old); if (old && v !== old) m.target.setAttribute(m.attributeName, v);
      }
    }
  });
  obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ATTRS });
}
