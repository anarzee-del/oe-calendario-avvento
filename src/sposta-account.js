// (22/12/2026, Altea) Sposta tutto da un account Discord a un altro: per chi perde l'account (rubato) e ne fa uno nuovo.
// Tutto quello che riguarda un giocatore è legato al suo ID Discord, sparso in tante tabelle (Tullio, carte, acquario,
// scheda, bacheca, relic…) e ne arrivano sempre di nuove: invece di un elenco fisso si cerca l'ID in ogni colonna di testo
// di ogni tabella (un ID Discord è un numero di 17-20 cifre: un valore uguale è per forza lui) e lo si sostituisce.
// Eccezioni: sessioni di login (quelle del vecchio si cancellano: chi ha rubato l'account viene buttato fuori), staff e
// impostazioni. Dove anche il nuovo account ha già qualcosa si unisce: biscotti sommati, serie più lunga, carte, pesci e
// messaggi sommati; il resto, se il nuovo ce l'ha già, resta com'è sul nuovo (e si dice quante righe sono rimaste sul vecchio).
// Lo stesso file è anche nel calendario (oe-calendario-avvento/src/sposta-account.js): tenerli uguali.

const ID = /^\d{17,20}$/;
// tabelle da non toccare (login, staff, configurazioni)
const ESCLUSE = new Set([
  "acquario_sessioni", "sessions", "oauth_states", "staff", "staff_discord", "accessi_discord",
  "tullio_config", "impostazioni", "settings", "versioni", "d1_migrations",
]);
const SESSIONI = [["acquario_sessioni", "discord_id"], ["sessions", "user_id"]];

