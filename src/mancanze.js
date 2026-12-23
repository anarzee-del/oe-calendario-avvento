// Immagini che mancano a ridosso dell'apertura (23/12/2026, idea di Altea): avviso in cima all'area staff da 14 giorni prima
// dell'inizio fino all'ultima busta. Buste non ancora aperte senza immagine, e premi abbinati a un giorno senza immagine.
import { etichettaPremio } from "./donazioni.js";

export const GIORNI_PRIMA = 14;
const giorno = 86400000, ms = (iso) => Date.parse(iso + "T12:00:00Z");

export async function mancanze(env, oggi) {
  const niente = { attivo: false, buste: [], premi: [] };
  // sempre il calendario vero più vicino, anche se si sta guardando la prova generale
  const ed = await env.DB.prepare("SELECT year, inizio, fine FROM editions WHERE prova=0 AND fine>=? ORDER BY inizio LIMIT 1").bind(oggi).first();
  if (!ed) return niente;
  const tra = Math.round((ms(ed.inizio) - ms(oggi)) / giorno);
  if (tra > GIORNI_PRIMA) return niente;
  const totale = Math.round((ms(ed.fine) - ms(ed.inizio)) / giorno) + 1;
  const primo = Math.max(1, 1 - tra); // la busta di oggi, o la prima se non è ancora iniziato
  const [g, d] = await env.DB.batch([
    env.DB.prepare("SELECT n, img_ver FROM days WHERE edition=?").bind(ed.year),
    env.DB.prepare("SELECT d.*, a.giorno FROM assegnazioni a JOIN donazioni d ON d.id=a.donazione_id WHERE a.edition=? AND COALESCE(d.img_ver,0)=0 ORDER BY a.giorno, a.id").bind(ed.year),
  ]);
  const con = new Set(g.results.filter((x) => x.img_ver).map((x) => x.n));
  const buste = [];
  for (let n = primo; n <= totale; n++) if (!con.has(n)) buste.push(n);
  const premi = new Map();
  for (const x of d.results) { const p = premi.get(x.id) || { id: x.id, etichetta: etichettaPremio(x), giorni: [] }; if (!p.giorni.includes(x.giorno)) p.giorni.push(x.giorno); premi.set(x.id, p); }
  return { attivo: true, anno: ed.year, tra: Math.max(0, tra), oggi_n: tra > 0 ? null : primo, buste, premi: [...premi.values()] };
}
