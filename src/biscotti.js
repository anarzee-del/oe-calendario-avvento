// Biscotti di Tullio del calendario (21/12/2026, Altea): non si accreditano più a mano su MEE6,
// vanno da soli nel saldo di Tullio. Ogni notte, dopo l'estrazione, si versa a ognuno la parte nuova:
//  - N biscotti (biscotti_partecipazione) per ogni giorno già estratto in cui ha partecipato senza vincere
//    (il giorno in corso non conta finché non è estratto, così chi vince non riceve anche la consolazione);
//  - i biscotti dei traguardi di lettere raggiunti dalla community.
// biscotti_fatti.versato tiene quanti ne ha già ricevuti; il rif del movimento di Tullio
// (avvento:<anno>:<utente>:<totale>) impedisce di pagare due volte la stessa quota.
// Niente per gli account di prova, gli esclusi e l'edizione di prova. Se un premio viene riestratto e il totale
// di qualcuno scende, i biscotti già versati restano.
import { contaLettere } from "./gioco.js";

export async function contiBiscotti(env, ed) {
  const tappe = JSON.parse(ed.tappe || "[]");
  const lettere = await contaLettere(env, ed.year);
  const bonus = tappe.filter((t) => lettere >= t.s).reduce((s, t) => s + (t.b || 0), 0);
  const { results } = await env.DB.prepare(
    `SELECT u.id, COALESCE(NULLIF(u.pg,''), u.global_name, u.username) AS nome, u.username,
       COUNT(p.giorno) AS partecipazioni,
       SUM(CASE WHEN EXISTS (SELECT 1 FROM estrazioni e WHERE e.edition=p.edition AND e.giorno=p.giorno)
                 AND NOT EXISTS (SELECT 1 FROM vincite v WHERE v.edition=p.edition AND v.giorno=p.giorno AND v.user_id=u.id)
            THEN 1 ELSE 0 END) AS senza_vincita,
       (SELECT versato FROM biscotti_fatti b WHERE b.edition=p.edition AND b.user_id=u.id) AS versato,
       (SELECT fatto_at FROM biscotti_fatti b WHERE b.edition=p.edition AND b.user_id=u.id) AS versato_at
     FROM partecipazioni p JOIN users u ON u.id = p.user_id
     WHERE p.edition=? AND u.tester=0 AND u.escluso=0 GROUP BY u.id ORDER BY nome COLLATE NOCASE`
  ).bind(ed.year).all();
  const lista = results.map((x) => {
    const consolazione = (x.senza_vincita || 0) * (ed.biscotti_partecipazione || 0);
    const totale = consolazione + bonus, versato = x.versato || 0;
    return { ...x, consolazione, bonus, totale, versato, da_versare: Math.max(0, totale - versato) };
  });
  return { lettere, bonus, per_partecipazione: ed.biscotti_partecipazione, collegato: !!env.TULLIO?.accreditaAvvento, prova: !!ed.prova, lista };
}

export async function versaBiscotti(env, ed, chi = "automatico") {
  if (!ed || ed.prova) return { versati: 0, persone: 0, errori: [] };
  if (!env.TULLIO?.accreditaAvvento) return { versati: 0, persone: 0, errori: ["Tullio non è collegato"] };
  const { lista } = await contiBiscotti(env, ed);
  let versati = 0, persone = 0;
  const errori = [];
  for (const x of lista) {
    if (!x.da_versare) continue;
    try {
      const r = await env.TULLIO.accreditaAvvento(x.id, x.nome, x.da_versare, `avvento:${ed.year}:${x.id}:${x.totale}`,
        { edizione: ed.year, giorni: x.senza_vincita, traguardi: x.bonus });
      if (!r?.ok) { errori.push(`${x.nome}: ${r?.motivo || "non riuscito"}`); continue; }
      await env.DB.prepare(
        `INSERT INTO biscotti_fatti(edition,user_id,fatto_at,fatto_da,versato) VALUES(?,?,?,?,?)
         ON CONFLICT(edition,user_id) DO UPDATE SET fatto_at=excluded.fatto_at, fatto_da=excluded.fatto_da, versato=excluded.versato`
      ).bind(ed.year, x.id, Date.now(), chi, x.totale).run();
      if (!r.doppio) { versati += x.da_versare; persone++; }
    } catch (e) { errori.push(`${x.nome}: ${e.message || e}`); }
  }
  return { versati, persone, errori };
}