// unioni dove anche il nuovo account ha già la riga (chiave unica); si fanno prima dello spostamento
const UNIONI = {
  tullio_conti: [
    `UPDATE tullio_conti SET
       saldo = saldo + (SELECT saldo FROM tullio_conti WHERE discord_id=?1),
       -- se il nuovo ha iniziato il daily entro 7 giorni dall'ultimo del vecchio (il tempo di rifarsi l'account) la serie continua:
       -- vecchia + nuova, con l'ultimo daily del nuovo; altrimenti si tiene la più lunga
       serie = CASE
         WHEN primo_daily IS NOT NULL AND (SELECT ultimo_daily FROM tullio_conti WHERE discord_id=?1) IS NOT NULL
              AND julianday(primo_daily) - julianday((SELECT ultimo_daily FROM tullio_conti WHERE discord_id=?1)) BETWEEN 1 AND 7
           THEN serie + (SELECT serie FROM tullio_conti WHERE discord_id=?1)
         WHEN (SELECT serie FROM tullio_conti WHERE discord_id=?1) > serie THEN (SELECT serie FROM tullio_conti WHERE discord_id=?1)
         ELSE serie END,
       ultimo_daily = CASE
         WHEN primo_daily IS NOT NULL AND (SELECT ultimo_daily FROM tullio_conti WHERE discord_id=?1) IS NOT NULL
              AND julianday(primo_daily) - julianday((SELECT ultimo_daily FROM tullio_conti WHERE discord_id=?1)) BETWEEN 1 AND 7
           THEN ultimo_daily
         WHEN (SELECT serie FROM tullio_conti WHERE discord_id=?1) > serie THEN (SELECT ultimo_daily FROM tullio_conti WHERE discord_id=?1)
         ELSE ultimo_daily END,
       serie_max = MAX(serie_max, (SELECT serie_max FROM tullio_conti WHERE discord_id=?1)),
       rango_max = MAX(rango_max, (SELECT rango_max FROM tullio_conti WHERE discord_id=?1)),
       giorni_daily = giorni_daily + (SELECT giorni_daily FROM tullio_conti WHERE discord_id=?1),
       primo_daily = COALESCE(MIN(primo_daily, (SELECT primo_daily FROM tullio_conti WHERE discord_id=?1)), primo_daily, (SELECT primo_daily FROM tullio_conti WHERE discord_id=?1)),
       traguardi = (SELECT json_group_array(DISTINCT value) FROM (SELECT value FROM json_each(tullio_conti.traguardi) UNION SELECT value FROM json_each((SELECT traguardi FROM tullio_conti WHERE discord_id=?1))))
     WHERE discord_id=?2 AND EXISTS (SELECT 1 FROM tullio_conti WHERE discord_id=?1)`,
    "DELETE FROM tullio_conti WHERE discord_id=?1 AND EXISTS (SELECT 1 FROM tullio_conti WHERE discord_id=?2)",
    "UPDATE tullio_conti SET serie_max = MAX(serie_max, serie) WHERE discord_id=?2", // il rango migliore si aggiorna al prossimo daily
  ],
  tullio_chat: [
    "UPDATE tullio_chat SET messaggi = messaggi + (SELECT messaggi FROM tullio_chat WHERE discord_id=?1) WHERE discord_id=?2 AND EXISTS (SELECT 1 FROM tullio_chat WHERE discord_id=?1)",
    "DELETE FROM tullio_chat WHERE discord_id=?1 AND EXISTS (SELECT 1 FROM tullio_chat WHERE discord_id=?2)",
  ],
  tullio_chat_giorni: [
    "UPDATE tullio_chat_giorni AS n SET n = n.n + (SELECT v.n FROM tullio_chat_giorni v WHERE v.discord_id=?1 AND v.giorno=n.giorno) WHERE n.discord_id=?2 AND EXISTS (SELECT 1 FROM tullio_chat_giorni v WHERE v.discord_id=?1 AND v.giorno=n.giorno)",
    "DELETE FROM tullio_chat_giorni WHERE discord_id=?1 AND giorno IN (SELECT giorno FROM tullio_chat_giorni WHERE discord_id=?2)",
  ],
  tullio_misure_base: [
    "UPDATE tullio_misure_base AS n SET valore = MAX(n.valore, (SELECT v.valore FROM tullio_misure_base v WHERE v.discord_id=?1 AND v.misura=n.misura)) WHERE n.discord_id=?2 AND EXISTS (SELECT 1 FROM tullio_misure_base v WHERE v.discord_id=?1 AND v.misura=n.misura)",
    "DELETE FROM tullio_misure_base WHERE discord_id=?1 AND misura IN (SELECT misura FROM tullio_misure_base WHERE discord_id=?2)",
  ],
  carte_possedute: [
    "UPDATE carte_possedute AS n SET quantita = n.quantita + (SELECT v.quantita FROM carte_possedute v WHERE v.discord_id=?1 AND v.personaggio_id=n.personaggio_id AND v.variante=n.variante AND v.colore=n.colore), primo = MIN(n.primo, (SELECT v.primo FROM carte_possedute v WHERE v.discord_id=?1 AND v.personaggio_id=n.personaggio_id AND v.variante=n.variante AND v.colore=n.colore)) WHERE n.discord_id=?2 AND EXISTS (SELECT 1 FROM carte_possedute v WHERE v.discord_id=?1 AND v.personaggio_id=n.personaggio_id AND v.variante=n.variante AND v.colore=n.colore)",
    "DELETE FROM carte_possedute WHERE discord_id=?1 AND EXISTS (SELECT 1 FROM carte_possedute n WHERE n.discord_id=?2 AND n.personaggio_id=carte_possedute.personaggio_id AND n.variante=carte_possedute.variante AND n.colore=carte_possedute.colore)",
  ],
  // calendario: i biscotti già versati del vecchio si sommano, se no il versamento della notte li ripagherebbe al nuovo
  biscotti_fatti: [
    "UPDATE biscotti_fatti AS n SET versato = n.versato + (SELECT v.versato FROM biscotti_fatti v WHERE v.user_id=?1 AND v.edition=n.edition) WHERE n.user_id=?2 AND EXISTS (SELECT 1 FROM biscotti_fatti v WHERE v.user_id=?1 AND v.edition=n.edition)",
    "DELETE FROM biscotti_fatti WHERE user_id=?1 AND edition IN (SELECT edition FROM biscotti_fatti WHERE user_id=?2)",
  ],
  acquario_album: [
    "UPDATE acquario_album AS n SET volte = n.volte + (SELECT v.volte FROM acquario_album v WHERE v.discord_id=?1 AND v.pesce_id=n.pesce_id), primo = MIN(n.primo, (SELECT v.primo FROM acquario_album v WHERE v.discord_id=?1 AND v.pesce_id=n.pesce_id)), ultimo = MAX(n.ultimo, (SELECT v.ultimo FROM acquario_album v WHERE v.discord_id=?1 AND v.pesce_id=n.pesce_id)) WHERE n.discord_id=?2 AND EXISTS (SELECT 1 FROM acquario_album v WHERE v.discord_id=?1 AND v.pesce_id=n.pesce_id)",
    "DELETE FROM acquario_album WHERE discord_id=?1 AND pesce_id IN (SELECT pesce_id FROM acquario_album WHERE discord_id=?2)",
  ],
};

