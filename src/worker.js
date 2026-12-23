// Calendario dell'Avvento di Our Elysion — worker principale (API)
import { TUTTE } from "./sfida.js";
import { mancanze } from "./mancanze.js";
import { prendiDaSito, mandaAlSito } from "./profilo-comune.js";
import { ensureSchema, currentEdition } from "./db.js";
import { handleAuth, currentUser, getCookie } from "./auth.js";
import { romeNow, editionDays, dayState, weekday, isIsoDate, addDays } from "./time.js";
import { handleDonazioni, assegnazioniPerGiorno, inPalio, isAiutante, donatoriPalio } from "./donazioni.js";
import { handleGioco, estraiArretrati, giorniEstratti, contaLettere, premiEstratti } from "./gioco.js";
import { handleExtra } from "./extra.js";
import { handleAnnunci, giroAnnunci } from "./annunci.js";
import { statoBonus, segnaTraguardo } from "./bonus.js";
import { handleProva } from "./prova.js";
import { handleVideo } from "./video.js";
import { versaBiscotti } from "./biscotti.js";
import { WorkerEntrypoint } from "cloudflare:workers";
import { anteprimaSposta, sposta } from "./sposta-account.js";
import { preparaRegistro, registra, registraApertura, handleRegistro, puliziaRegistro, scrivi } from "./registro.js";

const JSONH = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: JSONH });
const err = (status, messaggio) => json({ errore: messaggio }, status);

const MAX_FULL = 1_500_000; // byte, immagine del capitolo
const MAX_THUMB = 200_000; // byte, francobollo
const FUOCHI = new Set(["sinistra", "centro", "destra"]);

export default {
  // Estrazione automatica: il cron gira alle 22:00 e alle 23:00 UTC, cioè sempre a mezzanotte italiana
  // (ora solare o legale); la funzione estrae tutti i giorni già chiusi e non ancora estratti.
  async scheduled(event, env, ctx) {
    await ensureSchema(env);
    const ed = await currentEdition(env);
    const res = await estraiArretrati(env, ed);
    if (res.length) console.log("Estrazioni eseguite", JSON.stringify(res));
    // rete di sicurezza per il traguardo del capitolo bonus (data: il giorno appena chiuso)
    await segnaTraguardo(env, ed, await contaLettere(env, ed.year), addDays(romeNow().date, -1)).catch((e) => console.error(e));
    // poi gli annunci su Discord (vincitori, busta del giorno, traguardi), se lo staff li ha accesi
    const ann = await giroAnnunci(env, ed).catch((e) => { console.error(e); return []; });
    if (ann.length) console.log("Annunci inviati", ann.join(", "));
    // Biscotti di Tullio della giornata (e dei traguardi) nel saldo dei giocatori (21/12, Altea)
    const bis = await versaBiscotti(env, ed).catch((e) => { console.error(e); return null; });
    if (bis?.persone) await scrivi(env, { chi: "Sito", ruolo: "sistema", azione: `Biscotti versati nel saldo di Tullio: ${bis.versati} a ${bis.persone} persone` }).catch(() => {});
    if (bis?.errori?.length) console.error("Biscotti non versati", JSON.stringify(bis.errori));
    for (const x of res) await scrivi(env, { chi: "Sito", ruolo: "sistema", azione: `Estrazione automatica del ${x.n === 0 ? "capitolo bonus" : "giorno " + x.n}` }).catch(() => {});
    if (ann.length) await scrivi(env, { chi: "Sito", ruolo: "sistema", azione: `Annunci inviati su Discord: ${ann.join(", ")}` }).catch(() => {});
    await puliziaRegistro(env).catch(() => {});
  },

  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      await ensureSchema(env);
      if (url.pathname.startsWith("/api/auth/")) return await handleAuth(req, env, url);

      // Protezione base contro richieste da altri siti sulle operazioni che modificano dati
      if (req.method !== "GET" && req.method !== "HEAD") {
        const origin = req.headers.get("Origin");
        if (origin && origin !== url.origin && env.DEV_LOGIN !== "1") return err(403, "Richiesta non consentita");
      }
      // utente ed edizione in parallelo: ogni richiesta al database costa un viaggio
      const [user, edCorrente] = await Promise.all([currentUser(req, env), currentEdition(env)]);
      let ed = edCorrente;
      // Durante la prova generale lo staff può guardare e modificare l'edizione vera (cookie oe_ed, solo admin)
      const vista = Number(getCookie(req, "oe_ed") || 0);
      if (user?.role === "admin" && vista && vista !== ed.year) {
        const alt = await env.DB.prepare("SELECT * FROM editions WHERE year=?").bind(vista).first();
        if (alt) ed = alt;
      }
      // presenza: si segna l'ultima attività al massimo una volta ogni 2 minuti (poche scritture)
      if (user && Date.now() - (user.last_seen || 0) > 120000) {
        ctx.waitUntil(env.DB.prepare("UPDATE users SET last_seen=? WHERE id=?").bind(Date.now(), user.id).run().catch(() => {}));
      }
      const prep = await preparaRegistro(req, url);
      const res = await route(req, env, url, user, ed, ctx);
      if (prep) ctx.waitUntil(registra(env, prep, user, res).catch((e) => console.error("registro", e)));
      return res;
    } catch (e) {
      console.error(e);
      return err(500, "Errore interno, riprova tra poco");
    }
  },
};

