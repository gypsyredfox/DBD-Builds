// DBD Builds — mini janela sempre por cima com a build aberta.
// Recebe da janela principal um resumo pronto (nomes, ícones, bônus, notas, já no idioma escolhido).
const T = window.__TAURI__;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const tile = (t, cls = "") => t
  ? `<span class="t ${cls}" title="${esc(t.name)}">${t.bg ? `<img class="bg" src="${esc(t.bg)}" alt="">` : ""}<img class="ic" src="${esc(t.img)}" alt=""></span>`
  : `<span class="t ${cls} empty"></span>`;

function draw(json) {
  const box = $("#body");
  let v = null;
  try { v = json ? JSON.parse(json) : null; } catch { v = null; }
  if (!v) { box.innerHTML = `<p class="empty-msg">Abra uma build no DBD Builds e clique no botão da mini janela.</p>`; return; }
  const L = v.labels;
  document.documentElement.lang = v.lang === "en" ? "en" : "pt-BR";
  document.documentElement.classList.toggle("cb", !!v.cb);
  $("#mpos").textContent = v.pos || "";
  for (const id of ["mprev", "mnext"]) { $("#" + id).hidden = !v.nav; }
  $("#mprev").title = L.prev; $("#mnext").title = L.next;
  $("#mname").textContent = v.name;
  $("#mpin").title = $("#mpin").ariaLabel = L.pin;
  $("#mclose").title = $("#mclose").ariaLabel = L.close;
  box.innerHTML = `
    <div class="gear">${v.char ? `<span class="char" title="${esc(v.char.name)}"><img src="${esc(v.char.img)}" alt=""></span>` : ""}
      ${tile(v.main, v.role === "K" ? "killer" : "")}${v.addons.map((a) => tile(a, "sm")).join("")}${tile(v.offering, "off")}</div>
    <div class="perks">${v.perks.map((p) => `<span class="pk">${tile(p, "dia")}<i>${p ? esc(p.name) + (p.tier < 3 ? ` <em>${"I".repeat(p.tier)}</em>` : "") : "—"}</i></span>`).join("")}</div>
    ${v.bonuses.length ? `<h6>${esc(L.bonuses)}</h6><div class="bon">${v.bonuses.map(([n, val, pos]) => `<div><b class="${pos ? "pos" : "neg"}">${esc(val)}</b><span>${esc(n)}</span></div>`).join("")}</div>` : ""}
    ${v.notes ? `<h6>${esc(L.notes)}</h6><p class="notes">${esc(v.notes)}</p>` : ""}`;
}

$("#mclose").addEventListener("click", () => T.window.getCurrentWindow().close());
// setas: a janela principal escolhe o perfil fixado anterior/seguinte e manda de volta
$("#mprev").addEventListener("click", () => T.event.emitTo("main", "mini-nav", -1));
$("#mnext").addEventListener("click", () => T.event.emitTo("main", "mini-nav", 1));
$("#mpin").addEventListener("click", async () => {
  const w = T.window.getCurrentWindow();
  const on = !(await w.isAlwaysOnTop());
  await w.setAlwaysOnTop(on);
  $("#mpin").classList.toggle("on", on);
});
T.event.listen("mini-update", (e) => draw(e.payload));
T.core.invoke("mini_data").then(draw, () => draw(""));
