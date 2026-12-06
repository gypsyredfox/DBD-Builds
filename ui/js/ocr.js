// Leitura de texto em imagem (OCR) para a IA do DBD Builds: Tesseract.js rodando dentro do programa,
// com os arquivos de idioma (português e inglês) embutidos em ui/vendor/tesseract. Sem internet.
// Só é carregado quando a IA precisa ler texto (nome de mapa, nome de perk escrito, número de fichas).
let worker = null, loading = null;
const base = () => new URL("vendor/tesseract/", location.href).href;
function loadScript(src) {
  return new Promise((res, rej) => {
    if (window.Tesseract) return res();
    const s = document.createElement("script");
    s.src = src; s.onload = () => res(); s.onerror = () => rej(new Error("não consegui carregar o leitor de texto"));
    document.head.appendChild(s);
  });
}
export async function ocrWorker(onStage) {
  if (worker) return worker;
  if (!loading) loading = (async () => {
    onStage && onStage("Preparando a leitura de texto (só na primeira vez)...");
    await loadScript(base() + "tesseract.min.js");
    worker = await window.Tesseract.createWorker(["por", "eng"], 1, {
      workerPath: base() + "worker.min.js", corePath: base(), langPath: base() + "lang", gzip: true, workerBlobURL: false,
    });
    return worker;
  })();
  try { return await loading; } catch (e) { loading = null; throw e; }
}
// recorta (x0, y0, x1, y1 da imagem original), aumenta e deixa em tons de cinza com contraste: o Tesseract lê melhor
export function prepCanvas(im, box, scale = 2, invert = false) {
  const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
  const [x0, y0, x1, y1] = box ? box.map((v, i) => Math.max(0, Math.min(i % 2 ? H : W, v))) : [0, 0, W, H];
  const sw = Math.max(1, x1 - x0), sh = Math.max(1, y1 - y0);
  const k = Math.min(scale, 3000 / Math.max(sw, sh));
  const cv = document.createElement("canvas");
  cv.width = Math.round(sw * k); cv.height = Math.round(sh * k);
  const cx = cv.getContext("2d", { willReadFrequently: true });
  cx.imageSmoothingQuality = "high";
  cx.drawImage(im, x0, y0, sw, sh, 0, 0, cv.width, cv.height);
  const d = cx.getImageData(0, 0, cv.width, cv.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { let v = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]; if (invert) v = 255 - v; p[i] = p[i + 1] = p[i + 2] = v; }
  cx.putImageData(d, 0, 0);
  return cv;
}
// texto da imagem inteira (ou de uma região), com as linhas e a confiança
export async function readText(im, box, onStage) {
  const w = await ocrWorker(onStage);
  await w.setParameters({ tessedit_char_whitelist: "", tessedit_pageseg_mode: "3" });
  onStage && onStage("Lendo o texto da imagem...");
  // jogo e sites costumam ter texto claro em fundo escuro: lê invertido também e fica com o que tiver mais confiança
  const a = await w.recognize(prepCanvas(im, box, 2, false));
  const b = await w.recognize(prepCanvas(im, box, 2, true));
  const best = (a.data.confidence || 0) >= (b.data.confidence || 0) ? a.data : b.data;
  const other = best === a.data ? b.data : a.data;
  return { text: best.text + "\n" + other.text, confidence: best.confidence };
}
// número pequeno (fichas de uma perk, cargas)
export async function readDigits(im, box) {
  const w = await ocrWorker();
  await w.setParameters({ tessedit_char_whitelist: "0123456789", tessedit_pageseg_mode: "7" });
  let best = null;
  for (const inv of [true, false]) {
    const r = await w.recognize(prepCanvas(im, box, 4, inv));
    const t = (r.data.text || "").replace(/\D/g, "");
    if (t && (!best || r.data.confidence > best.c)) best = { t, c: r.data.confidence };
  }
  await w.setParameters({ tessedit_char_whitelist: "", tessedit_pageseg_mode: "3" });
  return best && best.c > 45 && best.t.length <= 2 ? +best.t : null;
}