/* ---------- utilità ---------- */

// "Oggi" in ora italiana. Gli admin possono simulare un'altra data per l'anteprima.
function today(url, user, env) {
  const sim = url.searchParams.get("simula");
  if ((user?.role === "admin" || env?.DEV_LOGIN === "1") && isIsoDate(sim)) return sim;
  return romeNow().date;
}

// Data vera (in sviluppo locale si può simulare anche questa, per provare partecipazioni ed estrazioni)
function oggiReale(url, env) {
  const sim = url.searchParams.get("simula");
  return env.DEV_LOGIN === "1" && isIsoDate(sim) ? sim : romeNow().date;
}

function publicEdition(ed) {
  return {
    anno: ed.year, prova: !!ed.prova, inizio: ed.inizio, fine: ed.fine, consegna_da: ed.consegna_da, consegna_a: ed.consegna_a,
    titolo: ed.titolo, sottotitolo: ed.sottotitolo, intro: ed.intro, marchio: ed.marchio || "",
    come_funziona: ed.come_funziona, regolamento: ed.regolamento,
    tappe: JSON.parse(ed.tappe || "[]"),
    donazioni_da: ed.donazioni_da || "", donazioni_fino: ed.donazioni_fino, aiutanti_intro: ed.aiutanti_intro || "", posta_testi: (() => { try { return JSON.parse(ed.posta_testi || "{}"); } catch { return {}; } })(),
    tetto: ed.tetto, biglietti_sfida: ed.biglietti_sfida, biscotti_partecipazione: ed.biscotti_partecipazione,
  };
}