async function tabelle(env) {
  const { results } = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'").all();
  const out = [];
  for (const { name } of results) {
    if (ESCLUSE.has(name) || !/^[a-z_0-9]+$/i.test(name)) continue;
    const { results: col } = await env.DB.prepare(`PRAGMA table_info(${name})`).all();
    const testo = col.filter((c) => !c.type || /TEXT|CHAR|CLOB/i.test(c.type)).map((c) => c.name).filter((c) => /^[a-z_0-9]+$/i.test(c));
    if (testo.length) out.push({ tabella: name, colonne: testo });
  }
  return out;
}

/** Dove compare l'ID: [{ tabella, colonna, vecchio, nuovo }] (righe con l'ID vecchio e con quello nuovo). */
export async function anteprimaSposta(env, vecchio, nuovo) {
  if (!ID.test(vecchio || "") || !ID.test(nuovo || "")) return { errore: "Servono due ID Discord (numeri di 17-20 cifre)." };
  if (vecchio === nuovo) return { errore: "I due ID sono uguali." };
  const voci = [];
  for (const t of await tabelle(env)) {
    const sel = t.colonne.map((c, i) => `SUM(CASE WHEN "${c}"=?1 THEN 1 ELSE 0 END) AS v${i}, SUM(CASE WHEN "${c}"=?2 THEN 1 ELSE 0 END) AS n${i}`).join(", ");
    const r = await env.DB.prepare(`SELECT ${sel} FROM "${t.tabella}"`).bind(vecchio, nuovo).first().catch(() => null);
    if (!r) continue;
    t.colonne.forEach((c, i) => { if (r[`v${i}`] > 0) voci.push({ tabella: t.tabella, colonna: c, vecchio: r[`v${i}`], nuovo: r[`n${i}`] || 0 }); });
  }
  return { vecchio, nuovo, voci };
}

/** Sposta davvero. Restituisce le voci con quante righe sono state spostate e quante sono rimaste sul vecchio. */
export async function sposta(env, vecchio, nuovo) {
  const a = await anteprimaSposta(env, vecchio, nuovo);
  if (a.errore) return a;
  const fatte = [];
  for (const v of a.voci) {
    if (UNIONI[v.tabella] && (v.colonna === "discord_id" || v.colonna === "user_id")) for (const sql of UNIONI[v.tabella]) { try { await env.DB.prepare(sql).bind(vecchio, nuovo).run(); } catch (e) { console.error("Unione", v.tabella, e); } }
    const r = await env.DB.prepare(`UPDATE OR IGNORE "${v.tabella}" SET "${v.colonna}"=?2 WHERE "${v.colonna}"=?1`).bind(vecchio, nuovo).run().catch((e) => { console.error("Sposta", v.tabella, e); return null; });
    const resto = await env.DB.prepare(`SELECT COUNT(*) AS n FROM "${v.tabella}" WHERE "${v.colonna}"=?`).bind(vecchio).first().catch(() => ({ n: 0 }));
    fatte.push({ ...v, spostate: r?.meta?.changes ?? 0, rimaste: resto?.n || 0 });
  }
  // fuori dal sito chi ha in mano il vecchio account
  for (const [t, c] of SESSIONI) { try { await env.DB.prepare(`DELETE FROM "${t}" WHERE "${c}"=?`).bind(vecchio).run(); } catch { /* tabella che qui non c'è */ } }
  return { vecchio, nuovo, voci: fatte };
}
