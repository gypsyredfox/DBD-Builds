// Sobe o motor de dados da IA no Node, igual ao programa, para preparar e testar o modelo embutido.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const B = pathToFileURL(path.join(here, "../../ui/js/")).href;
export const DBD = (await import(B + "data.js")).default;
const G = await import(B + "guide.js");
const { KSUM } = await import(B + "guide_chars.js");
const MAPINFO = (await import(B + "mapinfo.js")).default;
const WCHARS = (await import(B + "chars.js")).default;
const { createAI } = await import(B + "ai.js");
/** Idioma dos nomes, como a bandeira do programa: troque `nomes.v` entre "pt" e "en". */
export const nomes = { v: "pt" };
const dn = (e) => (e ? (nomes.v === "pt" && e.name_pt) || e.name : "");
export const engine = createAI(DBD, { guide: G, ksum: KSUM, dn, kdn: dn, owned: () => [], profiles: () => [], history: () => [], mapinfo: MAPINFO, wchars: WCHARS,
  ownerCost: (o) => ((WCHARS.S[o] || WCHARS.K[o] || {}).ac || 0), statName: (s) => s, shrine: () => null });