function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id, nome: u.pg || u.global_name || u.username, discord: u.global_name || u.username, username: u.username, ruolo: u.role,
    avatar: u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=64` : null,
    pg: u.pg || "", dc: u.dc || "", mondo: u.mondo || "", tester: !!u.tester, free_trial: u.free_trial == null ? null : !!u.free_trial,
  };
}

async function readJson(req) {
  try { return await req.json(); } catch { return null; }
}

const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/* ---------- router ---------- */

async function route(req, env, url, user, ed, ctx) {
  const p = url.pathname;
  const m = req.method;
  const isAdmin = user?.role === "admin";

  if (p === "/api/stato" && m === "GET") return stato(env, url, user, ed, ctx);

  // Chi è online: chi ha usato il sito negli ultimi 5 minuti (account di prova esclusi).
  // Il numero lo vedono tutti, i nomi solo lo staff.
  // Link d'invito al server Discord, mostrato a chi prova a entrare senza far parte del server
  if (p === "/api/invito" && m === "GET") {
    const r = await env.DB.prepare("SELECT value FROM settings WHERE key='invito_discord'").first();
    return json({ link: r?.value || "" });
  }
  if (p === "/api/admin/invito" && m === "PUT") {
    if (user?.role !== "admin") return err(403, "Area riservata allo staff");
    const b = await readJson(req);
    const link = String(b?.link || "").trim();
    if (link && !/^https:\/\/(discord\.gg|(www\.)?discord\.com\/invite)\/[A-Za-z0-9-]+\/?$/.test(link))
      return err(400, "Il link d'invito deve essere del tipo https://discord.gg/… (copialo da Discord → Invita persone)");
    await env.DB.prepare("INSERT INTO settings(key,value) VALUES('invito_discord',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(link).run();
    return json({ ok: true });
  }
  if (p === "/api/presenza" && m === "GET") {
    const da = Date.now() - 5 * 60000;
    const r = await env.DB.prepare("SELECT COUNT(*) AS c FROM users WHERE last_seen>? AND tester=0").bind(da).first();
    const out = { online: Math.max(r?.c || 0, user && !user.tester ? 1 : 0) };
    if (user?.role === "admin") {
      const { results } = await env.DB.prepare(
        "SELECT COALESCE(NULLIF(pg,''), global_name, username) AS nome, username, last_seen FROM users WHERE last_seen>? AND tester=0 ORDER BY last_seen DESC"
      ).bind(da).all();
      out.chi = results;
    }
    return json(out);
  }

  const vd = await handleVideo(req, env, url, user, ed);
  if (vd) return vd;
  const rg = await handleRegistro(req, env, url, user);
  if (rg) return rg;
  const pv = await handleProva(req, env, url, user, ed, oggiReale(url, env));
  if (pv) return pv;
  const an = await handleAnnunci(req, env, url, user, ed, oggiReale(url, env));
  if (an) return an;
  const dr = await handleDonazioni(req, env, url, user, ed, today(url, user, env));
  if (dr) return dr;
  const gr = await handleGioco(req, env, url, user, ed, user?.role === "admin" ? oggiReale(url, env) : today(url, user, env), oggiReale(url, env));
  if (gr) return gr;
  const xr = await handleExtra(req, env, url, user, ed, user?.role === "admin" ? oggiReale(url, env) : today(url, user, env));
  if (xr) return xr;

  let r;
  if ((r = p.match(/^\/api\/giorno\/(\d{1,2})$/)) && m === "GET") {
    const res = await giorno(env, url, user, ed, Number(r[1]));
    if (user && res.status === 200) ctx?.waitUntil(registraApertura(env, user, Number(r[1])).catch(() => {}));
    return res;
  }
  if ((r = p.match(/^\/api\/img\/(\d{1,2})\/(full|thumb)$/)) && m === "GET") return immagine(env, url, user, ed, Number(r[1]), r[2]);

  if (p === "/api/profilo" && m === "PUT") {
    if (!user) return err(401, "Accedi con Discord");
    const b = await readJson(req);
    // nome come in FFXIV: "Nome Cognome", lettere con apostrofo o trattino, 2-15 caratteri ciascuno
    const pg = str(b?.pg, 40).replace(/\s+/g, " ").split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    const dc = str(b?.dc, 10), mondo = str(b?.mondo, 20);
    if (!pg) return err(400, "Scrivi il nome del personaggio");
    if (!/^[A-Za-z'-]{2,15} [A-Za-z'-]{2,15}$/.test(pg)) return err(400, "Scrivi nome e cognome del personaggio come in gioco, per esempio Altea Skysinger");
    if (!["Light", "Chaos"].includes(dc)) return err(400, "Scegli il data center");
    if (typeof b?.free_trial !== "boolean" && user.free_trial == null) return err(400, "Dicci se giochi con la free trial");
    const ft = typeof b?.free_trial === "boolean" ? (b.free_trial ? 1 : 0) : user.free_trial;
    await env.DB.prepare("UPDATE users SET pg=?, dc=?, mondo=?, free_trial=? WHERE id=?").bind(pg, dc, mondo, ft, user.id).run();
    await mandaAlSito(env, user.id, { pg, dc, mondo, free_trial: ft });
    return json({ ok: true });
  }
  // risposta veloce per chi aveva già il profilo prima della domanda sulla free trial
  if (p === "/api/profilo/free-trial" && m === "PUT") {
    if (!user) return err(401, "Accedi con Discord");
    const b = await readJson(req);
    if (typeof b?.free_trial !== "boolean") return err(400, "Risposta non valida");
    await env.DB.prepare("UPDATE users SET free_trial=? WHERE id=?").bind(b.free_trial ? 1 : 0, user.id).run();
    await mandaAlSito(env, user.id, { free_trial: b.free_trial });
    return json({ ok: true });
  }

  // ----- area staff -----
  if (p.startsWith("/api/admin/")) {
    if (!isAdmin) return err(403, "Area riservata allo staff");

    if (p === "/api/admin/bonus" && m === "PUT") {
      const b = await readJson(req);
      if (!b) return err(400, "Dati non validi");
      if ("modo" in b) await env.DB.prepare("UPDATE editions SET bonus_modo=? WHERE year=?").bind(["fine", "sempre"].includes(b.modo) ? b.modo : "dopo", ed.year).run();
      if ("forzato" in b) {
        await env.DB.prepare("UPDATE editions SET bonus_forzato=? WHERE year=?").bind(b.forzato ? 1 : 0, ed.year).run();
        ed.bonus_forzato = b.forzato ? 1 : 0;
        if (b.forzato) await giroAnnunci(env, ed).catch((e) => console.error(e)); // annuncio su Discord, se acceso
      }
      return json({ ok: true });
    }

    if (p === "/api/admin/mancanze" && m === "GET") return json(await mancanze(env, today(url, user, env)));
    if (p === "/api/admin/giorni" && m === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT edition,n,tipo,etichetta,titolo,testo,fuoco,domanda,risposte,giusta,stato_capitolo,img_ver,video_ver,updated_at,updated_by,lettera,rivela FROM days WHERE edition=? ORDER BY n"
      ).bind(ed.year).all();
      const days = editionDays(ed);
      const premi = await assegnazioniPerGiorno(env, ed.year);
      const row0 = results.find((x) => x.n === 0) || { n: 0 };
      const lettereOra = await contaLettere(env, ed.year);
      return json({
        bonus: { ...row0, n: 0, lettere: lettereOra, ...(statoBonus(ed, today(url, user, env)) || {}) },
        giorni: days.map((d) => {
          const row = results.find((x) => x.n === d.n) || { n: d.n };
          return { ...row, data: d.data, wd: weekday(d.data), risposte: JSON.parse(row.risposte || "[]"), lettera: leggiLettera(row.lettera), rivela: row.rivela ? JSON.parse(row.rivela) : null, in_palio: inPalio(premi.get(d.n)) };
        }),
      });
    }

    if ((r = p.match(/^\/api\/admin\/giorno\/(\d{1,2})$/)) && m === "PUT") {
      const n = Number(r[1]);
      if (n < 0 || n > editionDays(ed).length) return err(404, "Giorno inesistente");
      const b = await readJson(req);
      if (!b) return err(400, "Dati non validi");
      const tipo = n === 0 ? "bonus" : ["sfida", "lettera"].includes(b.tipo) ? b.tipo : "sorteggio";
      const lettera = { apertura: str(b.lettera?.apertura, 120), testo: str(b.lettera?.testo, 8000), firma: str(b.lettera?.firma, 120) };
      if (tipo === "lettera" && b.stato_capitolo === "pronto" && !lettera.testo)
        return err(400, "Per un giorno con la lettera ritrovata serve il testo della lettera");
      const risposte = Array.isArray(b.risposte) ? b.risposte.slice(0, 6).map((x) => str(x, 200)) : [];
      const giusta = b.giusta === TUTTE ? TUTTE : Number.isInteger(b.giusta) && b.giusta >= 0 && b.giusta < risposte.length ? b.giusta : null;
      if (tipo === "sfida" && b.stato_capitolo === "pronto") {
        if (!str(b.domanda, 300) || risposte.filter(Boolean).length < 2 || giusta === null)
          return err(400, "Per un giorno di sfida servono la domanda, almeno due risposte e quella giusta");
      }
      await env.DB.prepare(
        `INSERT INTO days(edition,n,tipo,etichetta,titolo,testo,fuoco,domanda,risposte,giusta,stato_capitolo,updated_at,updated_by,lettera,rivela)
         VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(edition,n) DO UPDATE SET tipo=excluded.tipo, etichetta=excluded.etichetta, titolo=excluded.titolo,
           testo=excluded.testo, fuoco=excluded.fuoco, domanda=excluded.domanda, risposte=excluded.risposte,
           giusta=excluded.giusta, stato_capitolo=excluded.stato_capitolo, lettera=excluded.lettera, rivela=excluded.rivela,
           updated_at=excluded.updated_at, updated_by=excluded.updated_by`
      ).bind(
        ed.year, n, tipo, str(b.etichetta, 24), str(b.titolo, 120), str(b.testo, 20000),
        FUOCHI.has(b.fuoco) ? b.fuoco : "centro",
        str(b.domanda, 300), JSON.stringify(risposte), giusta,
        ["manca", "bozza", "pronto"].includes(b.stato_capitolo) ? b.stato_capitolo : "bozza",
        Date.now(), user.global_name || user.username,
        lettera.apertura || lettera.testo || lettera.firma ? JSON.stringify(lettera) : null,
        tipo === "sfida" && giusta === TUTTE ? JSON.stringify({ testo: str(b.rivela?.testo, 600), subito: b.rivela?.subito !== false }) : null
      ).run();
      return json({ ok: true });
    }

    if ((r = p.match(/^\/api\/admin\/giorno\/(\d{1,2})\/immagine$/))) {
      const n = Number(r[1]);
      if (m === "DELETE") {
        await env.DB.batch([
          env.DB.prepare("DELETE FROM images WHERE edition=? AND n=?").bind(ed.year, n),
          env.DB.prepare("UPDATE days SET img_ver=0 WHERE edition=? AND n=?").bind(ed.year, n),
        ]);
        return json({ ok: true });
      }
      if (m === "PUT") {
        const form = await req.formData().catch(() => null);
        if (!form) return err(400, "Caricamento non valido");
        const full = form.get("full"), thumb = form.get("thumb");
        const ok = (f, max) => f && typeof f.arrayBuffer === "function" && /^image\/(webp|jpeg|png)$/.test(f.type) && f.size > 0 && f.size <= max;
        if (!ok(thumb, MAX_THUMB)) return err(400, "Francobollo non valido");
        if (full && !ok(full, MAX_FULL)) return err(400, "Immagine troppo pesante: massimo 1,5 MB");
        const stmts = [];
        if (full) stmts.push(env.DB.prepare(
          "INSERT INTO images(edition,n,kind,mime,data) VALUES(?,?,?,?,?) ON CONFLICT(edition,n,kind) DO UPDATE SET mime=excluded.mime, data=excluded.data"
        ).bind(ed.year, n, "full", full.type, await full.arrayBuffer()));
        stmts.push(env.DB.prepare(
          "INSERT INTO images(edition,n,kind,mime,data) VALUES(?,?,?,?,?) ON CONFLICT(edition,n,kind) DO UPDATE SET mime=excluded.mime, data=excluded.data"
        ).bind(ed.year, n, "thumb", thumb.type, await thumb.arrayBuffer()));
        stmts.push(env.DB.prepare("UPDATE days SET img_ver=img_ver+1, updated_at=? WHERE edition=? AND n=?").bind(Date.now(), ed.year, n));
        await env.DB.batch(stmts);
        const v = await env.DB.prepare("SELECT img_ver FROM days WHERE edition=? AND n=?").bind(ed.year, n).first();
        return json({ ok: true, img_ver: v?.img_ver || 0 });
      }
    }

    if (p === "/api/admin/edizione" && m === "PUT") {
      const b = await readJson(req);
      if (!b) return err(400, "Dati non validi");
      const dates = ["inizio", "fine", "consegna_da", "consegna_a"];
      for (const k of dates) if (!isIsoDate(b[k])) return err(400, "Controlla le date");
      if (!isIsoDate(b.donazioni_fino)) return err(400, "Controlla la scadenza delle offerte");
      if (b.donazioni_da && !isIsoDate(b.donazioni_da)) return err(400, "Controlla l'apertura della raccolta premi");
      if (b.donazioni_da && b.donazioni_da > b.donazioni_fino) return err(400, "La raccolta premi deve aprirsi prima della scadenza");
      if (b.fine < b.inizio) return err(400, "La fine deve venire dopo l'inizio");
      const count = Math.round((new Date(b.fine) - new Date(b.inizio)) / 86400000) + 1;
      if (count > 31) return err(400, "Il calendario può durare al massimo 31 giorni");
      if (b.consegna_a < b.consegna_da) return err(400, "Controlla le date di consegna");
      const tetto = Math.max(1, Math.min(25, Number(b.tetto) | 0 || ed.tetto || 5));
      const biglietti = Math.max(1, Math.min(10, Number(b.biglietti_sfida) | 0 || ed.biglietti_sfida || 3));
      const biscotti = Math.max(0, Math.min(10000, Number.isFinite(Number(b.biscotti_partecipazione)) ? Number(b.biscotti_partecipazione) | 0 : ed.biscotti_partecipazione));
      const tappe = Array.isArray(b.tappe)
        ? b.tappe.slice(0, 5).map((t) => ({ s: Math.max(1, Math.min(100000, Number(t.s) | 0)), b: Math.max(0, Math.min(100000, Number(t.b) | 0)), ...(t.bonus ? { bonus: true } : {}) }))
          .sort((a, c) => a.s - c.s)
        : [];
      // una sola tappa sblocca il capitolo bonus
      let conBonus = false;
      for (const t of tappe) { if (t.bonus && !conBonus) conBonus = true; else delete t.bonus; }
      const stmts = [env.DB.prepare(
        `UPDATE editions SET inizio=?, fine=?, consegna_da=?, consegna_a=?, titolo=?, sottotitolo=?, marchio=?, intro=?,
         come_funziona=?, regolamento=?, tappe=?, donazioni_da=?, donazioni_fino=?, aiutanti_intro=?,
         tetto=?, biglietti_sfida=?, biscotti_partecipazione=? WHERE year=?`
      ).bind(b.inizio, b.fine, b.consegna_da, b.consegna_a, str(b.titolo, 80), str(b.sottotitolo, 120), str(b.marchio, 40),
        str(b.intro, 600), str(b.come_funziona, 4000), str(b.regolamento, 12000), JSON.stringify(tappe),
        b.donazioni_da || null, b.donazioni_fino, str(b.aiutanti_intro, 3000), tetto, biglietti, biscotti, ed.year)];
      if (b.posta_testi && typeof b.posta_testi === "object") {
        const pt = {};
        for (const k of ["titolo", "testo", "esempio", "prom_titolo", "prom_testo"]) if (str(b.posta_testi[k], 600)) pt[k] = str(b.posta_testi[k], 600);
        // promemoria per chi non ha ancora scritto: dal giorno N del calendario (0 = spento, vuoto = predefinito)
        const pg = String(b.posta_testi.prom_giorno ?? "").trim();
        if (/^\d{1,2}$/.test(pg) && Number(pg) <= 31) pt.prom_giorno = Number(pg);
        stmts.push(env.DB.prepare("UPDATE editions SET posta_testi=? WHERE year=?").bind(JSON.stringify(pt), ed.year));
      }
      for (let n = 1; n <= count; n++) {
        stmts.push(env.DB.prepare("INSERT OR IGNORE INTO days(edition,n,titolo) VALUES(?,?,?)").bind(ed.year, n, `Capitolo ${n}`));
      }
      await env.DB.batch(stmts);
      return json({ ok: true });
    }
  }

  return err(404, "Non trovato");
}

/* ---------- pubblico ---------- */

async function stato(env, url, user, ed, ctx) {
  const oggi = today(url, user, env);
  const reale = oggiReale(url, env);
  // Tutte le letture in un solo viaggio al database
  const q = [
    env.DB.prepare("SELECT n,tipo,etichetta,titolo,fuoco,img_ver,stato_capitolo FROM days WHERE edition=?").bind(ed.year),
    env.DB.prepare("SELECT giorno FROM estrazioni WHERE edition=?").bind(ed.year),
    env.DB.prepare("SELECT COUNT(*) AS c FROM partecipazioni p JOIN users u ON u.id = p.user_id WHERE p.edition=? AND u.tester=0").bind(ed.year),
    env.DB.prepare("SELECT 1 AS x FROM estrazioni LIMIT 1"),
  ];
  if (user) {
    q.push(env.DB.prepare("SELECT giorno FROM partecipazioni WHERE edition=? AND user_id=?").bind(ed.year, user.id));
    q.push(env.DB.prepare("SELECT 1 AS x FROM donazioni WHERE edition=? AND user_id=? AND stato='ricevuta' LIMIT 1").bind(ed.year, user.id));
  }
  const [rDays, rEstr, rLett, rAlbo, rMiei, rAiut] = await env.DB.batch(q);
  const results = rDays.results;
  // Rete di sicurezza: se il cron di mezzanotte non fosse partito, l'estrazione parte alla prima visita
  if (reale > ed.inizio && ctx?.waitUntil) {
    const fatti = new Set(rEstr.results.map((r) => r.giorno));
    if (editionDays(ed).some((d) => d.data < reale && !fatti.has(d.n))) ctx.waitUntil(estraiArretrati(env, ed, reale).then(() => giroAnnunci(env, ed, reale)).catch((e) => console.error(e)));
  }
  const miei = new Set((rMiei?.results || []).map((x) => x.giorno));
  const isAdmin = user?.role === "admin";
  const days = editionDays(ed);
  const prima = oggi < ed.inizio;
  const dopo = oggi > ed.fine;

  // Prima dell'apertura i giocatori vedono solo la pagina d'attesa
  const chiuso = prima && !isAdmin;
  const giorni = chiuso ? [] : days.map((d) => {
    const row = results.find((x) => x.n === d.n) || {};
    const st = dayState(d.data, oggi);
    const visibile = st !== "sigillata" || isAdmin;
    const out = { n: d.n, data: d.data, wd: weekday(d.data), stato: st, tipo: row.tipo || "sorteggio", etichetta: row.etichetta || "", partecipato: miei.has(d.n) };
    if (visibile) {
      out.titolo = row.titolo || "";
      out.fuoco = row.fuoco || "centro";
      if (row.img_ver) out.francobollo = `/api/img/${d.n}/thumb?v=${row.img_ver}`;
      if (isAdmin) out.stato_capitolo = row.stato_capitolo;
    }
    return out;
  });

  // capitolo bonus
  let bonus = null;
  const sb = chiuso ? null : statoBonus(ed, oggi);
  if (sb) {
    const row0 = results.find((x) => x.n === 0) || {};
    bonus = { traguardo: sb.traguardo, modo: sb.modo, raggiunto: sb.raggiunto, apre_il: sb.apre_il, aperto: sb.aperto };
    if (sb.aperto || isAdmin) {
      bonus.titolo = row0.titolo || "";
      if (row0.img_ver) bonus.francobollo = `/api/img/0/thumb?v=${row0.img_ver}`;
      bonus.fuoco = row0.fuoco || "centro";
    }
  }

  // per lo staff: c'è una prova in corso? quale edizione sta guardando?
  let staffEd = null;
  if (isAdmin) {
    const st = await env.DB.batch([
      env.DB.prepare("SELECT value FROM settings WHERE key='edizione_corrente'"),
      env.DB.prepare("SELECT value FROM settings WHERE key='edizione_base'"),
    ]);
    const corrente = Number(st[0].results[0]?.value), base = Number(st[1].results[0]?.value);
    const provaCorrente = corrente >= 9000;
    if (provaCorrente) staffEd = { prova: corrente, vera: base || corrente - 7000, vista: ed.year };
  }

  if (user) await prendiDaSito(env, user); // dati già dati sul sito principale (free trial, personaggio)
  return json({
    staff_ed: staffEd,
    bonus,
    utente: user ? { ...publicUser(user), aiutante: !!rAiut?.results?.length } : null,
    edizione: publicEdition(ed),
    oggi, prima, dopo, chiuso,
    simulata: isAdmin && oggi !== romeNow().date,
    giorni,
    lettere: rLett.results[0]?.c || 0,
    ha_albo: !!rAlbo.results.length,
  });
}

const leggiLettera = (j) => { try { const x = JSON.parse(j || "null"); return x ? { apertura: x.apertura || "", testo: x.testo || "", firma: x.firma || "" } : { apertura: "", testo: "", firma: "" }; } catch { return { apertura: "", testo: "", firma: "" }; } };

async function giorno(env, url, user, ed, n) {
  if (n === 0) return giornoBonus(env, url, user, ed);
  const days = editionDays(ed);
  const d = days[n - 1];
  if (!d) return err(404, "Casella inesistente");
  const isAdmin = user?.role === "admin";
  const oggi = today(url, user, env);
  const st = dayState(d.data, oggi);
  if ((st === "sigillata" || oggi < ed.inizio) && !isAdmin) return err(403, "Questa busta è ancora sigillata");
  const row = await env.DB.prepare(
    "SELECT n,tipo,etichetta,titolo,testo,fuoco,domanda,risposte,giusta,img_ver,lettera,rivela FROM days WHERE edition=? AND n=?"
  ).bind(ed.year, n).first() || { n };
  const out = {
    n, data: d.data, wd: weekday(d.data), stato: st,
    tipo: row.tipo || "sorteggio", etichetta: row.etichetta || "", titolo: row.titolo || "", testo: row.testo || "",
    fuoco: row.fuoco || "centro",
    immagine: row.img_ver ? `/api/img/${n}/full?v=${row.img_ver}` : null,
  };
  const [ass, estratti, mia] = await Promise.all([
    assegnazioniPerGiorno(env, ed.year),
    giorniEstratti(env, ed.year),
    user ? env.DB.prepare("SELECT risposta FROM partecipazioni WHERE edition=? AND giorno=? AND user_id=?").bind(ed.year, n, user.id).first() : null,
  ]);
  out.in_palio = inPalio(ass.get(n));
  out.offerto_da = donatoriPalio(ass.get(n));
  out.estratta = estratti.has(n);
  if (out.estratta) out.premi = await premiEstratti(env, ed.year, n);
  if (user) out.mia = mia ? { partecipato: true, risposta: mia.risposta } : { partecipato: false };
  if (out.tipo === "lettera") out.lettera = leggiLettera(row.lettera);
  if (out.tipo === "sfida") {
    out.domanda = row.domanda || "";
    out.risposte = JSON.parse(row.risposte || "[]");
    // La risposta giusta si rivela solo a casella chiusa (o allo staff)
    // Sfida scherzosa: se lo staff vuole, a ognuno si svela appena ha risposto
    const rivela = row.giusta === TUTTE ? JSON.parse(row.rivela || "{}") : null;
    if (st === "passata" || isAdmin || (rivela && rivela.subito !== false && mia)) {
      out.giusta = row.giusta;
      if (rivela) out.rivela = rivela.testo || "";
    }
  }
  return json(out);
}

async function giornoBonus(env, url, user, ed) {
  const isAdmin = user?.role === "admin";
  const sb = statoBonus(ed, today(url, user, env));
  if (!sb) return err(404, "Quest'anno non c'è un capitolo bonus");
  if (!sb.aperto && !isAdmin) return err(403, `Il capitolo bonus si apre quando la community ritrova ${sb.traguardo} lettere`);
  const row = await env.DB.prepare("SELECT titolo,testo,fuoco,img_ver,video_ver FROM days WHERE edition=? AND n=0").bind(ed.year).first() || {};
  return json({
    n: 0, bonus: true, ...sb, titolo: row.titolo || "Capitolo bonus", testo: row.testo || "",
    immagine: row.img_ver ? `/api/img/0/full?v=${row.img_ver}` : null,
    video: row.video_ver ? `/api/video/0?v=${row.video_ver}` : null,
  });
}

async function immagine(env, url, user, ed, n, kind) {
  const isAdmin = user?.role === "admin";
  let aperta;
  if (n === 0) aperta = !!statoBonus(ed, romeNow().date)?.aperto;
  else {
    const d = editionDays(ed)[n - 1];
    if (!d) return new Response("Not found", { status: 404 });
    aperta = romeNow().date >= d.data;
  }
  if (!aperta && !isAdmin) return new Response("Forbidden", { status: 403 });
  // Copia in cache vicino al giocatore: il database si legge una volta sola per versione dell'immagine.
  // Il permesso è già stato controllato sopra, quindi la cache non scavalca il blocco delle buste future.
  const ver = url.searchParams.get("v") || "0";
  const chiave = new Request(`https://cache.oe-avvento/img/${ed.year}/${n}/${kind}/${ver}`);
  const cache = caches.default;
  let res = await cache.match(chiave);
  if (!res) {
    const img = await env.DB.prepare("SELECT mime,data FROM images WHERE edition=? AND n=? AND kind=?").bind(ed.year, n, kind).first();
    if (!img) return new Response("Not found", { status: 404 });
    res = new Response(img.data instanceof ArrayBuffer ? img.data : new Uint8Array(img.data), {
      headers: { "Content-Type": img.mime, "Cache-Control": "public, max-age=31536000, immutable" },
    });
    await cache.put(chiave, res.clone());
  }
  // Le immagini delle buste già aperte si possono tenere nel browser; quelle future (anteprima staff) no
  return new Response(res.body, {
    headers: { "Content-Type": res.headers.get("Content-Type"), "Cache-Control": aperta ? "public, max-age=604800, immutable" : "private, no-store" },
  });
}

// (22/12, Altea) collegamento interno dal sito (console → Conti di Tullio → "Sposta su un nuovo account"):
// solo i worker collegati possono chiamarlo, non è raggiungibile da internet
export class Interno extends WorkerEntrypoint {
  async anteprimaSposta(vecchio, nuovo) { return anteprimaSposta(this.env, vecchio, nuovo); }
  async sposta(vecchio, nuovo) { return sposta(this.env, vecchio, nuovo); }
}
