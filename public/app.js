// Calendario dell'Avvento di Our Elysion — interfaccia
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const GG = ["Dom", "Lun", "Mar", "Mer", "Gio", "Ven", "Sab"];
const GG_LUNGO = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
const MONDI = {
  Light: ["Alpha", "Lich", "Odin", "Phoenix", "Raiden", "Shiva", "Twintania", "Zodiark"],
  Chaos: ["Cerberus", "Louisoix", "Moogle", "Omega", "Phantom", "Ragnarok", "Sagittarius", "Spriggan"],
};
const FP = { sinistra: "0%", centro: "50%", destra: "100%" };
const ICO = {
  fiocco: '<svg viewBox="0 0 24 24" fill="none" stroke="#2A1A05" stroke-width="2.2" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10"/></svg>',
  spunta: '<svg viewBox="0 0 24 24" width="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  lucchetto: '<svg class="lucchetto" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  dono: '<svg viewBox="0 0 24 24" width="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="9" width="18" height="12" rx="1"/><path d="M3 13h18M12 9v12M12 9c-2-4-6-4-6-1.5S9 9 12 9c3 0 6-.5 6-1.5S14 5 12 9Z"/></svg>',
  discord: '<svg viewBox="0 0 24 24" width="18" fill="currentColor" aria-hidden="true"><path d="M19.6 5.3A16.6 16.6 0 0 0 15.5 4l-.5 1a15.3 15.3 0 0 0-6 0L8.5 4a16.6 16.6 0 0 0-4.1 1.3C1.8 9.2 1.1 13 1.4 16.7a16.8 16.8 0 0 0 5 2.5l1.1-1.7a10.8 10.8 0 0 1-1.7-.8l.4-.3a11.9 11.9 0 0 0 10.2 0l.4.3c-.5.3-1.1.6-1.7.8l1.1 1.7a16.7 16.7 0 0 0 5-2.5c.4-4.3-.7-8.1-3-11.4ZM8.7 14.5c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z"/></svg>',
};
// nome dell'edizione da mostrare: "Edizione 2026" oppure "Prova generale"
const nomeEd = (ed) => (ed?.prova || ed?.anno >= 9000 ? "Prova generale" : `Edizione ${ed?.anno ?? ""}`);
// raccolta premi della community aperta oggi? (stessa regola del server: mai nei giorni di gioco)
const raccoltaAperta = () => {
  const ed = S.dati.edizione, oggi = S.dati.oggi;
  return oggi >= (ed.donazioni_da || "") && oggi <= (ed.donazioni_fino || "9999") && oggi < ed.inizio;
};
const SEGNO = (cls = "") => `<svg class="segno ${cls}" viewBox="0 0 64 64" role="img" aria-label="Aiutante di Tullio"><title>Aiutante di Tullio</title><use href="#segno-aiutante"/></svg>`;
const NOTA_LOGIN = `<p class="aiuto nota-login">Si apre il sito ufficiale discord.com: noi non vediamo mai la tua password. <a href="/info.html">Come funziona</a></p>`;
const ACCESSO = {
  server: "Per entrare devi far parte del server Discord di Our Elysion.",
  annullato: "Accesso annullato. Puoi riprovare quando vuoi.",
  scaduto: "L'accesso ha impiegato troppo tempo. Riprova.",
  dono: '<svg viewBox="0 0 24 24" width="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="9" width="18" height="12" rx="1"/><path d="M3 13h18M12 9v12M12 9c-2-4-6-4-6-1.5S9 9 12 9c3 0 6-.5 6-1.5S14 5 12 9Z"/></svg>',
  discord: "Discord non ha risposto. Riprova tra poco.",
  configurazione: "Il login non è ancora configurato: avvisa lo staff.",
};

const S = { dati: null, vista: "calendario", giorno: null, staffSez: "giorni", staffGiorno: null, adminGiorni: null };

/* ---------- utilità ---------- */
function sim() { try { return sessionStorage.getItem("oe_sim") || ""; } catch { return ""; } }
function setSim(v) { try { v ? sessionStorage.setItem("oe_sim", v) : sessionStorage.removeItem("oe_sim"); } catch {} }
function conSim(path) {
  const s = sim();
  if (!s || S.dati?.utente?.ruolo !== "admin") return path;
  return path + (path.includes("?") ? "&" : "?") + "simula=" + s;
}
async function api(path, opts = {}) {
  const res = await fetch(path, { credentials: "same-origin", ...opts });
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) throw new Error(data?.errore || "Qualcosa è andato storto, riprova");
  return data;
}
const putJson = (path, body) => api(path, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
let toastT;
// L'avviso resta più a lungo se il testo è lungo (circa il tempo per leggerlo); toccandolo si chiude
function toast(t) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (el.hidden = true), Math.min(10000, Math.max(4500, String(t).length * 80))); }
document.addEventListener("click", (e) => { if (e.target.closest("#toast")) { $("#toast").hidden = true; clearTimeout(toastT); } });
const msgPartecipa = (base, r) => S.dati.utente?.free_trial
  ? `${base.replace(/sei in gara!?/i, "fatto!").replace("Sei in gara!", "Fatto!")} Hai ritrovato una lettera: la community ne ha trovate ${r.lettere}. Ricevi i Biscotti di Tullio.`
  : S.dati.utente?.tester
  ? `${base} Con l'account di prova la tua lettera non conta per la community.`
  : `${base} Hai ritrovato una lettera: la community ne ha trovate ${r.lettere}.`;
// il primo del mese si scrive con l'ordinale: "1° dicembre"
const primo = (t) => t.replace(/^1 /, "1° ");
const dataLunga = (iso) => primo(new Date(iso + "T12:00:00Z").toLocaleDateString("it-IT", { day: "numeric", month: "long", timeZone: "UTC" }));
// "(ma non prima del 26 dicembre)" quando il capitolo bonus si apre a fine calendario
const nonPrima = (b) => { if (!["fine", "sempre"].includes(b?.modo) || !S.dati?.edizione?.fine) return ""; const d = new Date(S.dati.edizione.fine + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return ` (ma non prima del ${dataLunga(d.toISOString().slice(0, 10))})`; };
const tappaBonusC = (tappe) => tappe.find((t) => t.bonus) || tappe[tappe.length - 1];
const dataBreve = (iso) => primo(new Date(iso + "T12:00:00Z").toLocaleDateString("it-IT", { day: "numeric", month: "short", timeZone: "UTC" }));
const giorniTra = (a, b) => Math.round((new Date(b + "T12:00:00Z") - new Date(a + "T12:00:00Z")) / 86400000);
const addGiorni = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const paragrafi = (t) => String(t || "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
// dentro un paragrafo, un semplice "a capo" resta un a capo (utile per lettere, dialoghi, poesie)
// Gli indirizzi scritti nei testi (https://…, www.…, discord.gg/…) diventano link cliccabili
const escLink = (t) => esc(t).replace(/\b((?:https?:\/\/|www\.|discord\.gg\/)[^\s<]+?)(?=[.,;:!?)\]]*(?:\s|$|<))/gi, (m) =>
  `<a href="${/^https?:/i.test(m) ? m : "https://" + m}" target="_blank" rel="noopener">${m}</a>`);
const escBr = (t) => escLink(t).replace(/\s*\n\s*/g, "<br>");
const admin = () => S.dati?.utente?.ruolo === "admin";
const connesso = () => !!S.dati?.utente;

/* ---------- caricamento ---------- */
async function carica() {
  S.dati = await api(conSim("/api/stato"));
  renderTesta();
  render();
  // appena entrati senza personaggio: porta la scheda del profilo in vista, sotto la testata
  const u = S.dati.utente;
  if (!S.scorsoProfilo && S.vista === "profilo" && u && !u.pg && u.ruolo !== "admin") {
    S.scorsoProfilo = true;
    requestAnimationFrame(() => window.scrollTo({ top: Math.max(0, $(".testata").offsetHeight - 10), behavior: "smooth" }));
  }
}

/* ---------- testata ---------- */
function renderTesta() {
  document.body.classList.toggle("vista-albo", S.vista === "albo"); // l'albo è una pagina di notte
  const d = S.dati, ed = d.edizione;
  $("#brand-anno").textContent = ed.marchio || "Avvento " + ed.anno;
  $("#sottotitolo").textContent = ed.sottotitolo || "";
  $("#titolo").textContent = ed.titolo || "Calendario dell'Avvento";
  $("#intro").textContent = ed.intro || "";
  $("#footer-consegne").textContent = `Le consegne dei premi avvengono in gioco dal ${dataLunga(ed.consegna_da)} al ${dataLunga(ed.consegna_a)}.`;
  document.title = (ed.titolo ? ed.titolo + " · " : "") + "Avvento Our Elysion";

  const voci = [["calendario", "Calendario"], ["aiutanti", "Aiutanti"]];
  voci.push(["albo", "Albo"]);
  voci.push(["regolamento", "Regolamento"]);
  if (connesso()) voci.push(["profilo", "Il mio profilo"]);
  if (admin()) voci.push(["staff", "Area staff"]);
  const attiva = S.vista === "casella" ? "calendario" : S.vista;
  $("#menu").innerHTML = voci.map(([k, t]) => `<a href="#${k}" ${attiva === k ? 'aria-current="page"' : ""}>${t}</a>`).join("");

  const u = d.utente;
  const bp = $("#banner-prova");
  const se = d.staff_ed; // solo per lo staff, quando c'è una prova in corso
  const suVera = se && se.vista !== se.prova;
  bp.hidden = !d.edizione?.prova && !suVera;
  bp.innerHTML = suVera
    ? `<div class="banner-prova vera"><b>Calendario vero</b><span>Lo vedete solo voi dello staff: per i giocatori è in corso la prova generale. Qui potete scrivere capitoli, caricare immagini e abbinare premi del calendario di dicembre.</span><button class="btn piccolo" data-act="vista-ed" data-v="">Torna alla prova</button></div>`
    : d.edizione?.prova ? `<div class="banner-prova"><b>Prova generale</b><span>Questo è un calendario di prova (${dataBreve(d.edizione.inizio)} – ${dataBreve(d.edizione.fine)}): buste, premi, vincite e lettere sono finti e verranno cancellati alla fine. Il calendario vero si apre il 1° dicembre.</span>${se ? `<button class="btn piccolo sec" data-act="vista-ed" data-v="${se.vera}">Staff: vai al calendario vero</button>` : ""}</div>` : "";
  const pm = $("#promemoria");
  const manca = u && !u.pg && u.ruolo !== "admin";
  if (!u && S.invito != null) {
    pm.hidden = false;
    const link = S.invito;
    pm.innerHTML = `<div class="promemoria"><span class="pm-icona" aria-hidden="true">!</span>
    <p><b>Per partecipare devi far parte del server Discord di Our Elysion.</b> ${link ? "Entra nel server con il pulsante qui sotto, poi torna qui e premi di nuovo «Entra con Discord»." : "Chiedi il link d'invito a chi ti ha parlato del calendario, poi torna qui e premi di nuovo «Entra con Discord»."}</p>
    <div class="fila">${link ? `<a class="btn" href="${esc(link)}" target="_blank" rel="noopener">Entra nel server Discord</a>` : ""}<a class="btn sec" href="/api/auth/login">Entra con Discord</a></div></div>`;
  } else if (u?.tester) {
    pm.hidden = false;
    pm.innerHTML = `<div class="promemoria prova"><span class="pm-icona" aria-hidden="true">i</span><p><b>Account di prova.</b> Puoi partecipare a tutte le buste per controllare che il sito funzioni, ma non vinci premi, non ricevi Biscotti, non conti nelle lettere della community e i tuoi messaggi a Tullio non vanno sull'albero.</p></div>`;
  } else if (u && u.pg && u.free_trial === null && u.ruolo !== "admin") {
    pm.hidden = false;
    pm.innerHTML = `<div class="promemoria"><span class="pm-icona" aria-hidden="true">?</span>
      <p><b>Una domanda veloce: giochi con la free trial?</b> Con la free trial non si possono ricevere oggetti in gioco, quindi partecipi per i Biscotti di Tullio e le lettere della community, ma non all'estrazione dei premi.</p>
      <div class="fila"><button class="btn" data-act="rispondi-ft" data-v="0">No, account completo</button><button class="btn sec" data-act="rispondi-ft" data-v="1">Sì, free trial</button></div></div>`;
  } else {
  pm.hidden = !manca || S.vista === "profilo";
  pm.innerHTML = manca ? `<div class="promemoria"><span class="pm-icona" aria-hidden="true">!</span>
    <p><b>Ultimo passo: dicci chi sei in gioco.</b> Indica il nome del tuo personaggio e il mondo: servono per consegnarti i premi, e sul sito comparirà il nome del personaggio al posto di quello di Discord. Senza, non puoi partecipare alle buste.</p>
    <a class="btn grande" href="#profilo">Completa il profilo</a></div>` : "";
  }
  $("#utente").innerHTML = pillOnline() + (u
    ? `<span class="avatar" aria-hidden="true">${u.avatar ? `<img src="${esc(u.avatar)}" alt="">` : esc(u.nome[0] || "?")}</span><span>${esc(u.nome)}${u.aiutante ? SEGNO() : ""}${u.ruolo === "admin" ? " · staff" : ""}</span><button class="esci" data-act="esci">Esci</button>`
    : `<a class="btn-discord" href="/api/auth/login">Entra con Discord</a>`);

  // contatore della community
  const c = $("#contatore");
  if (d.chiuso || !ed.tappe?.length) { c.hidden = true; }
  else {
    // la barra è divisa in parti uguali, una per tappa, così le tacche cadono sotto le scritte dei traguardi
    const tappe = ed.tappe, max = tappe[tappe.length - 1].s, nt = tappe.length;
    const k = tappe.findIndex((t) => d.lettere < t.s);
    const pct = k < 0 ? 100 : ((k + (d.lettere - (k ? tappe[k - 1].s : 0)) / (tappe[k].s - (k ? tappe[k - 1].s : 0))) / nt) * 100;
    c.hidden = false;
    c.innerHTML = `<div class="riga"><span>Lettere ritrovate dalla community</span><b class="num">${d.lettere.toLocaleString("it-IT")} / ${max.toLocaleString("it-IT")}</b></div>
      <div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${d.lettere}" aria-label="Lettere ritrovate"><i style="width:${pct}%"></i>${tappe.slice(0, -1).map((t, i) => `<span class="tacca" style="left:${((i + 1) / nt) * 100}%"></span>`).join("")}</div>
      <div class="tappe" style="grid-template-columns:repeat(${tappe.length},minmax(0,1fr))">${tappe.map((t) => `<div class="tappa ${d.lettere >= t.s ? "ok" : ""}"><b>${t.s} lettere</b><span>+${t.b} Biscotti ai partecipanti${t === tappaBonusC(tappe) ? " e capitolo bonus" : ""}</span></div>`).join("")}</div>`;
  }

  // barra anteprima staff
  const bar = $("#barra-staff");
  bar.hidden = !admin();
  if (admin()) {
    $("#sim-data").value = sim() || d.oggi;
    $("#sim-nota").textContent = d.simulata ? "Stai vedendo una data simulata: i giocatori vedono il sito di oggi." : (d.prima ? "I giocatori ora vedono solo la pagina d'attesa." : "");
  }
}

/* ---------- capitolo bonus ---------- */
function bustaBonus() {
  const b = S.dati.bonus;
  if (!b) return "";
  const fb = b.francobollo;
  let nota;
  if (b.aperto) nota = b.titolo && b.titolo !== "Capitolo bonus" ? esc(b.titolo) : "Aperto! Tullio ha una storia in più per tutti.";
  else if (b.raggiunto) nota = `Traguardo raggiunto! Si apre ${giorniTra(S.dati.oggi, b.apre_il) <= 1 ? "a mezzanotte" : "il " + dataLunga(b.apre_il) + " a mezzanotte"}.`;
  else nota = `Si apre quando la community ritrova ${b.traguardo} lettere${nonPrima(b)}. Ora siamo a ${S.dati.lettere}.`;
  return `<a class="bonus-busta ${b.aperto ? "aperta" : "sigillata"}" href="#bonus" aria-label="Capitolo bonus: ${esc(nota)}">
    <span class="bb-nastro">Capitolo bonus</span>
    ${fb ? `<span class="fb" aria-hidden="true"><span class="fb-in" style="display:block"><img src="${esc(fb)}" alt="" loading="lazy" style="object-position:${FP[b.fuoco] || "50%"} 50%"></span></span>` : ""}
    <span class="bb-testo"><b>${b.aperto ? "Una lettera in più" : "Una lettera speciale"}</b><span>${nota}</span></span>
    ${b.aperto ? "" : ICO.lucchetto}
  </a>`;
}

async function vBonus() {
  const v = $("#vista");
  v.innerHTML = `<p class="caricamento">Apro la busta…</p>`;
  let g;
  const torna = `<a class="indietro" href="#calendario">← Torna al calendario</a>`;
  try { g = await api(conSim("/api/giorno/0")); }
  catch (e) {
    const b = S.dati.bonus;
    v.innerHTML = `${torna}<div class="pannello sigillata-box"><span class="label">Capitolo bonus</span>
      <h2>Questa lettera è ancora sigillata</h2><p style="color:var(--muted)">${b?.raggiunto ? `La community ha raggiunto il traguardo: si apre il ${dataLunga(b.apre_il)} a mezzanotte.` : `Si apre quando la community ritrova ${b?.traguardo || ""} lettere${nonPrima(b)}. Ogni partecipazione è una lettera: ora siamo a ${S.dati.lettere}.`}</p></div>`;
    return;
  }
  if (S.vista !== "bonus") return;
  const testo = paragrafi(g.testo);
  const anteprima = !g.aperto ? `<div class="avviso"><span class="stato warn">Anteprima staff</span><p>Il capitolo bonus è ancora sigillato per i giocatori${g.raggiunto ? `: si apre il ${dataLunga(g.apre_il)}` : ""}. Lo vedi solo tu.</p></div>` : "";
  v.innerHTML = `${torna}${anteprima}
  <article class="capitolo" style="max-width:72ch">
    <span class="label">Capitolo bonus · ${g.traguardo} lettere ritrovate</span>
    <h2>${esc(g.titolo)}</h2>
    ${g.video ? `<video class="illustrazione video-bonus" controls playsinline preload="metadata" ${g.immagine ? `poster="${esc(g.immagine)}"` : ""} src="${esc(g.video)}">Il tuo browser non riesce a mostrare il video.</video>`
      : g.immagine ? `<img class="illustrazione intera" src="${esc(g.immagine)}" alt="Immagine del capitolo bonus">` : ""}
    <div class="storia">${testo.length ? testo.map((p) => `<p>${escBr(p)}</p>`).join("") : `<p class="vuoto">Il testo del capitolo bonus non è ancora stato scritto.</p>`}</div>
  </article>`;
}

/* ---------- busta ---------- */
function busta(g) {
  const st = g.stato;
  const fb = st !== "sigillata" && g.francobollo ? g.francobollo : (admin() && g.francobollo ? g.francobollo : null);
  const part = connesso() && g.partecipato && st !== "sigillata";
  const cls = ["busta", st === "oggi" ? "oggi" : st === "passata" ? "aperta" : "sigillata", g.n === S.dati.giorni.length ? "natale" : "", fb ? "con-fb" : ""].join(" ");
  let nota = "";
  if (st === "sigillata") { const k = giorniTra(S.dati.oggi, g.data); nota = k === 1 ? "domani" : `tra ${k} giorni`; }
  const lab = `Casella ${g.n}, ${GG_LUNGO[g.wd]} ${dataLunga(g.data)}${g.etichetta ? ", " + g.etichetta : ""}${g.tipo === "sfida" ? ", giorno di sfida" : g.tipo === "lettera" ? ", lettera ritrovata" : ""}, ${st === "oggi" ? "aperta oggi" : st === "passata" ? "già aperta" : "ancora sigillata"}${part ? ", hai partecipato" : ""}`;
  return `<a class="${cls}" href="#casella-${g.n}" aria-label="${esc(lab)}">
    <svg class="forma" viewBox="0 0 100 75" preserveAspectRatio="none" aria-hidden="true">
      ${st === "passata" ? '<rect class="foglio" x="14" y="6" width="72" height="40" rx="1"/>' : ""}
      <path class="piega" d="M0 75 L42 38 M100 75 L58 38"/>
      <path class="lembo" d="M0 0 L50 42 L100 0 Z"/>
    </svg>
    ${g.tipo === "sfida" ? `<span class="nastro">${esc(g.etichetta || "Sfida")}</span>` : g.tipo === "lettera" ? `<span class="nastro cera">${esc(g.etichetta || "Lettera")}</span>` : ""}
    ${fb ? `<span class="fb" aria-hidden="true"><span class="fb-in" style="display:block"><img src="${esc(fb)}" alt="" loading="lazy"></span></span>` : ""}
    <span class="gg">${GG[g.wd]}</span>
    ${st === "oggi" && !part ? `<span class="sigillo" aria-hidden="true">${ICO.fiocco}</span>` : ""}
    <span class="n num">${g.n}</span>
    ${part ? `<span class="spunta" aria-hidden="true">${ICO.spunta}</span>` : ""}
    ${st === "sigillata" ? ICO.lucchetto + `<span class="nota" style="right:calc(7% + 20px)">${nota}</span>` : ""}
  </a>`;
}

/* ---------- viste ---------- */
function vAttesa() {
  const ed = S.dati.edizione, k = giorniTra(S.dati.oggi, ed.inizio);
  return `<div class="attesa">
    <span class="label">${nomeEd(ed)}</span>
    <h2>Il calendario si apre il ${dataLunga(ed.inizio)} a mezzanotte</h2>
    <div class="conto"><div><b>${k}</b><span>${k === 1 ? "giorno" : "giorni"} all'apertura</span></div><div><b>${S.dati.giorni.length || giorniTra(ed.inizio, ed.fine) + 1}</b><span>buste da aprire</span></div></div>
    ${(() => {
      const u = S.dati.utente;
      if (!u) return `<p>Per partecipare servirà accedere con il tuo account Discord del server Our Elysion.</p><a class="btn-discord" href="/api/auth/login">Entra con Discord</a>`;
      if (!u.pg && u.ruolo !== "admin") return `<p>Ci sei! Intanto completa il tuo profilo: indica il personaggio a cui consegnare gli eventuali premi.</p><a class="btn" href="#profilo">Completa il profilo</a>`;
      return `<p>Ci sei, <b>${esc(u.nome)}</b>! Il tuo profilo è pronto: ci vediamo il ${dataLunga(ed.inizio)} per aprire la prima busta. ${raccoltaAperta() ? `Intanto puoi offrire un premio come aiutante di Tullio.</p><a class="btn sec" href="#aiutanti">Gli aiutanti di Tullio</a>` : "</p>"}`;
    })()}
    ${connesso() ? "" : NOTA_LOGIN}
  </div>
  <div class="sotto">${pannelloCome()}</div>`;
}

function pannelloCome() {
  const passi = paragrafi(S.dati.edizione.come_funziona);
  return `<section class="pannello" aria-labelledby="h-come"><h3 id="h-come">Come funziona</h3>
    <ol class="passi">${passi.map((p, i) => `<li><span class="k">${i + 1}</span><span>${esc(p)}</span></li>`).join("")}</ol>
    <p style="margin-top:14px"><a href="#regolamento">Leggi il regolamento completo</a></p></section>`;
}

function vCalendario() {
  const d = S.dati;
  if (d.chiuso) return vAttesa();
  let avviso = "";
  if (d.prima) avviso = `<div class="avviso"><span class="stato">Anteprima</span><p><b>Il calendario non è ancora aperto.</b> Lo vedete solo voi dello staff; i giocatori vedono la pagina d'attesa fino al ${dataLunga(d.edizione.inizio)}.</p></div>`;
  else if (d.dopo) avviso = `<div class="avviso"><span class="stato ok">Concluso</span><p><b>Grazie a tutti!</b> Il calendario è chiuso. Le consegne in gioco sono aperte fino al ${dataLunga(d.edizione.consegna_a)}.</p></div>`;
  else if (!connesso()) avviso = `<div class="avviso"><span class="stato acc">Oggi</span><p><b>La busta del ${dataLunga(d.oggi)} è aperta.</b> Per partecipare accedi con il tuo account Discord del server Our Elysion.</p></div>`;
  const mese = new Date(d.edizione.inizio + "T12:00:00Z").toLocaleDateString("it-IT", { month: "long", year: "numeric", timeZone: "UTC" });
  return `${avviso}
  <div class="cal-head"><h2 style="text-transform:capitalize">${esc(mese)}</h2>
    <div class="legenda"><span><i class="dot" style="background:var(--accent)"></i>Oggi</span><span><i class="dot" style="background:var(--primary)"></i>Giorno di sfida</span>${S.dati.giorni.some((x) => x.tipo === "lettera") ? `<span><i class="dot" style="background:var(--cera)"></i>Lettera ritrovata</span>` : ""}${connesso() ? `<span><i class="dot" style="background:var(--ok)"></i>Hai partecipato</span>` : ""}</div></div>
  <div class="griglia">${d.giorni.map(busta).join("")}</div>
  ${bustaBonus()}
  <div class="sotto">${pannelloCome()}
    <section class="pannello" id="box-messaggi"><h3>Un messaggio per la community</h3><p class="sub">Caricamento…</p></section>
  </div>`;
}

async function vCasella(n) {
  const v = $("#vista");
  v.innerHTML = `<p class="caricamento">Apro la busta…</p>`;
  let g;
  try { g = await api(conSim(`/api/giorno/${n}`)); }
  catch (e) {
    const info = S.dati.giorni.find((x) => x.n === n);
    v.innerHTML = `<a class="indietro" href="#calendario">← Torna al calendario</a>
      <div class="pannello sigillata-box"><span class="label">Casella ${n}${info ? " · " + GG_LUNGO[info.wd] + " " + dataLunga(info.data) : ""}</span>
      <h2>Questa busta è ancora sigillata</h2><p style="color:var(--muted)">${info ? `Si apre ${giorniTra(S.dati.oggi, info.data) === 1 ? "domani" : "tra " + giorniTra(S.dati.oggi, info.data) + " giorni"} a mezzanotte.` : esc(e.message)}</p></div>`;
    return;
  }
  if (S.vista !== "casella" || S.giorno !== n) return;
  S.casella = g;
  const testo = paragrafi(g.testo);
  const anteprima = g.stato === "sigillata" ? `<div class="avviso"><span class="stato warn">Anteprima staff</span><p>Questa busta è ancora sigillata per i giocatori: la vedi solo tu.</p></div>` : "";
  v.innerHTML = `<a class="indietro" href="#calendario">← Torna al calendario</a>${anteprima}
  <div class="casella">
    <article class="capitolo">
      <span class="label">Capitolo ${g.n} · ${GG_LUNGO[g.wd]} ${dataLunga(g.data)}${g.etichetta ? " · " + esc(g.etichetta) : ""}</span>
      <h2>${esc(g.titolo || "Capitolo " + g.n)}</h2>
      ${g.immagine ? `<img class="illustrazione" src="${esc(g.immagine)}" alt="Immagine del capitolo ${g.n}">` : ""}
      <div class="storia">${testo.length ? testo.map((p) => `<p>${escBr(p)}</p>`).join("") : g.tipo === "lettera" ? "" : `<p class="vuoto">Il testo di questo capitolo non è ancora stato scritto.</p>`}</div>
      ${g.tipo === "lettera" ? bloccoLettera(g) : ""}
    </article>
    <aside class="azione">${pannelloGioco(g)}</aside>
  </div>
  ${puoPartecipare(g) ? `<div class="barra-partecipa" id="barra-partecipa"><button class="btn grande" data-act="vai-azione">${g.tipo === "sfida" ? "Rispondi alla sfida" : g.tipo === "lettera" ? "Sigilla la lettera" : "Partecipa all'estrazione"}</button></div>` : ""}`;
  osservaBarra();
}

// Giorno "lettera ritrovata": la lettera si legge aperta e si chiude con il sigillo di ceralacca per partecipare
// Il sigillo porta le iniziali del personaggio di chi chiude la lettera (es. "Altea Skysinger" → AS); senza nome, un fiocco
const inizialiPg = (nome) => String(nome || "").trim().split(/\s+/).map((w) => w.replace(/^[^\p{L}]+/u, "")[0] || "").join("").slice(0, 2).toUpperCase();
function SIGILLO(ini = inizialiPg(S.dati.utente?.pg)) {
  return `<svg class="cera-svg" viewBox="0 0 64 64" aria-hidden="true"><path class="cera-bordo" d="M32 3c5 0 7 3 11 4s8 0 10 4 0 7 2 11 5 6 5 10-3 7-5 11 0 8-2 11-6 3-10 4-6 3-11 3-7-3-11-3-8 0-10-4-0-7-2-11-5-6-5-11 3-6 5-10 0-8 2-11 6-3 10-4 6-4 11-4z"/><circle class="cera-anello" cx="32" cy="32" r="19"/>${ini
    ? `<text class="cera-ini" x="32" y="33" text-anchor="middle" dominant-baseline="central" font-size="${ini.length > 1 ? 17 : 22}">${esc(ini)}</text>`
    : `<path class="cera-segno" d="M32 20v24M21.6 26l20.8 12M21.6 38l20.8-12"/>`}</svg>`;
}
// Suoni (fatti dal browser, nessun file): carta che si piega, carta che scivola, lembo, timbro di ceralacca
const suoniAttivi = () => { try { return localStorage.getItem("oe_suoni") !== "no"; } catch { return true; } };
function suono(ctx, tipo, t0 = 0) {
  if (!ctx) return;
  const ora = ctx.currentTime + t0;
  const rumore = (dur) => { const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(); s.buffer = b; return s; };
  const filtro = (type, f, q = 1) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
  if (tipo === "piega") return fruscio(ctx, ora);
  if (tipo === "scivola" || tipo === "lembo") {
    const dur = tipo === "scivola" ? 0.5 : 0.22;
    const src = rumore(dur), f = filtro("bandpass", tipo === "scivola" ? 1300 : 1800, 0.9), g = ctx.createGain();
    const vol = tipo === "scivola" ? 0.28 : 0.3;
    g.gain.setValueAtTime(0, ora); g.gain.linearRampToValueAtTime(vol, ora + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.001, ora + dur);
    src.connect(f).connect(g).connect(ctx.destination); src.start(ora); src.stop(ora + dur);
  }
  if (tipo === "timbro") { // colpo sordo + piccolo schiocco
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(140, ora); o.frequency.exponentialRampToValueAtTime(45, ora + 0.18);
    g.gain.setValueAtTime(0.9, ora); g.gain.exponentialRampToValueAtTime(0.001, ora + 0.25);
    o.connect(g).connect(ctx.destination); o.start(ora); o.stop(ora + 0.26);
    const c = rumore(0.04), fc = filtro("highpass", 2500), gc = ctx.createGain();
    gc.gain.setValueAtTime(0.35, ora); gc.gain.exponentialRampToValueAtTime(0.001, ora + 0.04);
    c.connect(fc).connect(gc).connect(ctx.destination); c.start(ora); c.stop(ora + 0.05);
  }
}

// Il fruscio della carta che si piega (scelto da Altea: "carta spessa", volume ridotto)
function fruscio(ctx, ora) {
  const P = {
    dur: 0.7, rate: 90, lung: [1.5, 5], crep: 0.5, hp: 900, sw: 0.16, swf: 700,
  };
  const sr = ctx.sampleRate, N = Math.ceil(sr * P.dur);
  const inv = (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t / P.dur)), 1.4); // sale e scende con il movimento
  // scricchiolii: tanti piccoli scatti irregolari, più fitti a metà piega
  const bc = ctx.createBuffer(1, N, sr), c = bc.getChannelData(0);
  let t = 0;
  while (t < P.dur) {
    const r = P.rate * (0.15 + inv(t));
    t += -Math.log(1 - Math.random()) / r;
    const i0 = Math.floor(t * sr), L = Math.floor(sr * (P.lung[0] + Math.random() * (P.lung[1] - P.lung[0])) / 1000);
    const a = Math.pow(Math.random(), 2.2) * inv(t);
    for (let i = 0; i < L && i0 + i < N; i++) c[i0 + i] += a * Math.exp(-5 * i / L) * (Math.random() * 2 - 1);
  }
  // fruscio di fondo: rumore "morbido" che segue il movimento
  const bs = ctx.createBuffer(1, N, sr), w = bs.getChannelData(0);
  let y = 0;
  for (let i = 0; i < N; i++) { y += 0.18 * ((Math.random() * 2 - 1) - y); w[i] = y * inv(i / sr) * 2.2; }
  const sc = ctx.createBufferSource(); sc.buffer = bc;
  const ss = ctx.createBufferSource(); ss.buffer = bs;
  const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = P.hp;
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = P.swf; bp.Q.value = 0.6;
  const gc = ctx.createGain(); gc.gain.value = P.crep;
  const gs = ctx.createGain(); gs.gain.value = P.sw;
  sc.connect(hp).connect(gc).connect(ctx.destination);
  ss.connect(bp).connect(gs).connect(ctx.destination);
  sc.start(ora); ss.start(ora);
}

// Animazione: la lettera vera si piega a metà, poi scivola nella busta, il lembo si chiude e arriva il sigillo
const aspetta = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function animaSigillo(ini) {
  const wrap = $(".lettera-wrap"), carta = $("#lettera");
  if (!wrap || !carta || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let ctx = null;
  if (suoniAttivi()) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  // 1. sparisce il sigillo in fondo alla lettera
  const sig = carta.querySelector(".l-sigillo");
  if (sig) { sig.style.transition = "opacity .2s"; sig.style.opacity = "0"; await aspetta(200); sig.style.display = "none"; }
  // 2. la lettera si piega a metà: la metà di sopra si ribalta sopra quella di sotto
  carta.scrollIntoView({ behavior: "smooth", block: "center" });
  await aspetta(250);
  const H = carta.offsetHeight;
  const box = document.createElement("div");
  box.className = "piega-box"; box.style.height = H + "px"; box.style.perspective = Math.max(1400, H * 3) + "px";
  const giu = carta.cloneNode(true); giu.removeAttribute("id"); giu.classList.add("pz", "pz-giu");
  const su = document.createElement("div"); su.className = "pz-su"; su.style.transformOrigin = `50% ${H / 2}px`;
  const fronte = carta.cloneNode(true); fronte.removeAttribute("id"); fronte.classList.add("pz", "pz-f");
  const retro = document.createElement("div"); retro.className = "pz-b"; retro.style.height = H / 2 + "px";
  su.append(fronte, retro); box.append(giu, su);
  carta.before(box); carta.hidden = true;
  suono(ctx, "piega");
  await su.animate([{ transform: "rotateX(0deg)" }, { transform: "rotateX(-180deg)" }], { duration: 850, easing: "cubic-bezier(.5,0,.25,1)", fill: "forwards" }).finished;
  // 3. la lettera piegata rimpicciolisce e scende verso la busta
  await box.animate([{ transform: "none", opacity: 1 }, { transform: `translateY(${Math.round(H * 0.2)}px) scale(.35)`, opacity: 0 }], { duration: 420, easing: "cubic-bezier(.5,0,.75,0)", fill: "forwards" }).finished;
  box.remove();
  // 4. la busta: la lettera (già piegata) entra, il lembo si chiude, arriva il sigillo
  wrap.insertAdjacentHTML("beforeend", `<div class="sc da-lettera" aria-hidden="true">
    <div class="sc-busta"><div class="sc-retro"></div>
      <div class="sc-carta"><div class="sc-giu"></div><div class="sc-su"><div class="sc-f"></div><div class="sc-b"></div></div></div>
      <div class="sc-tasca"></div><div class="sc-lembo"></div>
      <div class="sc-cera">${SIGILLO(ini)}</div></div></div>`);
  $(".sc").scrollIntoView({ behavior: "smooth", block: "center" });
  suono(ctx, "scivola", 0.25); suono(ctx, "lembo", 1.1); suono(ctx, "timbro", 1.95);
  await aspetta(2300 + 2000); // animazione della busta + 2 secondi per guardare il sigillo
  ctx?.close?.();
}
function annullaAnimazione() {
  $(".sc")?.remove(); $(".piega-box")?.remove();
  const c = $("#lettera"); if (c) { c.hidden = false; const sg = c.querySelector(".l-sigillo"); if (sg) { sg.style.display = ""; sg.style.opacity = ""; } }
}
const btnSuoni = () => `<button type="button" class="btn-suoni" data-act="suoni" aria-pressed="${suoniAttivi()}">${suoniAttivi() ? "Suoni: sì" : "Suoni: no"}</button>`;
const inizialiStaff = () => inizialiPg(S.dati.utente?.pg || S.dati.utente?.nome) || "OE";
function cartaLettera(l) {
  const par = paragrafi(l.testo);
  return `${l.apertura ? `<p class="l-apertura">${esc(l.apertura)}</p>` : ""}
    ${par.length ? par.map((p) => `<p>${escBr(p)}</p>`).join("") : `<p class="vuoto">Il testo della lettera non è ancora stato scritto.</p>`}
    ${l.firma ? `<p class="l-firma">${esc(l.firma)}</p>` : ""}`;
}
function bloccoLettera(g, provaStaff = false) {
  const l = g.lettera || {};
  if (g.mia?.partecipato || provaStaff) {
    return `<div class="lettera-chiusa"><div class="busta-cera">${SIGILLO(provaStaff ? inizialiStaff() : undefined)}</div>
      <div><span class="label">Lettera ritrovata</span><p><b>Hai sigillato la lettera.</b> Il moogle la riporterà a chi la aspettava.</p>
      <details class="rileggi"><summary>Rileggi la lettera</summary><div class="lettera">${cartaLettera(l)}</div></details>
      ${provaStaff ? `<p class="aiuto">Anteprima staff: così la vede il giocatore dopo il sigillo. Non è stata registrata nessuna partecipazione. <button class="btn quieto piccolo" data-act="riapri-lettera">Riapri la lettera</button></p>` : ""}</div></div>`;
  }
  const puo = puoPartecipare(g);
  return `<div class="lettera-wrap"><span class="label">Una lettera ritrovata</span>
    <div class="lettera" id="lettera">${cartaLettera(l)}
      <div class="l-sigillo">${puo
        ? `<button class="btn-cera" data-act="sigilla" data-n="${g.n}"><span class="cera-dove">${SIGILLO()}</span><span>Sigilla la lettera</span></button>
           <p class="aiuto">Hai letto? Chiudila con il sigillo di ceralacca: così partecipi all'estrazione di oggi.</p>${btnSuoni()}`
        : admin() ? `<button class="btn-cera" data-act="sigilla-prova"><span class="cera-dove">${SIGILLO(inizialiStaff())}</span><span>Prova il sigillo</span></button>
           <p class="aiuto">Solo anteprima per lo staff: vedi l'animazione, ma non partecipi. I giocatori vedono le iniziali del proprio personaggio.</p>${btnSuoni()}`
        : `<span class="cera-vuota" aria-hidden="true"></span>`}</div>
    </div></div>`;
}

const puoPartecipare = (g) => { const u = S.dati.utente; return !!u && u.ruolo !== "admin" && !!u.pg && g.stato === "oggi" && !g.estratta && !g.mia?.partecipato; };

function osservaBarra() {
  const bar = $("#barra-partecipa"), box = $("#azione");
  if (!bar || !box || !("IntersectionObserver" in window)) return;
  new IntersectionObserver(([e]) => { bar.hidden = e.isIntersecting; }).observe(box);
}

function chipsPalio(list) {
  return list?.length ? `<div class="palio">${list.map((c) => `<span class="chip-palio">${esc(c.categoria)}${c.vincitori > 1 ? ` <b>×${c.vincitori}</b>` : ""}</span>`).join("")}</div>` : "";
}

// Sfida scherzosa (giusta = -1): tutte le risposte sono giuste, e lo si scopre solo dopo (23/12, idea di Altea)
const TESTO_RIVELA = "Risposta giusta! Come tutte le altre: a Natale Tullio dà ragione a tutti.";
function domandaSfida(g, interattiva) {
  const tutte = g.giusta === -1;
  const ris = (g.risposte || []).map((r, i) => [r, i]).filter(([r]) => r);
  return `<div><span class="label" style="color:var(--primary)">Sfida${g.etichetta ? " di " + esc(g.etichetta) : ""} · ${S.dati.edizione.biglietti_sfida} biglietti se corretta</span>
    <p class="domanda">${esc(g.domanda || "La domanda della sfida comparirà qui.")}</p>
    ${interattiva
      ? `<div class="scelte">${ris.map(([r, i]) => `<label class="scelta" for="r${i}"><input type="radio" name="r" id="r${i}" value="${i}"> ${esc(r)}</label>`).join("")}</div>`
      : `<div class="scelte">${ris.map(([r, i]) => `<div class="scelta${tutte || g.giusta === i ? " giusta" : g.giusta != null && g.mia?.risposta === i ? " sbagliata" : ""}" style="cursor:default">${tutte || g.giusta === i ? ICO.spunta : ""} ${esc(r)}${g.mia?.risposta === i ? ` <span class="aiuto">· la tua risposta</span>` : ""}</div>`).join("")}</div>
        ${g.giusta != null && g.risposte?.[g.giusta] ? `<p class="esito-sfida">Risposta giusta: <b>${esc(g.risposte[g.giusta])}</b>${g.mia?.risposta != null ? (g.mia.risposta === g.giusta ? " · <b>hai indovinato!</b>" : " · questa volta non hai indovinato") : ""}</p>` : ""}${tutte ? `<p class="esito-sfida"><b>${escBr(g.rivela || TESTO_RIVELA)}</b></p>` : ""}`}
  </div>`;
}

function pannelloGioco(g) {
  const tot = (g.in_palio || []).reduce((s, c) => s + c.vincitori, 0);
  const chiude = `<p class="chiusura">Si chiude stasera alle <b>23:59</b>. Estrazione a mezzanotte.</p>`;
  const u = S.dati.utente;
  let h = `<div class="pannello pannello-gioco" id="azione">`;
  if (g.estratta) {
    const vinti = u ? g.premi.filter((p) => p.vincitori.some((x) => x.id === u.id)) : [];
    h += `<span class="label">Premi del giorno</span>`;
    if (vinti.length) h += `<div class="avviso vinto"><span class="stato acc">Hai vinto!</span><p><b>${esc(vinti[0].etichetta)}</b>. Te lo consegniamo in gioco dal ${dataLunga(S.dati.edizione.consegna_da)}.</p></div>`;
    else if (g.mia?.partecipato) h += `<span class="stato">Hai partecipato · +${S.dati.edizione.biscotti_partecipazione} Biscotti di Tullio</span>`;
    h += g.premi.length ? `<div class="premi">${g.premi.map(cardPremio).join("")}</div>` : `<p class="sub">Nessun premio in questo giorno.</p>`;
    if (g.tipo === "sfida") h += domandaSfida(g, false);
    return h + `</div>`;
  }
  h += `<div class="in-palio"><span class="label">In palio ${g.stato === "oggi" ? "oggi" : ""}</span><b>${tot ? `${tot} ${tot === 1 ? "premio" : "premi"}` : "Premi in arrivo"}</b>${chipsPalio(g.in_palio)}
    ${g.offerto_da ? `<span class="offerto-palio">${SEGNO()}${esc(`Offerti da ${g.offerto_da}`.replace("da lo staff", "dallo staff"))}</span>` : ""}
    <span class="aiuto">Il premio esatto si scopre dopo l'estrazione.</span></div>`;
  if (u?.free_trial && u.ruolo !== "admin" && !u.tester) h += `<p class="nota-ft">Giochi con la <b>free trial</b>: partecipi per i Biscotti e le lettere della community, non all'estrazione dei premi.</p>`;
  if (g.stato === "passata") return h + `<p class="prossimamente">Estrazione in corso: ricarica la pagina tra qualche minuto.</p></div>`;
  if (g.stato === "sigillata") return h + (g.tipo === "sfida" ? domandaSfida(g, false) : "") + `<p class="prossimamente">Anteprima: il ${dataLunga(g.data)} qui i giocatori troveranno il pulsante per partecipare.</p></div>`;
  if (!u) return h + `<a class="btn-discord" href="/api/auth/login">Accedi con Discord per partecipare</a>${NOTA_LOGIN}${chiude}</div>`;
  if (u.ruolo === "admin") return h + (g.tipo === "sfida" ? domandaSfida(g, false) : "") + `<p class="prossimamente">Lo staff non partecipa alle estrazioni. ${g.tipo === "lettera" ? "I giocatori, in fondo alla lettera, trovano il sigillo di ceralacca per chiuderla e partecipare." : `I giocatori qui vedono il pulsante "Partecipa"${g.tipo === "sfida" ? " e la domanda" : ""}.`}</p>${chiude}</div>`;
  if (!u.pg) return h + `<p>Prima di partecipare indica il personaggio a cui consegnare i premi.</p><a class="btn" href="#profilo">Completa il profilo</a>${chiude}</div>`;
  if (g.mia?.partecipato) {
    return h + `<span class="stato ok">${ICO.spunta} ${u.free_trial ? "Hai partecipato" : "Sei in gara"}</span>
      ${g.tipo === "sfida" && g.giusta === -1 ? domandaSfida(g, false) : ""}<p>${g.tipo === "sfida" && g.giusta === -1 ? (u.free_trial || u.tester ? "La tua partecipazione è registrata." : `Partecipi all'estrazione con ${S.dati.edizione.biglietti_sfida} biglietti.`) : g.tipo === "sfida" ? `Hai risposto <b>${esc(g.risposte[g.mia.risposta])}</b>. Scoprirai se è giusta a mezzanotte, insieme all'estrazione.` : g.tipo === "lettera" ? "Hai sigillato la lettera: la tua partecipazione è registrata." : "La tua partecipazione è registrata."}</p>
      <p class="aiuto">${u.tester ? "Con l'account di prova la tua lettera non conta per la community, non vinci e non ricevi Biscotti." : u.free_trial ? `Hai ritrovato una lettera per la community e ricevi ${S.dati.edizione.biscotti_partecipazione} Biscotti di Tullio.` : `Hai ritrovato una lettera per la community. Se non vinci ricevi comunque ${S.dati.edizione.biscotti_partecipazione} Biscotti di Tullio.`}</p>${chiude}</div>`;
  }
  if (g.tipo === "sfida") {
    return h + `<form id="form-sfida" data-n="${g.n}">${domandaSfida(g, true)}
      <button class="btn grande" type="submit">Invia la risposta</button>
      <p class="aiuto" style="margin-top:8px">Una sola risposta, non modificabile. Con la risposta sbagliata partecipi comunque, con 1 biglietto.</p></form>${chiude}</div>`;
  }
  if (g.tipo === "lettera") return h + `<p>Leggi la lettera ritrovata e chiudila con il <b>sigillo di ceralacca</b>: così partecipi all'estrazione.</p><button class="btn grande" data-act="vai-lettera">Vai alla lettera</button>${chiude}</div>`;
  return h + `<button class="btn grande" data-act="partecipa" data-n="${g.n}">Partecipa all'estrazione</button>${chiude}</div>`;
}

function cardPremio(p) {
  const u = S.dati.utente;
  const io = u && p.vincitori.some((v) => v.id === u.id);
  return `<div class="premio-card${io ? " mio" : ""}">
    ${p.immagine ? `<img src="${esc(p.immagine)}" alt="" loading="lazy">` : ""}
    <div class="pc-t"><span class="label">${esc(p.categoria)}${p.posti > 1 ? ` · ${p.posti} vincitori` : ""}</span><b>${esc(p.etichetta)}${p.posti > 1 ? ` (x${p.posti})` : ""}</b>
      ${p.dettagli ? `<p>${esc(p.dettagli)}</p>` : ""}<span class="aiuto">${esc(p.offerto)}</span>
      <ul class="vincitori">${p.vincitori.length ? p.vincitori.map((v) => `<li${u && v.id === u.id ? ' class="io"' : ""}>${esc(v.nome)}${v.aiutante ? SEGNO() : ""}</li>`).join("") : `<li class="nessuno">Nessun vincitore</li>`}</ul>
    </div></div>`;
}

function vRegolamento() {
  const ed = S.dati.edizione;
  const blocchi = paragrafi(ed.regolamento).map((p) => {
    const righe = p.split("\n");
    if (righe[0].startsWith("# ")) return `<section><h3>${esc(righe[0].slice(2))}</h3>${righe.slice(1).join(" ").trim() ? `<p>${escLink(righe.slice(1).join(" "))}</p>` : ""}</section>`;
    return `<section><p>${escLink(p)}</p></section>`;
  });
  return `<div class="pagina-h"><span class="label">${nomeEd(ed)}</span><h2>Regolamento</h2></div><div class="regole">${blocchi.join("")}</div>`;
}

function vProfilo() {
  const u = S.dati.utente;
  if (!u) return `<div class="pannello sigillata-box"><h2>Accedi per vedere il tuo profilo</h2><a class="btn-discord" href="/api/auth/login">Entra con Discord</a></div>`;
  const dc = u.dc || "Light";
  const nuovo = !u.pg && u.ruolo !== "admin";
  return `<div class="pagina-h"><span class="label">Il mio profilo</span><h2>${nuovo ? "Benvenuto! Chi sei in gioco?" : esc(u.nome)}</h2><p>${nuovo ? `Hai fatto l'accesso come <b>${esc(u.discord || u.username)}</b> su Discord. Ora indica il tuo personaggio: è il nome che comparirà sul sito e quello a cui consegneremo i premi.` : `@${esc(u.username)} su Discord`}</p></div>
  ${u.aiutante ? `<div class="timbro-aiutante">${SEGNO("grande")}<span><b>Aiutante di Tullio</b><span>${nomeEd(S.dati.edizione)} · grazie per aver aiutato Tullio con i premi! Il francobollo compare accanto al tuo nome in tutto il sito.</span></span></div>` : ""}
  <section class="pannello" style="max-width:560px"><h3>Il tuo personaggio</h3><p class="sub">Il nome del personaggio compare sul sito (vincitori, aiutanti, lettere a Tullio) al posto del nome Discord. Il mondo serve per consegnarti i premi in gioco.</p>
    <form id="form-profilo">
      <div class="campo"><label for="pg">Nome del personaggio</label><input type="text" id="pg" maxlength="31" value="${esc(u.pg)}" placeholder="Nome Cognome" autocomplete="off" required pattern="\\s*[A-Za-z'\\-]{2,15}\\s+[A-Za-z'\\-]{2,15}\\s*" title="Nome e cognome del personaggio come in gioco, per esempio Altea Skysinger"><span class="aiuto">Nome e cognome come in gioco, per esempio Altea Skysinger.</span></div>
      <div class="due"><div class="campo"><label for="dc">Data center</label><select id="dc">${Object.keys(MONDI).map((x) => `<option ${x === dc ? "selected" : ""}>${x}</option>`).join("")}</select></div>
      <div class="campo"><label for="mondo">Mondo</label><select id="mondo">${MONDI[dc].map((m) => `<option ${m === u.mondo ? "selected" : ""}>${m}</option>`).join("")}</select></div></div>
      <fieldset class="campo scelta-ft"><legend>Come giochi a FFXIV?</legend>
        <label class="opz"><input type="radio" name="ft" value="0" ${u.free_trial === false ? "checked" : ""} required> Con l'account completo</label>
        <label class="opz"><input type="radio" name="ft" value="1" ${u.free_trial === true ? "checked" : ""}> Con la free trial (versione di prova gratuita)</label>
        <span class="aiuto">Con la free trial non si possono ricevere oggetti in gioco: partecipi a tutte le buste, ricevi i Biscotti di Tullio e conti per le lettere della community, ma non partecipi all'estrazione dei premi. Se poi passi all'account completo, torna qui e cambia la risposta.</span></fieldset>
      <button class="btn" type="submit">Salva</button>
    </form></section>
  <section id="mio-dicembre" style="margin-top:24px"></section>
  ${u.aiutante ? `<p style="margin-top:18px"><a href="#aiutanti">Le tue offerte per il calendario</a></p>`
    : raccoltaAperta() ? `<p style="margin-top:18px"><a href="#aiutanti">Vuoi offrire un premio? Diventa un aiutante</a></p>` : ""}`;
}

/* ---------- area staff ---------- */
async function vStaff() {
  if (!admin()) return `<div class="pannello sigillata-box"><h2>Area riservata allo staff</h2></div>`;
  const nav = [["giorni", "Giorni e capitoli"], ["premi", "Premi e aiutanti"], ["estrazioni", "Estrazioni"], ["consegne", "Consegne"], ["biscotti", "Biscotti per Tullio"], ["messaggi", "Messaggi per Tullio"], ["partecipanti", "Partecipanti"], ["annunci", "Annunci su Discord"], ["testi", "Testi, date e regole"], ["registro", "Registro attività"], ["edizioni", "Edizioni e backup"]];
  const se = S.dati.staff_ed, suVera = se && se.vista !== se.prova;
  const vista = se ? `<div class="staff-vista ${suVera ? "vera" : ""}"><span>${suVera ? "Stai lavorando sul <b>calendario vero</b> di dicembre." : "Stai guardando la <b>prova generale</b>. Per scrivere capitoli e caricare immagini di dicembre passa al calendario vero."}</span>
    <button class="btn piccolo ${suVera ? "" : "sec"}" data-act="vista-ed" data-v="${suVera ? "" : se.vera}">${suVera ? "Torna alla prova" : "Vai al calendario vero"}</button></div>` : "";
  const head = `${vista}<div id="staff-mancanze"></div><div class="staff"><nav class="staff-nav" aria-label="Sezioni staff">${nav.map(([k, t]) => `<button data-sez="${k}" aria-current="${S.staffSez === k}">${t}</button>`).join("")}
</nav><section id="staff-corpo"><p class="caricamento">Caricamento…</p></section></div>`;
  return head;
}

// Immagini mancanti a ridosso dell'apertura: avviso in cima a ogni sezione (23/12, idea di Altea)
async function mostraMancanze() {
  let x;
  try { x = await api(conSim("/api/admin/mancanze")); } catch { return; } // è solo un promemoria: il resto dell'area staff funziona lo stesso
  const box = $("#staff-mancanze"); if (!box) return;
  const premi = S.staffSez === "premi" ? [] : x.premi; // in "Premi e aiutanti" c'è già l'elenco completo
  if (!x.attivo || !(x.buste.length + premi.length)) { box.innerHTML = ""; return; }
  const oggi = x.oggi_n, suVera = S.dati.edizione.anno === x.anno;
  const quando = oggi ? "Il calendario è in corso" : x.tra === 1 ? "Il calendario apre domani" : `Il calendario apre tra ${x.tra} giorni`;
  const giorno = (n) => `giorno ${n}${n === oggi ? " (oggi)" : oggi && n === oggi + 1 ? " (domani)" : ""}`;
  const busta = (n) => suVera ? `<button type="button" class="btn quieto piccolo" data-staffday="${n}" data-da-avviso>${giorno(n)}</button>` : `<span>${giorno(n)}</span>`;
  box.innerHTML = `<div class="avviso mancanze" role="status"><div><b>${quando}: mancano delle immagini</b>
    ${x.buste.length ? `<p>${x.buste.length === 1 ? "1 busta" : `${x.buste.length} buste`} da aprire senza immagine:</p><p class="fila">${x.buste.map(busta).join("")}</p>` : ""}
    ${premi.length ? `<p>${premi.length === 1 ? "1 premio" : `${premi.length} premi`} senza immagine: ${premi.map((p) => `<b>${esc(p.etichetta)}</b> · ${p.giorni.map(giorno).join(", ")}`).join("; ")}</p>${suVera ? `<p><button type="button" class="btn sec piccolo" data-act="premi-senza-img">Vai ai premi senza immagine</button></p>` : ""}` : ""}
    ${suVera ? "" : `<p class="aiuto">Riguarda il calendario vero: per caricarle passa a quello con il pulsante qui sopra.</p>`}</div></div>`;
}

async function riempiStaff() {
  const corpo = $("#staff-corpo");
  if (!corpo) return;
  mostraMancanze();
  if (S.staffSez === "testi") { corpo.innerHTML = formTesti(); api("/api/invito").then((r) => { const i = $("#t-invito"); if (i && !i.value) i.value = r.link || ""; }).catch(() => {}); return; }
  if (S.staffSez === "premi") return riempiPremi();
  if (S.staffSez === "registro") return riempiRegistro();
  if (S.staffSez === "estrazioni") return riempiEstrazioni();
  if (S.staffSez === "biscotti") return riempiBiscotti();
  if (S.staffSez === "consegne") return riempiConsegne();
  if (S.staffSez === "messaggi") return riempiMessaggi();
  if (S.staffSez === "partecipanti") return riempiPartecipanti();
  if (S.staffSez === "edizioni") return riempiEdizioni();
  if (S.staffSez === "annunci") return riempiAnnunci();
  try { const r = await api("/api/admin/giorni"); S.adminGiorni = r.giorni; S.adminBonus = r.bonus; }
  catch (e) { corpo.innerHTML = `<p class="avviso">${esc(e.message)}</p>`; return; }
  corpo.innerHTML = S.staffGiorno === null ? listaGiorni() : editorGiorno(giornoAdmin(S.staffGiorno));
}

const pill = (c, t) => `<span class="stato ${c}">${t}</span>`;
const PILL_CAP = { pronto: ["ok", "Pronto"], bozza: ["warn", "Bozza"], manca: ["err", "Da scrivere"] };

const addGiorno = (iso) => new Date(Date.parse(iso + "T12:00:00Z") + 86400000).toISOString().slice(0, 10);
const giornoAdmin = (n) => (n === 0 ? S.adminBonus : S.adminGiorni.find((x) => x.n === n));
function statoBonusStaff(b) {
  if (b.forzato) return ["ok", "Aperto a mano"];
  if (b.aperto) return ["ok", "Aperto"];
  if (b.raggiunto) return ["acc", `Si apre il ${dataBreve(b.apre_il)}`];
  return ["", "Sigillato"];
}
function listaGiorni() {
  const g = S.adminGiorni;
  const pronti = g.filter((x) => x.stato_capitolo === "pronto").length;
  const conPremi = g.filter((x) => x.in_palio?.length).length;
  return `<h2>Giorni e capitoli</h2><p class="intro">${pronti} capitoli pronti su ${g.length} · ${conPremi} giorni con i premi abbinati su ${g.length}. Puoi modificare anche le caselle future: le vedete solo voi dello staff.</p>
  <div class="giorni-lista">${g.map((x) => {
    const [c, t] = PILL_CAP[x.stato_capitolo] || PILL_CAP.manca;
    return `<div class="giorno-card">
      <span class="gn">${x.n}<small>${GG[x.wd]} ${dataBreve(x.data)}</small></span>
      <span class="mini">${x.img_ver ? `<img src="/api/img/${x.n}/thumb?v=${x.img_ver}" alt="" loading="lazy">` : ""}</span>
      <span class="gt"><b>${esc(x.titolo || "Senza titolo")}</b><span class="fila">${pill(c, t)}${x.in_palio?.length ? "" : pill("warn", "Premi da abbinare")}${x.tipo === "sfida" ? pill("", "Sfida" + (x.etichetta ? " · " + esc(x.etichetta) : "")) : x.tipo === "lettera" ? pill("", "Lettera ritrovata") : ""}</span><span class="aiuto">${x.in_palio?.length ? "In palio: " + x.in_palio.map((c) => esc(c.categoria) + (c.vincitori > 1 ? " ×" + c.vincitori : "")).join(", ") : ""}</span></span>
      <button class="btn sec" data-staffday="${x.n}">Modifica</button></div>`;
  }).join("")}${S.adminBonus?.traguardo ? (() => {
    const b = S.adminBonus, [c, t] = PILL_CAP[b.stato_capitolo] || PILL_CAP.manca, [c2, t2] = statoBonusStaff(b);
    return `<div class="giorno-card bonus">
      <span class="gn">★<small>Bonus</small></span>
      <span class="mini">${b.img_ver ? `<img src="/api/img/0/thumb?v=${b.img_ver}" alt="" loading="lazy">` : ""}</span>
      <span class="gt"><b>${esc(b.titolo || "Capitolo bonus")}</b><span class="fila">${pill(c, t)}${pill(c2, t2)}</span><span class="aiuto">${b.lettere ?? 0} lettere su ${b.traguardo} · ${b.modo === "sempre" ? `si apre il ${dataBreve(addGiorno(S.dati.edizione.fine))} per tutti` : b.modo === "fine" ? `si apre il ${dataBreve(addGiorno(S.dati.edizione.fine))}` : "si apre la mezzanotte dopo il traguardo"}</span></span>
      <button class="btn sec" data-staffday="0">Modifica</button></div>`;
  })() : ""}</div>`;
}

function editorGiorno(g) {
  const ris = [...(g.risposte || [])];
  while (ris.length < 4) ris.push("");
  const sfida = g.tipo === "sfida";
  const bonus = g.n === 0;
  return `<button class="btn quieto" data-act="lista-giorni">← Tutti i giorni</button>
  <form id="form-giorno" data-n="${g.n}" style="margin-top:10px">
    <span class="label">${bonus ? `Capitolo bonus · traguardo delle ${g.traguardo} lettere` : `Casella ${g.n} · ${GG_LUNGO[g.wd]} ${dataLunga(g.data)}`}</span>
    <h2 style="margin:4px 0 16px">${esc(g.titolo || (bonus ? "Capitolo bonus" : "Capitolo " + g.n))}</h2>
    <div class="pannello" style="display:grid;gap:4px">
      <div class="due">
        <div class="campo"><label for="e-titolo">Titolo del capitolo</label><input type="text" id="e-titolo" maxlength="120" value="${esc(g.titolo)}"></div>
        <div class="campo"><label for="e-stato">Stato del capitolo</label><select id="e-stato">${Object.entries(PILL_CAP).map(([k, [, t]]) => `<option value="${k}" ${g.stato_capitolo === k ? "selected" : ""}>${t}</option>`).join("")}</select></div>
      </div>
      <div class="campo"><label for="e-testo">Testo</label><textarea id="e-testo" style="min-height:260px">${esc(g.testo)}</textarea><span class="aiuto">Lascia una riga vuota tra un paragrafo e l'altro.</span></div>
    </div>

    <div class="pannello" style="margin-top:16px">
      <h3 style="font-size:22px;margin-bottom:10px">Immagine</h3>
      <div class="editor-img">
        <div class="anteprima-full${bonus ? " intera" : ""}" id="ed-full">${g.img_ver ? `<img src="/api/img/${g.n}/full?v=${g.img_ver}" alt="Immagine attuale" crossorigin="anonymous">` : "Nessuna immagine"}</div>
        <div style="display:grid;gap:10px;align-content:start">
          <div class="campo" style="margin:0"><label for="e-img">${g.img_ver ? "Sostituisci l'immagine" : "Carica l'immagine"}</label><input type="file" id="e-img" accept="image/*"><span class="aiuto">${bonus ? "Qualsiasi formato, anche verticale: nel capitolo bonus si vede intera." : "Orizzontale, 16:9."} Viene ridimensionata e compressa in automatico.</span></div>
          <div class="campo" style="margin:0"><label for="e-fuoco">Parte da tenere nel francobollo</label><select id="e-fuoco">${Object.keys(FP).map((k) => `<option ${g.fuoco === k ? "selected" : ""}>${k}</option>`).join("")}</select></div>
          <div class="fb-demo" id="ed-fb">${g.img_ver ? `<span class="fb"><span class="fb-in" style="display:block"><img src="/api/img/${g.n}/thumb?v=${g.img_ver}" alt="Francobollo"></span></span>` : ""}</div>
          <button type="button" class="btn quieto" id="btn-rimuovi" data-act="rimuovi-img" style="justify-self:start" ${g.img_ver ? "" : "hidden"}>Rimuovi l'immagine</button>
        </div>
      </div>
    </div>

    ${bonus ? pannelloVideo(g) + pannelloBonus(g) : `<div class="pannello" style="margin-top:16px">
      <h3 style="font-size:22px;margin-bottom:10px">Il giorno</h3>
      <div class="due">
        <div class="campo"><label for="e-tipo">Tipo di giorno</label><select id="e-tipo"><option value="sorteggio" ${g.tipo !== "sfida" && g.tipo !== "lettera" ? "selected" : ""}>Sorteggio</option><option value="sfida" ${sfida ? "selected" : ""}>Sfida</option><option value="lettera" ${g.tipo === "lettera" ? "selected" : ""}>Lettera ritrovata</option></select></div>
        <div class="campo"><label for="e-etichetta">Etichetta sul nastro</label><input type="text" id="e-etichetta" maxlength="24" value="${esc(g.etichetta)}" placeholder="Es. S. Nicola"><span class="aiuto">Compare sulla busta nei giorni di sfida (vuota: "Sfida") e di lettera ritrovata (vuota: "Lettera").</span></div>
        <div class="campo"><span class="label" style="color:var(--ink)">Premi in palio</span>${g.in_palio?.length ? chipsPalio(g.in_palio) : `<p style="font-size:16px">Nessun premio assegnato</p>`}<span class="aiuto">Si assegna dalla sezione <button type="button" class="btn quieto piccolo" data-sez="premi">Premi e aiutanti</button></span></div>
      </div>
      <div id="ed-lettera" ${g.tipo === "lettera" ? "" : "hidden"}>
        <p class="sub">Il giocatore legge la lettera, aperta, sotto il testo del capitolo (il capitolo può anche restare vuoto). In fondo trova il sigillo di ceralacca: chiudendo la lettera partecipa all'estrazione, come in un giorno di sorteggio.</p>
        <div class="campo"><label for="e-l-ap">Intestazione</label><input type="text" id="e-l-ap" maxlength="120" value="${esc(g.lettera?.apertura || "")}" placeholder="Es. Caro Tullio,"></div>
        <div class="campo"><label for="e-l-testo">Testo della lettera</label><textarea id="e-l-testo" style="min-height:200px">${esc(g.lettera?.testo || "")}</textarea><span class="aiuto">Lascia una riga vuota tra un paragrafo e l'altro.</span></div>
        <div class="campo"><label for="e-l-firma">Firma</label><input type="text" id="e-l-firma" maxlength="120" value="${esc(g.lettera?.firma || "")}" placeholder="Es. Con affetto, Mog"></div>
      </div>
      <div id="ed-sfida" ${sfida ? "" : "hidden"}>
        <div class="campo"><label for="e-domanda">Domanda della sfida</label><input type="text" id="e-domanda" maxlength="300" value="${esc(g.domanda)}"></div>
        <fieldset style="border:0;padding:0;margin:0"><legend class="label" style="margin-bottom:8px">Risposte · seleziona quella giusta</legend>
          <div class="risposte-ed">${ris.map((r, i) => `<div class="risposta-ed"><input type="radio" name="giusta" value="${i}" id="g${i}" ${g.giusta === i ? "checked" : ""} aria-label="Risposta ${i + 1} giusta"><input type="text" id="r${i}" maxlength="200" value="${esc(r)}" placeholder="Risposta ${i + 1}"></div>`).join("")}
          <label class="risposta-ed tutte"><input type="radio" name="giusta" value="-1" ${g.giusta === -1 ? "checked" : ""}><span><b>Tutte giuste</b> (sfida scherzosa)</span></label></div>
        </fieldset>
        <div id="ed-tutte" style="margin-top:14px" ${g.giusta === -1 ? "" : "hidden"}>
          <div class="campo"><label for="e-rivela">Cosa legge chi ha risposto</label><textarea id="e-rivela" maxlength="600" style="min-height:80px">${esc(g.rivela?.testo || TESTO_RIVELA)}</textarea></div>
          <label class="opz"><input type="checkbox" id="e-rivela-subito" ${g.rivela?.subito === false ? "" : "checked"}> Svelalo appena uno risponde (senza la spunta si scopre a mezzanotte, come nelle altre sfide)</label>
          <p class="aiuto">Prima di rispondere sembra una sfida normale. Tutti quelli che rispondono ricevono i biglietti della risposta giusta.</p>
        </div>
      </div>
    </div>`}

    <div class="salva-barra">
      <button class="btn" type="submit">Salva</button>
      ${bonus ? `<a class="btn sec" href="#bonus">Anteprima</a>` : `<a class="btn sec" href="#casella-${g.n}" data-act="anteprima" data-data="${g.data}">Anteprima</a>`}
      <span class="modificato" id="ed-mod" hidden>Modifiche non salvate</span>
      ${g.updated_by ? `<span class="aiuto">Ultima modifica: ${esc(g.updated_by)}</span>` : ""}
    </div>
  </form>`;
}

function pannelloVideo(b) {
  return `<div class="pannello" style="margin-top:16px;display:grid;gap:10px">
    <h3 style="font-size:22px">Video</h3>
    <p class="sub" style="margin:0">Se carichi un video, nel capitolo bonus compare al posto dell'immagine; l'immagine resta come copertina del video e come francobollo sulla busta.</p>
    ${b.video_ver ? `<video class="video-anteprima" controls playsinline preload="metadata" src="/api/video/0?v=${b.video_ver}"></video>` : ""}
    <div class="campo" style="margin:0"><label for="b-video">${b.video_ver ? "Sostituisci il video" : "Carica un video"}</label>
      <input type="file" id="b-video" accept="video/mp4,video/webm,video/quicktime">
      <span class="aiuto">MP4, massimo 95 MB. Leggi le indicazioni qui sotto prima di caricarlo.</span></div>
    <details class="dono-extra"><summary>Indicazioni per preparare il video</summary>
      <ul class="indicazioni">
        <li><b>Formato:</b> MP4 (video H.264, audio AAC). È l'unico che parte sicuro su tutti i telefoni, iPhone e Android, e su tutti i PC. WebM va bene solo sui PC e sugli Android.</li>
        <li><b>Peso massimo:</b> 95 MB. Il sito rifiuta i file più grandi.</li>
        <li><b>Orientamento:</b> orizzontale 16:9, come le immagini dei capitoli. Un video verticale si vede con due bande nere ai lati.</li>
        <li><b>Risoluzione:</b> 1920×1080 (1080p) o 1280×720 (720p). Di più non serve: sul telefono non si nota e pesa molto di più.</li>
        <li><b>Durata indicativa per stare nei 95 MB:</b> circa 2-3 minuti in 1080p, 4-5 minuti in 720p.</li>
        <li><b>Video dall'iPhone (.mov) o troppo pesanti:</b> convertili prima in MP4, ad esempio con il programma gratuito HandBrake, preset "Fast 1080p30" o "Fast 720p30". Riduce anche il peso.</li>
        <li><b>Registrazioni di gioco:</b> nascondi l'interfaccia (in gpose sparisce da sola) ed evita testi scritti piccoli, che sul telefono non si leggono.</li>
        <li><b>Audio:</b> parte solo quando il giocatore preme play, quindi niente sorprese per chi apre la pagina in pubblico. Tieni il volume equilibrato tra musica e voce.</li>
        <li><b>Copertina:</b> l'immagine del capitolo bonus resta come copertina del video prima che parta e come francobollo sulla busta, quindi caricala comunque.</li>
        <li><b>Prima dell'apertura</b> il video lo vedete solo voi dello staff; i giocatori lo vedranno quando il capitolo bonus si apre.</li>
      </ul></details>
    <progress id="b-video-prog" max="100" value="0" hidden style="width:100%"></progress>
    ${b.video_ver ? `<button type="button" class="btn quieto pericolo-testo piccolo" data-act="togli-video" style="justify-self:start">Togli il video</button>` : ""}
  </div>`;
}

function pannelloBonus(b) {
  const stato = b.forzato ? "Aperto a mano dallo staff: i giocatori lo vedono già."
    : b.aperto ? `Aperto: la community ha raggiunto le ${b.traguardo} lettere il ${dataLunga(b.raggiunto_il)}.`
    : b.raggiunto ? `Traguardo raggiunto il ${dataLunga(b.raggiunto_il)}: si apre il ${dataLunga(b.apre_il)} a mezzanotte.`
    : `Traguardo non ancora raggiunto: ${b.lettere ?? 0} lettere su ${b.traguardo}.`;
  return `<div class="pannello" style="margin-top:16px;display:grid;gap:12px">
    <h3 style="font-size:22px">Quando si apre</h3>
    <p class="sub" style="margin:0">${stato}</p>
    <div class="campo" style="margin:0"><label for="b-modo">Si apre…</label><select id="b-modo" data-act-change="bonus-modo">
      <option value="dopo" ${!["fine", "sempre"].includes(b.modo) ? "selected" : ""}>la mezzanotte dopo il traguardo</option>
      <option value="fine" ${b.modo === "fine" ? "selected" : ""}>il giorno dopo l'ultima busta (${dataLunga(addGiorno(S.dati.edizione.fine))}), se il traguardo è raggiunto</option>
      <option value="sempre" ${b.modo === "sempre" ? "selected" : ""}>il ${dataLunga(addGiorno(S.dati.edizione.fine))} per tutti, anche senza traguardo</option>
    </select><span class="aiuto">Si salva da sola. Il traguardo è l'ultimo di Testi, date e regole. I Biscotti del traguardo valgono comunque da subito.</span></div>
    <div class="fila">${b.forzato
      ? `<button type="button" class="btn quieto pericolo-testo" data-act="bonus-forza" data-v="0">Richiudi (torna alla regola del traguardo)</button>`
      : b.aperto ? "" : `<button type="button" class="btn sec" data-act="bonus-forza" data-v="1">Apri subito per tutti</button>`}</div>
    <p class="aiuto" style="margin:0">"Apri subito" serve se a fine calendario il traguardo non è stato raggiunto e volete regalarlo comunque. Con gli annunci su Discord accesi, parte anche l'annuncio.</p>
  </div>`;
}

function formTesti() {
  const ed = S.dati.edizione;
  const tappe = [...ed.tappe];
  const tb = tappaBonusC(tappe);
  while (tappe.length < 4) tappe.push({ s: "", b: "" });
  const d = (id, l, v) => `<div class="campo"><label for="${id}">${l}</label><input type="date" id="${id}" value="${esc(v)}"></div>`;
  return `<h2>Testi e date</h2><p class="intro">Le informazioni dell'edizione ${ed.anno}. Gli orari restano fissi: apertura 00:01, chiusura 23:59, estrazione alle 00:00.</p>
  <form id="form-testi">
    <div class="pannello"><h3 style="font-size:22px;margin-bottom:10px">Date</h3>
      <div class="due">${d("t-inizio", "Prima casella", ed.inizio)}${d("t-fine", "Ultima casella", ed.fine)}${d("t-cda", "Consegne dal", ed.consegna_da)}${d("t-ca", "Consegne fino al", ed.consegna_a)}</div>
      <p class="aiuto">Se cambi le date, le caselle si adattano da sole (massimo 31).</p></div>
    <div class="pannello" style="margin-top:16px"><h3 style="font-size:22px;margin-bottom:10px">Testata</h3>
      <div class="campo"><label for="t-marchio">Scritta accanto al logo</label><input type="text" id="t-marchio" maxlength="40" value="${esc(ed.marchio)}" placeholder="Calendario dell'Avvento"><span class="aiuto">Sotto "Our Elysion", in alto a sinistra.</span></div>
      <div class="campo"><label for="t-titolo">Titolo</label><input type="text" id="t-titolo" maxlength="80" value="${esc(ed.titolo)}"></div>
      <div class="campo"><label for="t-sotto">Sottotitolo</label><input type="text" id="t-sotto" maxlength="120" value="${esc(ed.sottotitolo)}"></div>
      <div class="campo"><label for="t-intro">Introduzione</label><textarea id="t-intro" maxlength="600">${esc(ed.intro)}</textarea></div></div>
    <div class="pannello" style="margin-top:16px"><h3 style="font-size:22px;margin-bottom:10px">Traguardi della community</h3>
      <div class="tappe-ed">${tappe.map((t, i) => `<div class="tappa-ed"><div class="campo"><label for="ts${i}">Tappa ${i + 1}: lettere</label><input type="number" min="1" id="ts${i}" value="${esc(t.s)}"></div><div class="campo"><label for="tb${i}">Biscotti ai partecipanti</label><input type="number" min="0" id="tb${i}" value="${esc(t.b)}"></div><label class="tb-bonus"><input type="radio" name="tappa-bonus" value="${i}" ${t === tb ? "checked" : ""}> Sblocca il capitolo bonus</label></div>`).join("")}</div>
      <p class="aiuto">Scegli quale tappa sblocca il capitolo bonus: le altre danno solo i Biscotti (si possono aggiungere traguardi extra dopo quello del bonus). Lascia vuota una riga per toglierla.</p></div>
    <div class="pannello" style="margin-top:16px"><h3 style="font-size:22px;margin-bottom:10px">Regole delle estrazioni</h3>
      <div class="due">
        <div class="campo"><label for="t-tetto">Premi massimi a persona</label><input type="number" id="t-tetto" min="1" max="25" value="${esc(ed.tetto)}"><span class="aiuto">In tutto il calendario.</span></div>
        <div class="campo"><label for="t-big">Biglietti per la risposta giusta</label><input type="number" id="t-big" min="1" max="10" value="${esc(ed.biglietti_sfida)}"><span class="aiuto">La risposta sbagliata vale 1.</span></div>
        <div class="campo"><label for="t-bisc">Biscotti per partecipazione</label><input type="number" id="t-bisc" min="0" value="${esc(ed.biscotti_partecipazione)}"><span class="aiuto">A chi partecipa e quel giorno non vince.</span></div>
      </div>
      <p class="aiuto">L'estrazione premia la costanza: prima tutti ricevono un premio, poi la precedenza va a chi ha vinto meno rispetto ai giorni giocati; a parità decide la sorte, con più biglietti a chi ha giocato di più. Nessuno vince più di un premio al giorno né il premio che ha donato.</p></div>
    <div class="pannello" style="margin-top:16px"><h3 style="font-size:22px;margin-bottom:10px">Aiutanti</h3>
      <div class="due">${d("t-dda", "Raccolta premi aperta dal", ed.donazioni_da)}${d("t-dfino", "fino al", ed.donazioni_fino)}</div>
      <p class="aiuto">Prima della data di apertura la pagina Aiutanti si vede, ma il modulo dice quando si apre. Lasciala vuota per aprire subito.</p>
      <div class="campo"><label for="t-aiut">Testo della pagina Aiutanti</label><textarea id="t-aiut" style="min-height:200px">${esc(ed.aiutanti_intro)}</textarea><span class="aiuto">Spiega come consegnare i doni e a chi. Lascia una riga vuota tra i paragrafi.</span></div></div>
    <div class="pannello" style="margin-top:16px"><h3 style="font-size:22px;margin-bottom:10px">Messaggi per Tullio</h3>
      <p class="aiuto" style="margin-bottom:10px">Il riquadro sul calendario dove i giocatori scrivono il loro messaggio. Lascia vuoto un campo per usare il testo predefinito (quello in grigio). Scrivi {data} dove vuoi la data di consegna (${dataLunga(ed.fine)}).</p>
      <div class="campo"><label for="t-ptit">Titolo</label><input type="text" id="t-ptit" maxlength="80" value="${esc(ed.posta_testi?.titolo || "")}" placeholder="${esc(POSTA_PREDEFINITI.titolo)}"></div>
      <div class="campo"><label for="t-ptes">Spiegazione</label><textarea id="t-ptes" maxlength="600" style="min-height:110px" placeholder="${esc(POSTA_PREDEFINITI.testo)}">${esc(ed.posta_testi?.testo || "")}</textarea><span class="aiuto">Puoi andare a capo con una riga vuota per fare più paragrafi.</span></div>
      <div class="campo"><label for="t-pes">Esempio dentro la casella</label><input type="text" id="t-pes" maxlength="120" value="${esc(ed.posta_testi?.esempio || "")}" placeholder="${esc(POSTA_PREDEFINITI.esempio)}"></div>
      <h4 style="margin:18px 0 6px">Promemoria per chi non ha ancora scritto</h4>
      <p class="aiuto" style="margin-bottom:10px">Una finestra che compare entrando nel calendario, una volta sola, a chi ha fatto l'accesso e non ha ancora lasciato un messaggio. Oltre a {data} puoi scrivere {fino} per l'ultimo giorno utile (${dataLunga(addGiorni(ed.fine, -1))}).</p>
      <div class="campo"><label for="t-pmg">Dal giorno del calendario</label><input type="number" id="t-pmg" min="0" max="31" style="max-width:120px" value="${Number.isInteger(ed.posta_testi?.prom_giorno) ? ed.posta_testi.prom_giorno : ""}" placeholder="${PROMEMORIA_PREDEFINITI.giorno}"><span class="aiuto">Es. 12 = dal ${dataLunga(addGiorni(ed.inizio, (Number.isInteger(ed.posta_testi?.prom_giorno) && ed.posta_testi.prom_giorno ? ed.posta_testi.prom_giorno : PROMEMORIA_PREDEFINITI.giorno) - 1))}; chi entra dopo lo vede alla prima visita. Scrivi 0 per spegnerlo.</span></div>
      <div class="campo"><label for="t-pmt">Titolo della finestra</label><input type="text" id="t-pmt" maxlength="80" value="${esc(ed.posta_testi?.prom_titolo || "")}" placeholder="${esc(PROMEMORIA_PREDEFINITI.titolo)}"></div>
      <div class="campo"><label for="t-pmx">Testo della finestra</label><textarea id="t-pmx" maxlength="600" style="min-height:110px" placeholder="${esc(PROMEMORIA_PREDEFINITI.testo)}">${esc(ed.posta_testi?.prom_testo || "")}</textarea><span class="aiuto">Una riga vuota per andare a capo con un nuovo paragrafo.</span></div></div>
    <div class="pannello" style="margin-top:16px"><h3 style="font-size:22px;margin-bottom:10px">Come funziona</h3>
      <div class="campo"><label for="t-come">Passaggi</label><textarea id="t-come" style="min-height:200px">${esc(ed.come_funziona)}</textarea><span class="aiuto">Un passaggio per paragrafo, separati da una riga vuota.</span></div></div>
    <div class="pannello" style="margin-top:16px"><h3 style="font-size:22px;margin-bottom:10px">Invito al server Discord</h3>
      <div class="campo"><label for="t-invito">Link d'invito</label><input type="url" id="t-invito" placeholder="https://discord.gg/…" inputmode="url"><span class="aiuto">Chi prova a entrare nel calendario senza far parte del server vede questo link per unirsi. Usa un invito che non scade (Discord → Invita persone → Modifica link d'invito → Scadenza: Mai).</span></div></div>
    <div class="pannello" style="margin-top:16px"><h3 style="font-size:22px;margin-bottom:10px">Regolamento</h3>
      <div class="campo"><label for="t-reg">Testo</label><textarea id="t-reg" style="min-height:320px">${esc(ed.regolamento)}</textarea><span class="aiuto">Scrivi "# " all'inizio di una riga per un titolo. Lascia una riga vuota tra le sezioni.</span></div></div>
    <div class="salva-barra"><button class="btn" type="submit">Salva testi e date</button></div>
  </form>`;
}

/* ---------- immagini: ridimensionamento e francobollo ---------- */
async function caricaImmagine(src) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = src;
  await img.decode();
  return img;
}
function toBlob(canvas, q) {
  return new Promise((res) => canvas.toBlob((b) => {
    if (b && b.type === "image/webp") return res(b);
    canvas.toBlob(res, "image/jpeg", q); // browser senza WebP
  }, "image/webp", q));
}
async function versioneGrande(img) {
  // il lato lungo conta quanto la larghezza (foto verticali); se pesa ancora troppo si rimpicciolisce finché passa
  let k = Math.min(1, 1600 / img.naturalWidth, 2000 / img.naturalHeight);
  for (;;) {
    const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    let q = 0.82, b = await toBlob(c, q);
    while (b.size > 1_400_000 && q > 0.4) { q -= 0.12; b = await toBlob(c, q); }
    if (b.size <= 1_400_000 || c.width < 400) return b;
    k *= 0.8;
  }
}
async function francobollo(img, fuoco) {
  const W = 360, H = 270, iw = img.naturalWidth, ih = img.naturalHeight;
  let sw = iw, sh = Math.round(iw * 3 / 4);
  if (sh > ih) { sh = ih; sw = Math.round(ih * 4 / 3); }
  const sx = fuoco === "sinistra" ? 0 : fuoco === "destra" ? iw - sw : Math.round((iw - sw) / 2);
  const sy = Math.round((ih - sh) / 2);
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  c.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
  return toBlob(c, 0.8);
}
function aggiornaImgEditor(n, ver) { mostraMancanze();
  const g = giornoAdmin(n); if (g) g.img_ver = ver;
  $("#ed-full").innerHTML = ver ? `<img src="/api/img/${n}/full?v=${ver}" alt="Immagine attuale">` : "Nessuna immagine";
  $("#ed-fb").innerHTML = ver ? `<span class="fb"><span class="fb-in" style="display:block"><img src="/api/img/${n}/thumb?v=${ver}" alt="Francobollo"></span></span>` : "";
  const rm = $("#btn-rimuovi"); if (rm) rm.hidden = !ver;
}
async function inviaImmagine(n, full, thumb) {
  const fd = new FormData();
  if (full) fd.append("full", full, "full");
  fd.append("thumb", thumb, "thumb");
  return api(`/api/admin/giorno/${n}/immagine`, { method: "PUT", body: fd });
}

/* ---------- render e navigazione ---------- */
async function render() {
  const v = $("#vista");
  if (S.vista === "casella") { renderTesta(); return vCasella(S.giorno); }
  v.innerHTML = S.vista === "regolamento" ? vRegolamento() : ["aiutanti", "albo", "posta", "bonus"].includes(S.vista) ? `<p class="caricamento">Caricamento…</p>` : S.vista === "profilo" ? vProfilo() : S.vista === "staff" ? await vStaff() : vCalendario();
  if (S.vista === "staff") riempiStaff();
  if (S.vista === "aiutanti") vAiutanti();
  if (S.vista === "albo") vAlbo();
  if (S.vista === "posta") vPosta();
  if (S.vista === "bonus") vBonus();
  if (S.vista === "calendario" && !S.dati.chiuso) boxMessaggi();
  if (S.vista === "profilo") mioDicembre();
}

function leggiHash() {
  const h = (location.hash || "").slice(1);
  if (/^casella-\d+$/.test(h)) { S.vista = "casella"; S.giorno = Number(h.split("-")[1]); }
  else if (["regolamento", "profilo", "staff", "calendario", "aiutanti", "albo", "posta", "bonus"].includes(h)) S.vista = h;
  else S.vista = "calendario";
}
window.addEventListener("hashchange", async () => {
  leggiHash();
  if (!S.dati) return; // il primo caricamento disegnerà la vista giusta
  // disegna subito con i dati che abbiamo, poi aggiorna in silenzio
  renderTesta(); render();
  $("#vista").focus({ preventScroll: true });
  window.scrollTo({ top: S.vista === "albo" ? 0 : Math.max(0, $(".testata").offsetHeight - 10), behavior: "smooth" });
  if (S.vista === "profilo" || S.vista === "calendario") {
    const vista = S.vista, prima = JSON.stringify(S.dati);
    try {
      const nuovi = await api(conSim("/api/stato"));
      if (S.vista !== vista || JSON.stringify(nuovi) === prima) return;
      S.dati = nuovi; renderTesta(); render();
    } catch {}
  }
});

/* ---------- eventi ---------- */
document.addEventListener("click", async (e) => {
  const sez = e.target.closest("[data-sez]");
  if (sez) { S.staffSez = sez.dataset.sez; S.staffGiorno = null; if (sez.dataset.cerca != null) S.regFiltro = { chi: "", q: sez.dataset.cerca }; render(); return; }
  const sd = e.target.closest("[data-staffday]");
  if (sd && "daAvviso" in sd.dataset) { S.staffSez = "giorni"; S.staffGiorno = Number(sd.dataset.staffday); render(); return; }
  if (sd) { S.staffGiorno = Number(sd.dataset.staffday); riempiStaff(); window.scrollTo({ top: $("#vista").offsetTop - 10 }); return; }
  const a = e.target.closest("[data-act]");
  if (!a) return;
  const act = a.dataset.act;
  if (act === "esci") { await api("/api/auth/logout", { method: "POST" }).catch(() => {}); location.hash = "calendario"; carica(); }
  if (act === "premi-senza-img") { S.staffSez = "premi"; S.filtroDoni = "senzaimg"; render(); return; }
  if (act === "lista-giorni") { S.staffGiorno = null; riempiStaff(); }
  if (act === "anteprima") { if (S.dati.oggi < a.dataset.data) { setSim(a.dataset.data); await carica(); } }
  if (act === "rimuovi-img") {
    const n = Number($("#form-giorno").dataset.n);
    try { await api(`/api/admin/giorno/${n}/immagine`, { method: "DELETE" }); toast("Immagine rimossa"); aggiornaImgEditor(n, 0); }
    catch (err) { toast(err.message); }
  }
});

document.addEventListener("input", (e) => {
  if (e.target.closest("#form-giorno")) { const m = $("#ed-mod"); if (m) m.hidden = false; }
});

document.addEventListener("change", async (e) => {
  const t = e.target;
  if (t.id === "dc") { $("#mondo").innerHTML = MONDI[t.value].map((m) => `<option>${m}</option>`).join(""); }
  if (t.name === "giusta" && $("#ed-tutte")) $("#ed-tutte").hidden = t.value !== "-1";
  if (t.id === "e-tipo") { $("#ed-sfida").hidden = t.value !== "sfida"; $("#ed-lettera").hidden = t.value !== "lettera"; }
  if (t.id === "e-img" && t.files[0]) {
    const n = Number($("#form-giorno").dataset.n);
    const url = URL.createObjectURL(t.files[0]);
    try {
      toast("Preparo l'immagine…");
      const img = await caricaImmagine(url);
      const [full, thumb] = await Promise.all([versioneGrande(img), francobollo(img, $("#e-fuoco").value)]);
      const r = await inviaImmagine(n, full, thumb);
      aggiornaImgEditor(n, r.img_ver);
      toast("Immagine caricata");
      t.value = "";
    } catch (err) { toast(err.message || "Non riesco a leggere questa immagine"); }
    finally { URL.revokeObjectURL(url); }
  }
  if (t.id === "e-fuoco") {
    const n = Number($("#form-giorno").dataset.n);
    const g = giornoAdmin(n);
    if (!g?.img_ver) return;
    try {
      const img = await caricaImmagine(`/api/img/${n}/full?v=${g.img_ver}`);
      const thumb = await francobollo(img, t.value);
      const r = await inviaImmagine(n, null, thumb);
      aggiornaImgEditor(n, r.img_ver);
      toast("Francobollo aggiornato. Ricorda di salvare.");
    } catch (err) { toast(err.message); }
  }
});

document.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  if (f.id === "form-profilo") {
    try { const ft = f.querySelector("input[name=ft]:checked");
      await putJson("/api/profilo", { pg: $("#pg").value, dc: $("#dc").value, mondo: $("#mondo").value, ...(ft ? { free_trial: ft.value === "1" } : {}) }); const primaVolta = !S.dati.utente?.pg; toast(primaVolta ? "Fatto! Ora puoi partecipare al calendario" : "Profilo salvato"); await carica(); if (primaVolta) location.hash = "calendario"; }
    catch (err) { toast(err.message); }
  }
  if (f.id === "form-giorno") {
    const n = Number(f.dataset.n);
    const giusta = f.querySelector("input[name=giusta]:checked");
    const body = {
      titolo: $("#e-titolo").value, testo: $("#e-testo").value, stato_capitolo: $("#e-stato").value,
      tipo: $("#e-tipo")?.value, etichetta: $("#e-etichetta")?.value || "", fuoco: $("#e-fuoco").value,
      lettera: $("#e-l-testo") ? { apertura: $("#e-l-ap").value, testo: $("#e-l-testo").value, firma: $("#e-l-firma").value } : null,
      domanda: $("#e-domanda")?.value || "", risposte: $("#r0") ? [0, 1, 2, 3].map((i) => $("#r" + i).value) : [], giusta: giusta ? Number(giusta.value) : null,
      rivela: $("#e-rivela") ? { testo: $("#e-rivela").value, subito: $("#e-rivela-subito").checked } : null,
    };
    try { await putJson(`/api/admin/giorno/${n}`, body); toast(n === 0 ? "Capitolo bonus salvato" : `Casella ${n} salvata`); $("#ed-mod").hidden = true; S.dati = await api(conSim("/api/stato")); }
    catch (err) { toast(err.message); }
  }
  if (f.id === "form-testi") {
    const scelta = Number(document.querySelector("input[name=tappa-bonus]:checked")?.value ?? -1);
    const tappe = [0, 1, 2, 3].map((i) => ({ s: $("#ts" + i).value, b: $("#tb" + i).value, ...(i === scelta ? { bonus: true } : {}) })).filter((t) => t.s !== "");
    const body = {
      inizio: $("#t-inizio").value, fine: $("#t-fine").value, consegna_da: $("#t-cda").value, consegna_a: $("#t-ca").value,
      marchio: $("#t-marchio").value, titolo: $("#t-titolo").value, sottotitolo: $("#t-sotto").value, intro: $("#t-intro").value,
      come_funziona: $("#t-come").value, regolamento: $("#t-reg").value, tappe,
      donazioni_da: $("#t-dda").value, donazioni_fino: $("#t-dfino").value, aiutanti_intro: $("#t-aiut").value,
      tetto: Number($("#t-tetto").value), biglietti_sfida: Number($("#t-big").value), biscotti_partecipazione: Number($("#t-bisc").value),
      posta_testi: { titolo: $("#t-ptit").value, testo: $("#t-ptes").value, esempio: $("#t-pes").value,
        prom_giorno: $("#t-pmg").value, prom_titolo: $("#t-pmt").value, prom_testo: $("#t-pmx").value },
    };
    try { await putJson("/api/admin/edizione", body); await putJson("/api/admin/invito", { link: $("#t-invito").value }); toast("Testi e date salvati"); await carica(); }
    catch (err) { toast(err.message); }
  }
});

window.addEventListener("beforeunload", (e) => { const m = $("#ed-mod"); if (m && !m.hidden) { e.preventDefault(); e.returnValue = ""; } });

$("#sim-data").addEventListener("change", (e) => { setSim(e.target.value); carica(); });
$("#sim-reset").addEventListener("click", () => { setSim(""); carica(); });

/* ---------- avvio ---------- */
(async () => {
  const q = new URLSearchParams(location.search);
  if (q.get("accesso") === "server") mostraInvito();
  else if (q.get("accesso")) toast(ACCESSO[q.get("accesso")] || "Accesso non riuscito");
  if (q.get("accesso")) history.replaceState(null, "", location.pathname + location.hash);
  leggiHash();
  try { await carica(); }
  catch (e) { $("#vista").innerHTML = `<div class="avviso"><p>${esc(e.message)}</p></div>`; }
})();

/* ---------- neve ---------- */
const cv = $("#neve"), cx = cv.getContext("2d"); let W, H, fl = [];
function size() {
  const r = cv.getBoundingClientRect(); W = cv.width = r.width * devicePixelRatio; H = cv.height = r.height * devicePixelRatio;
  fl = Array.from({ length: Math.round(r.width / 9) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 1.8 + 0.6) * devicePixelRatio, v: (Math.random() * 0.5 + 0.25) * devicePixelRatio, o: Math.random() * Math.PI * 2 }));
}
function disegna(mov) {
  cx.clearRect(0, 0, W, H); cx.fillStyle = "rgba(234,242,247,.75)";
  fl.forEach((f) => { if (mov) { f.y += f.v; f.o += 0.01; f.x += Math.sin(f.o) * 0.3; if (f.y > H) { f.y = -4; f.x = Math.random() * W; } } cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 7); cx.fill(); });
}
size();
try { new ResizeObserver(() => { size(); disegna(false); }).observe(cv); } catch { addEventListener("resize", () => { size(); disegna(false); }); }
disegna(false);
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) (function loop() { disegna(true); requestAnimationFrame(loop); })();

/* ---------- aiutanti di Tullio ---------- */
// come vede lo stato chi ha offerto
const STATO_DONO = { offerta: ["warn", "In attesa di valutazione"], accettata: ["acc", "Accettata"], ricevuta: ["ok", "Ricevuta"], rifiutata: ["", "Non accolta"] };
// come lo vede lo staff
const STATO_DONO_STAFF = { offerta: ["warn", "Da valutare"], accettata: ["acc", "Accettata, da ricevere"], ricevuta: ["ok", "Ricevuta"], rifiutata: ["err", "Non accolta"] };
const dataOra = (ms) => primo(new Date(ms).toLocaleDateString("it-IT", { day: "numeric", month: "short" }));

function campiDono(pref) {
  const cat = S.categorie || ["GIL", "Minion", "Mount", "Orchestrion roll", "Dye", "Glamour", "Fashion Accessories", "Emoticon", "Varie"];
  return `<div class="campo"><label for="${pref}-cat">Categoria</label><select id="${pref}-cat" data-cat="${pref}"><option value="">Scegli…</option>${cat.map((c) => `<option>${c}</option>`).join("")}</select></div>
    <div class="due" id="${pref}-ogg">
      <div class="campo"><label for="${pref}-desc">Nome dell'oggetto</label><input type="text" id="${pref}-desc" maxlength="100" placeholder="Es. Fat Black Chocobo"></div>
      <div class="campo"><label for="${pref}-qta">Quantità</label><input type="number" id="${pref}-qta" min="1" max="999" value="1"><span class="aiuto">Quante copie: ognuna può andare a un vincitore diverso.</span></div>
    </div>
    <div class="campo" id="${pref}-gil" hidden><label for="${pref}-gilv">Quanti GIL in tutto</label><input type="number" id="${pref}-gilv" min="${pref === "d" ? 100000 : 1}" step="1" placeholder="Es. 5000000"><span class="aiuto">${pref === "d" ? "Minimo 100.000 GIL. " : ""}Lo staff potrà dividerli tra più vincitori.</span></div>`;
}
function leggiDono(pref) {
  const categoria = $(`#${pref}-cat`).value;
  return { categoria, descrizione: $(`#${pref}-desc`).value, quantita: Number($(`#${pref}-qta`).value || 1), gil: Number($(`#${pref}-gilv`).value || 0) };
}

async function vAiutanti() {
  const v = $("#vista");
  let a;
  try { a = await api(conSim("/api/aiutanti")); } catch (e) { v.innerHTML = `<div class="avviso"><p>${esc(e.message)}</p></div>`; return; }
  if (S.vista !== "aiutanti") return;
  S.categorie = a.categorie;
  const u = S.dati.utente;
  let modulo;
  const senzaPg = connesso() && !S.dati.utente.pg && S.dati.utente.ruolo !== "admin";
  if (senzaPg && a.aperte) modulo = `<section class="pannello"><h3>Prima dicci chi sei in gioco</h3><p class="sub">Per offrire un premio serve il nome del tuo personaggio: lo staff lo usa per lo scambio in gioco, e comparirà sotto il premio se non resti anonimo.</p><a class="btn" href="#profilo">Completa il profilo</a></section>`;
  else if (a.prima) modulo = `<section class="pannello"><h3>La raccolta apre il ${dataLunga(a.da)}</h3><p class="sub">Dal ${dataLunga(a.da)} al ${dataLunga(a.fino)} potrai offrire un premio per il calendario da questa pagina. Torna a trovarci!</p></section>`;
  else if (!a.aperte) modulo = `<section class="pannello"><h3>Offerte chiuse</h3><p class="sub">Le offerte per questa edizione si sono chiuse il ${dataLunga(a.fino)}. Grazie a tutti gli aiutanti!</p></section>`;
  else if (!u) modulo = `<section class="pannello"><h3>Offri un premio</h3><p class="sub">Accedi con il tuo account Discord del server Our Elysion per registrare la tua offerta.</p><a class="btn-discord" href="/api/auth/login">Entra con Discord</a></section>`;
  else modulo = `${S.donoInviato ? `<div class="avviso vinto" role="status"><span class="stato ok">Inviata</span><p><b>Grazie, la tua offerta è arrivata!</b> Rimani in attesa: lo staff di Our Elysion la valuterà a breve. Se viene accettata, ti scriviamo su Discord per organizzare lo scambio in gioco. Se questa volta non possiamo accoglierla, grazie lo stesso: sarà per la prossima!</p></div>` : ""}
  <section class="pannello"><h3>Offri un premio</h3><p class="sub">Cerchiamo premi che facciano davvero piacere a chi li vince: una mount, un minion, un bel pezzo di glamour, oppure GIL in quantità significativa. Non serve svuotare l'inventario: meglio un dono speciale che tanti piccoli. Puoi registrare più offerte fino al ${dataLunga(a.fino)}.</p>
    <form id="form-dono">${campiDono("d")}
      <fieldset style="border:0;padding:0;margin:0 0 14px"><legend class="label" style="margin-bottom:8px">Sotto il premio, a dicembre</legend>
        <label class="scelta" for="d-nome"><input type="radio" name="d-anon" id="d-nome" value="0" checked> Mostra il mio nome: <b>${esc(u.nome)}</b></label>
        <label class="scelta" for="d-anon"><input type="radio" name="d-anon" id="d-anon" value="1"> Resta anonimo</label>
        <span class="aiuto">Lo staff vede comunque chi ha donato cosa.</span></fieldset>
      <button class="btn" type="submit">Registra l'offerta</button>
    </form></section>`;
  const mie = u && a.mie.length ? `<section class="pannello"><h3>Le tue offerte</h3><div class="doni">${a.mie.map((d) => {
    const [c, t] = STATO_DONO[d.stato];
    return `<div class="dono"><div class="dono-t"><b>${esc(d.etichetta)}</b><span class="fila">${pill(c, t)}${d.anonimo ? pill("", "Anonimo") : ""}</span></div>
      <div class="fila"><button class="btn quieto piccolo" data-act="mio-anon" data-id="${d.id}" data-v="${d.anonimo ? 0 : 1}">${d.anonimo ? "Mostra il mio nome" : "Nascondi il mio nome"}</button>
      ${d.stato === "offerta" || d.stato === "accettata" ? `<button class="btn quieto piccolo" data-act="mio-ritira" data-id="${d.id}">Ritira</button>` : ""}</div></div>`;
  }).join("")}</div>
    ${a.mie.some((d) => d.stato === "offerta" || d.stato === "accettata") ? `<p class="aiuto" style="margin-top:10px">"In attesa di valutazione": lo staff deve ancora guardarla. "Accettata": ti scriviamo su Discord per lo scambio in gioco; quando riceviamo il dono diventa "Ricevuta".</p>` : ""}</section>` : "";
  const grazie = `<section class="pannello"><h3>Grazie a</h3>${a.aiutanti.length || a.anonimi ? `<ul class="grazie">${a.aiutanti.map((n) => `<li>${SEGNO()}${esc(n)}</li>`).join("")}${a.anonimi ? `<li class="anonimi">${SEGNO()}${a.aiutanti.length ? "e " : ""}${a.anonimi === 1 ? "un aiutante anonimo" : a.anonimi + " aiutanti anonimi"}</li>` : ""}</ul>` : `<p class="sub">Ancora nessun dono ricevuto. Il primo nome potrebbe essere il tuo!</p>`}</section>`;
  v.innerHTML = `<div class="pagina-h"><span class="label">${nomeEd(S.dati.edizione)}</span><h2>Gli aiutanti di Tullio</h2>
    ${paragrafi(a.intro).map((p) => `<p>${escBr(p)}</p>`).join("")}</div>
    <div class="sotto" style="margin-top:0"><div style="display:grid;gap:24px">${modulo}${mie}</div>${grazie}</div>`;
}

// Immagine di un premio. (23/12) L'ascoltatore sta sul campo stesso e dopo il caricamento si aggiorna solo quella scheda: prima si
// ridisegnava tutta la pagina e, se intanto era aperta la finestra per scegliere l'immagine dopo, quella scelta si perdeva in silenzio.
const premiSenzaImg = (a) => a.donazioni.filter((d) => d.stato === "ricevuta" && !d.img_ver);
// Le immagini dei premi con trasparenza: WebP dove c'è, altrimenti PNG (il JPEG riempirebbe di nero)
async function blobPremio(c) {
  for (let k = 1; k > 0.3; k -= 0.2) {
    let q = c;
    if (k < 1) { q = document.createElement("canvas"); q.width = Math.round(c.width * k); q.height = Math.round(c.height * k); q.getContext("2d").drawImage(c, 0, 0, q.width, q.height); }
    let b = await new Promise((res) => q.toBlob(res, "image/webp", 0.86));
    if (!b || b.type !== "image/webp") b = await new Promise((res) => q.toBlob(res, "image/png"));
    if (b && b.size < 590_000) return b;
  }
  throw new Error("Immagine troppo pesante");
}
// Prepara l'immagine di un premio e, se riconosce lo sfondo (grigio delle icone o tinta unita), lo toglie (23/12, Altea).
// L'originale va sul server insieme: "Rimetti lo sfondo" lo fa tornare.
async function preparaImgPremio(img, togli = true) {
  const w = Math.min(800, img.naturalWidth), h = Math.round(img.naturalHeight * (w / img.naturalWidth));
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
  const fd = new FormData(), orig = await blobPremio(c);
  let tipo = "no";
  if (togli) {
    try {
      const { togliSfondo } = await import("/sfondo.js");
      const r = togliSfondo(g.getImageData(0, 0, w, h).data, w, h);
      tipo = r.tipo;
      if (r.dati) { g.putImageData(new ImageData(r.dati, w, h), 0, 0); fd.append("img", await blobPremio(c), "img"); fd.append("orig", orig, "orig"); return { fd, tolto: true, tipo }; }
    } catch (e) { console.error("Sfondo", e); } // meglio l'immagine con lo sfondo che nessuna immagine
  }
  fd.append("img", orig, "img");
  return { fd, tolto: false, tipo };
}
const bottoneSfondo = (d) => !d.img_ver ? "" : d.sfondo_tolto
  ? `<button type="button" class="btn quieto piccolo" data-act="rimetti-sfondo" data-id="${d.id}">Rimetti lo sfondo</button>`
  : `<button type="button" class="btn quieto piccolo" data-act="togli-sfondo" data-id="${d.id}">Togli lo sfondo</button>`;
// dopo un cambio si ridisegna solo la scheda di quel premio (le altre possono avere una scelta in corso)
function aggiornaImgPremio(d, ver) {
  d.img_ver = ver;
  const ora = $(`#dono-img-${d.id}`), b = $(`#sfondo-${d.id}`);
  if (ora) ora.innerHTML = `<img src="/api/img/premio/${d.id}?v=${ver}" alt="">`;
  if (b) b.innerHTML = bottoneSfondo(d);
  $(`#manca-${d.id}`)?.remove(); mostraMancanze();
}
async function caricaImgPremio(t) {
  if (!t.files[0]) return;
  const id = t.dataset.id, d = S.adminDoni?.donazioni.find((x) => String(x.id) === id), nome = d?.etichetta || "premio";
  const url = URL.createObjectURL(t.files[0]), box = $(`#dono-img-${id}`);
  if (box) box.innerHTML = `<span class="aiuto">Carico…</span>`;
  try {
    const p = await preparaImgPremio(await caricaImmagine(url));
    const r = await api(`/api/admin/donazione/${id}/immagine`, { method: "PUT", body: p.fd });
    if (d) { d.sfondo_tolto = p.tolto; aggiornaImgPremio(d, r.img_ver); }
    toast(`Immagine salvata: ${nome}${p.tolto ? " (sfondo tolto)" : ""}`);
    avvisoImmagini();
  } catch (err) {
    const ora = $(`#dono-img-${id}`);
    if (ora) ora.innerHTML = `<span class="aiuto" style="color:var(--err)">Non salvata: riprova</span>`;
    toast(`${nome}: immagine NON salvata. ${err.message || "Non riesco a leggere questa immagine"}`);
  } finally { URL.revokeObjectURL(url); }
}
// Toglie lo sfondo a un'immagine già caricata; true se l'ha tolto
async function togliSfondoPremio(d) {
  const p = await preparaImgPremio(await caricaImmagine(`/api/img/premio/${d.id}?v=${d.img_ver}`));
  if (!p.tolto) return p.tipo;
  const r = await api(`/api/admin/donazione/${d.id}/immagine`, { method: "PUT", body: p.fd });
  d.sfondo_tolto = true; aggiornaImgPremio(d, r.img_ver);
  return true;
}
async function togliSfondoTutti(b) {
  const da = S.adminDoni.donazioni.filter((d) => d.img_ver && !d.sfondo_tolto);
  let tolti = 0; const no = [], errori = [];
  b.disabled = true;
  for (const [i, d] of da.entries()) {
    b.textContent = `Tolgo gli sfondi… ${i + 1}/${da.length}`;
    try { const x = await togliSfondoPremio(d); if (x === true) tolti++; else if (x === "no") no.push(d.etichetta); } catch { errori.push(d.etichetta); }
  }
  b.disabled = false; avvisoImmagini();
  const es = $("#esito-sfondi");
  if (es) es.innerHTML = `${tolti === 1 ? "Sfondo tolto a 1 immagine" : `Sfondo tolto a ${tolti} immagini`}.${no.length ? ` Lasciate com'erano (sfondo non riconosciuto): ${esc(no.join(", "))}.` : ""}${errori.length ? ` <b>Non riuscite, riprova: ${esc(errori.join(", "))}.</b>` : ""}`;
}
function avvisoImmagini() {
  const box = $("#premi-senza-img"); if (!box) return;
  const m = premiSenzaImg(S.adminDoni);
  box.innerHTML = m.length ? `<div class="avviso" style="margin:14px 0 0"><div><b>${m.length === 1 ? "Un premio è senza immagine" : `${m.length} premi sono senza immagine`}</b>
    <p>Nell'albo e nelle storie di Instagram ${m.length === 1 ? "comparirà" : "compariranno"} senza foto: ${m.map((d) => `<b>${esc(d.etichetta)}</b>${d.assegnazioni.length ? ` (${d.assegnazioni.map((x) => `giorno ${x.giorno}`).join(", ")})` : ""}`).join(" · ")}. Si ${m.length === 1 ? "può" : "possono"} aggiungere anche dopo l'estrazione.</p></div></div>`
    : conta0(S.adminDoni) ? `<p class="aiuto" style="margin:12px 0 0">✓ Tutti i premi ricevuti hanno la loro immagine.</p>` : "";
  const da = S.adminDoni.donazioni.filter((d) => d.img_ver && !d.sfondo_tolto).length;
  box.innerHTML += `<p style="margin:12px 0 0">${da ? `<button type="button" class="btn sec piccolo" data-act="togli-sfondo-tutti">Togli lo sfondo alle immagini già caricate</button> ` : ""}<span class="aiuto" id="esito-sfondi" role="status"></span></p>`;
}
const conta0 = (a) => a.donazioni.some((d) => d.stato === "ricevuta");

async function riempiPremi() {
  const corpo = $("#staff-corpo");
  let a, giorni;
  try { [a, giorni] = await Promise.all([api("/api/admin/donazioni"), api("/api/admin/giorni").then((x) => x.giorni)]); }
  catch (e) { corpo.innerHTML = `<p class="avviso">${esc(e.message)}</p>`; return; }
  S.adminDoni = a; S.adminGiorni = giorni; S.categorie = a.categorie;
  const f = S.filtroDoni || "tutte";
  const conta = (st) => a.donazioni.filter((d) => d.stato === st).length;
  const conPremio = new Set(a.donazioni.flatMap((d) => d.assegnazioni.map((x) => x.giorno)));
  const posti = a.donazioni.reduce((s, d) => s + d.assegnazioni.reduce((t, x) => t + x.vincitori, 0), 0);
  const lista = a.donazioni.filter((d) => f === "tutte" || d.stato === f || (f === "libere" && d.stato === "ricevuta" && d.usati < d.totale) || (f === "senzaimg" && d.stato === "ricevuta" && !d.img_ver));
  const filtri = [["tutte", "Tutte", a.donazioni.length], ["offerta", "Da valutare", conta("offerta")], ["accettata", "Accettate, da ricevere", conta("accettata")], ["libere", "Ricevute da assegnare", a.donazioni.filter((d) => d.stato === "ricevuta" && d.usati < d.totale).length], ["senzaimg", "Senza immagine", premiSenzaImg(a).length], ["rifiutata", "Non accolte", conta("rifiutata")]];
  corpo.innerHTML = `<h2>Premi e aiutanti</h2><p class="intro">Le offerte della community e i premi dello staff. Raccolta della community ${a.da ? `dal ${dataLunga(a.da)} ` : ""}fino al ${dataLunga(a.fino)}${a.prima ? " (non ancora aperta)" : a.aperte ? "" : " (chiusa)"}.</p>
  <div class="stats">
    <div class="stat"><b>${conta("offerta")}</b><span>Da valutare</span></div>
    <div class="stat"><b>${conta("accettata")}</b><span>Accettate, da ricevere in gioco</span></div>
    <div class="stat"><b>${conta("ricevuta")}</b><span>Ricevute</span></div>
    <div class="stat"><b>${conPremio.size}/${giorni.length}</b><span>Giorni con premi</span></div>
    <div class="stat"><b>${posti}</b><span>Vincitori previsti in tutto</span></div>
  </div>
  <div id="premi-senza-img"></div>
  ${conta("ricevuta") ? `<p style="margin:12px 0 0"><button class="btn sec piccolo" data-act="copia-ricevuti">Copia l'elenco dei premi ricevuti (${conta("ricevuta")})</button></p>` : ""}
  <div class="fila filtri" role="group" aria-label="Filtra">${filtri.map(([k, t, n]) => `<button class="btn ${f === k ? "" : "sec"} piccolo" data-act="filtro-doni" data-f="${k}">${t} · ${n}</button>`).join("")}</div>
  <div class="doni" style="margin-top:14px">${lista.length ? lista.map((d) => cardDono(d, giorni)).join("") : `<p class="prossimamente">Nessun dono in questo elenco.</p>`}</div>
  <details class="pannello" style="margin-top:22px" ${a.donazioni.length ? "" : "open"}><summary><b>Aggiungi un premio dello staff</b> <span class="aiuto">o un dono ricevuto fuori dal sito</span></summary>
    <form id="form-dono-staff" style="margin-top:14px">${campiDono("s")}
      <div class="due"><div class="campo"><label for="s-chi">Donato da</label><select id="s-chi"><option value="">Staff di Our Elysion</option><option value="__nome">Un altro nome…</option>${a.utenti.map((x) => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join("")}</select></div>
      <div class="campo" id="s-nome-box" hidden><label for="s-nome">Nome da mostrare</label><input type="text" id="s-nome" maxlength="60"></div></div>
      <label class="scelta" for="s-anon" style="margin-bottom:14px"><input type="checkbox" id="s-anon"> Mostra come anonimo</label>
      <button class="btn" type="submit">Aggiungi come ricevuto</button>
    </form></details>`;
  corpo.querySelectorAll('[data-act-change="img-premio"]').forEach((t) => t.addEventListener("change", () => caricaImgPremio(t)));
  avvisoImmagini();
}

function cardDono(d, giorni) {
  const [c, t] = STATO_DONO_STAFF[d.stato];
  const chi = d.user_id ? `${esc(d.u_nome || "?")} <span class="aiuto">@${esc(d.u_username || "")}${d.u_pg && d.u_pg !== d.u_nome ? " · " + esc(d.u_pg) : ""}${d.u_mondo ? " · " + esc(d.u_mondo) : ""}</span>` : esc(d.donatore_nome || "Staff di Our Elysion");
  const gil = d.tipo === "gil";
  const resto = d.totale - d.usati;
  const fmt = (x) => gil ? Number(x).toLocaleString("it-IT") + " GIL" : x + (x === 1 ? " copia" : " copie");
  const ric = d.stato === "ricevuta";
  return `<div class="dono">
    <div class="dono-t"><b>${esc(d.etichetta)}</b><span class="fila">${pill(c, t)}${ric && !d.img_ver ? `<span id="manca-${d.id}">${pill("warn", "Senza immagine")}</span>` : ""}${d.anonimo ? pill("", "Anonimo") : ""}</span></div>
    <p class="dono-chi">Da ${chi}</p>
    <p class="aiuto">Sul sito: "${esc(d.pubblico)}" · registrata il ${dataOra(d.created_at)}${d.gestita_da ? " · ultima modifica: " + esc(d.gestita_da) : ""}</p>
    ${d.nota ? `<p class="dono-nota">“${esc(d.nota)}”</p>` : ""}
    <details class="dono-extra"><summary>Correggi ${gil ? "la quantità di GIL" : "nome e quantità"}</summary>
      <form class="form-rinomina" data-id="${d.id}" data-gil="${gil ? 1 : 0}" style="display:grid;gap:8px;margin-top:10px;max-width:480px">
        ${gil ? `<div class="campo" style="margin:0"><label for="rg-${d.id}">GIL in totale</label><input type="number" id="rg-${d.id}" min="1" step="1" value="${Number(d.gil) || 0}"></div>`
          : `<div class="campo" style="margin:0"><label for="rn-${d.id}">Nome dell'oggetto</label><input type="text" id="rn-${d.id}" maxlength="120" value="${esc(d.descrizione || "")}"></div>
        <div class="campo" style="margin:0"><label for="rq-${d.id}">Quante copie</label><input type="number" id="rq-${d.id}" min="1" step="1" value="${d.quantita || 1}"></div>`}
        <button class="btn sec piccolo" type="submit" style="justify-self:start">Salva la correzione</button>
        <p class="aiuto" style="margin:0">Cambia ovunque: nelle buste, nell'albo e nell'elenco dei premi. Chi l'ha offerto non riceve avvisi.</p>
      </form></details>
    <div class="fila"><label class="aiuto" for="cat-${d.id}">Categoria</label><select id="cat-${d.id}" data-act-change="categoria" data-id="${d.id}">${d.categoria ? "" : `<option value="">Da scegliere</option>`}${(S.categorie || []).map((k) => `<option ${d.categoria === k ? "selected" : ""}>${k}</option>`).join("")}</select></div>
    ${ric ? `<details class="dono-extra" ${d.img_ver ? "" : "open"}><summary>Immagine e descrizione per dopo l'estrazione</summary>
      <div class="dono-media">
        <div class="dono-img" id="dono-img-${d.id}">${d.img_ver ? `<img src="/api/img/premio/${d.id}?v=${d.img_ver}" alt="">` : `<span class="aiuto">Nessuna immagine</span>`}</div>
        <div style="display:grid;gap:8px;min-width:0">
          <label class="aiuto" for="img-${d.id}">${d.img_ver ? "Sostituisci l'immagine" : "Carica un'immagine"}</label><input type="file" id="img-${d.id}" accept="image/*" data-act-change="img-premio" data-id="${d.id}">
          <p class="aiuto" style="margin:0">Lo sfondo grigio delle icone e quello bianco si tolgono da soli.</p>
          <span id="sfondo-${d.id}">${bottoneSfondo(d)}</span>
          ${d.img_ver ? `<button type="button" class="btn quieto piccolo" data-act="togli-img-premio" data-id="${d.id}" style="justify-self:start">Togli l'immagine</button>` : ""}
          <label class="aiuto" for="det-${d.id}">Descrizione</label><textarea id="det-${d.id}" maxlength="600" style="min-height:80px" placeholder="Es. La mount più veloce di Eorzea…">${esc(d.dettagli || "")}</textarea>
          <button type="button" class="btn sec piccolo" data-act="salva-dettagli" data-id="${d.id}" style="justify-self:start">Salva la descrizione</button>
        </div></div></details>
    <div class="assegna">
      <span class="label">Nei giorni · assegnato ${fmt(d.usati)} su ${fmt(d.totale)}</span>
      ${d.assegnazioni.length ? `<ul class="ass-lista">${d.assegnazioni.map((x) => `<li><b>Giorno ${x.giorno}</b> · ${x.vincitori} ${x.vincitori === 1 ? "vincitore" : "vincitori"} · ${esc(x.etichetta)} a testa ${x.estratto ? pill("ok", "Estratto") : `<button class="btn quieto piccolo" data-act="togli-assegnazione" data-id="${x.id}">Togli</button>`}</li>`).join("")}</ul>` : ""}
      ${resto > 0 ? `<form class="form-assegna" data-id="${d.id}">
        <div class="campo"><label for="ag-${d.id}">Giorno</label><select id="ag-${d.id}">${giorni.map((g) => `<option value="${g.n}">${g.n} · ${GG[g.wd]} ${dataBreve(g.data)}${g.tipo === "sfida" ? " · sfida" : ""}</option>`).join("")}</select></div>
        <div class="campo"><label for="av-${d.id}">Vincitori</label><input type="number" id="av-${d.id}" min="1" max="50" value="1"></div>
        <div class="campo"><label for="at-${d.id}">${gil ? "GIL a testa" : "Copie a testa"}</label><input type="number" id="at-${d.id}" min="1" value="${gil ? Math.min(resto, 1000000) : 1}"></div>
        <button class="btn piccolo" type="submit">Assegna</button>
      </form><p class="aiuto">Da assegnare: ${fmt(resto)}.</p>` : `<p class="aiuto">Tutto assegnato.</p>`}
    </div>` : ""}
    <div class="fila">${d.stato === "offerta" ? `<button class="btn piccolo" data-act="dono-stato" data-id="${d.id}" data-s="accettata">Accetta</button><button class="btn quieto piccolo" data-act="dono-stato" data-id="${d.id}" data-s="rifiutata">Non accogliere</button>` : ""}
      ${d.stato === "accettata" ? `<button class="btn piccolo" data-act="dono-stato" data-id="${d.id}" data-s="ricevuta">Ricevuto in gioco</button><button class="btn quieto piccolo" data-act="dono-stato" data-id="${d.id}" data-s="offerta">Torna da valutare</button><button class="btn quieto piccolo" data-act="dono-stato" data-id="${d.id}" data-s="rifiutata">Non accogliere</button>` : ""}
      ${ric && !d.assegnazioni.length ? `<button class="btn quieto piccolo" data-act="dono-stato" data-id="${d.id}" data-s="accettata">Annulla "ricevuto"</button>` : ""}
      ${d.stato === "rifiutata" ? `<button class="btn quieto piccolo" data-act="dono-stato" data-id="${d.id}" data-s="offerta">Riapri</button>` : ""}
      <button class="btn quieto piccolo" data-act="dono-anon" data-id="${d.id}" data-v="${d.anonimo ? 0 : 1}">${d.anonimo ? "Mostra il nome" : "Rendi anonimo"}</button>
      <button class="btn quieto piccolo pericolo-testo" data-act="dono-elimina" data-id="${d.id}">Elimina</button></div>
  </div>`;
}

document.addEventListener("change", async (e) => {
  const t = e.target;
  if (t.dataset.cat) { const pf = t.dataset.cat, gil = t.value === "GIL"; $(`#${pf}-ogg`).hidden = gil; $(`#${pf}-gil`).hidden = !gil; }
  if (t.id === "s-chi") $("#s-nome-box").hidden = t.value !== "__nome";
  if (t.dataset.actChange === "categoria") {
    try { await putJson(`/api/admin/donazione/${t.dataset.id}`, { categoria: t.value }); toast("Categoria aggiornata"); riempiPremi(); }
    catch (err) { toast(err.message); }
  }
});

document.addEventListener("click", async (e) => {
  const a = e.target.closest("[data-act]");
  if (!a) return;
  const act = a.dataset.act, id = a.dataset.id;
  try {
    if (act === "filtro-doni") { S.filtroDoni = a.dataset.f; riempiPremi(); }
    if (act === "togli-assegnazione") { await api(`/api/admin/assegnazione/${id}`, { method: "DELETE" }); toast("Tolto dal giorno"); riempiPremi(); }
    if (act === "salva-dettagli") { await putJson(`/api/admin/donazione/${id}`, { dettagli: $(`#det-${id}`).value }); toast("Descrizione salvata"); }
    if (act === "togli-sfondo-tutti") { await togliSfondoTutti(a); return; }
    if (act === "togli-sfondo") {
      a.disabled = true;
      const d = S.adminDoni.donazioni.find((x) => String(x.id) === id);
      try { const x = await togliSfondoPremio(d); toast(x === true ? "Sfondo tolto" : x === "gia" ? "Ha già lo sfondo trasparente" : "Sfondo non riconosciuto: l'immagine resta com'è"); } finally { a.disabled = false; }
      return;
    }
    if (act === "rimetti-sfondo") {
      const d = S.adminDoni.donazioni.find((x) => String(x.id) === id);
      const r = await api(`/api/admin/donazione/${id}/immagine`, { method: "POST" });
      d.sfondo_tolto = false; aggiornaImgPremio(d, r.img_ver); toast("Sfondo rimesso"); return;
    }
    if (act === "togli-img-premio") { await api(`/api/admin/donazione/${id}/immagine`, { method: "DELETE" }); riempiPremi(); }
    if (act === "partecipa") {
      a.disabled = true;
      const r = await api(`/api/partecipa/${a.dataset.n}`, { method: "POST" });
      toast(msgPartecipa("Sei in gara!", r)); S.dati.lettere = r.lettere; await carica();
    }
    if (act === "vai-azione") { ($(".btn-cera") ? $("#lettera .l-sigillo") : $("#azione"))?.scrollIntoView({ behavior: "smooth", block: "center" }); }
    if (act === "suoni") {
      const nuovo = !suoniAttivi();
      try { localStorage.setItem("oe_suoni", nuovo ? "si" : "no"); } catch {}
      a.setAttribute("aria-pressed", String(nuovo)); a.textContent = nuovo ? "Suoni: sì" : "Suoni: no";
    }
    if (act === "sigilla-prova") {
      await animaSigillo(inizialiStaff());
      const w = $(".lettera-wrap"); if (w) w.outerHTML = bloccoLettera(S.casella, true);
    }
    if (act === "riapri-lettera") { const w = $(".lettera-chiusa"); if (w) w.outerHTML = bloccoLettera(S.casella); }
    if (act === "vai-lettera") { $("#lettera .l-sigillo")?.scrollIntoView({ behavior: "smooth", block: "center" }); }
    if (act === "sigilla") {
      a.disabled = true;
      const attesa = animaSigillo();
      let r;
      try { r = await api(`/api/partecipa/${a.dataset.n}`, { method: "POST" }); }
      catch (err) { annullaAnimazione(); a.disabled = false; throw err; }
      await attesa;
      toast(msgPartecipa("Lettera sigillata, sei in gara!", r)); S.dati.lettere = r.lettere; await carica();
    }
    if (act === "estrai" || act === "ripeti-estrazione") {
      if (act === "ripeti-estrazione" && a.dataset.conferma !== "1") { a.dataset.conferma = "1"; a.textContent = "Conferma: cancella i vincitori e riestrai"; a.classList.add("conferma"); return; }
      a.disabled = true;
      const r = await api(`/api/admin/estrazione/${a.dataset.n}${act === "ripeti-estrazione" ? "/ripeti" : ""}`, { method: "POST" });
      toast(`Estrazione fatta: ${r.vincitori} vincitori su ${r.partecipanti} partecipanti`); riempiEstrazioni();
    }
    if (act === "dono-stato") { await putJson(`/api/admin/donazione/${id}`, { stato: a.dataset.s }); toast(a.dataset.s === "ricevuta" ? "Segnato come ricevuto" : "Stato aggiornato"); riempiPremi(); }
    if (act === "dono-anon") { await putJson(`/api/admin/donazione/${id}`, { anonimo: a.dataset.v === "1" }); riempiPremi(); }
    if (act === "dono-elimina") {
      if (a.dataset.conferma !== "1") { a.dataset.conferma = "1"; a.textContent = "Conferma eliminazione"; a.classList.add("conferma"); return; }
      await api(`/api/admin/donazione/${id}`, { method: "DELETE" }); toast("Dono eliminato"); riempiPremi();
    }
    if (act === "mio-anon") { await putJson(`/api/donazioni/${id}`, { anonimo: a.dataset.v === "1" }); vAiutanti(); }
    if (act === "mio-ritira") {
      if (a.dataset.conferma !== "1") { a.dataset.conferma = "1"; a.textContent = "Conferma: ritira l'offerta"; return; }
      await api(`/api/donazioni/${id}`, { method: "DELETE" }); toast("Offerta ritirata"); vAiutanti();
    }
  } catch (err) { toast(err.message); }
});

document.addEventListener("submit", async (e) => {
  const f = e.target;
  if (f.id === "form-dono") {
    e.preventDefault();
    const body = { ...leggiDono("d"), anonimo: document.querySelector("input[name=d-anon]:checked")?.value === "1", };
    try { await api("/api/donazioni", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); S.donoInviato = true; vAiutanti(); }
    catch (err) { toast(err.message); }
  }
  if (f.id === "form-dono-staff") {
    e.preventDefault();
    const chi = $("#s-chi").value;
    const body = { ...leggiDono("s"), anonimo: $("#s-anon").checked, user_id: chi && chi !== "__nome" ? chi : null, donatore_nome: chi === "__nome" ? $("#s-nome").value : null };
    try { await api("/api/admin/donazioni", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); toast("Premio aggiunto al montepremi"); riempiPremi(); }
    catch (err) { toast(err.message); }
  }
});

/* ---------- albo, il mio dicembre, estrazioni ---------- */
// "La notte delle estrazioni": i vincitori dell'ultima notte sulle palline, le notti prima lungo i fili di luci.
// Dove manca la foto del premio c'è il disegno della sua categoria.
const ALBO_SIMBOLI = { "GIL": "gil", "Orchestrion roll": "roll", "Minion": "minion", "Mount": "mount", "Glamour": "abito", "Fashion Accessories": "abito", "Emoticon": "gesto" };
const ALBO_SVG = `<svg width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute"><symbol id="alb-gil" viewBox="0 0 48 48"><circle cx="24" cy="24" r="17" fill="#F4C766" stroke="#8A5A12" stroke-width="2.5"/><circle cx="24" cy="24" r="11.5" fill="none" stroke="#8A5A12" stroke-width="1.5"/><path d="M24 16v16M20 20h6a3 3 0 0 1 0 6h-4" fill="none" stroke="#8A5A12" stroke-width="2.5" stroke-linecap="round"/></symbol><symbol id="alb-roll" viewBox="0 0 48 48"><path d="M12 9h24v26a5 5 0 0 1-5 5H13a5 5 0 0 0 5-5V9" fill="#FFF7EA" stroke="#14324A" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 29V17l7-2v11" fill="none" stroke="#1576AE" stroke-width="2.5"/><circle cx="22" cy="29" r="2.8" fill="#1576AE"/><circle cx="29" cy="26" r="2.8" fill="#1576AE"/></symbol><symbol id="alb-minion" viewBox="0 0 48 48"><ellipse cx="24" cy="31" rx="10" ry="8.5" fill="#6CC3EE" stroke="#14324A" stroke-width="2.5"/><g fill="#6CC3EE" stroke="#14324A" stroke-width="2.5"><circle cx="11" cy="21" r="4"/><circle cx="19" cy="13" r="4"/><circle cx="29" cy="13" r="4"/><circle cx="37" cy="21" r="4"/></g></symbol><symbol id="alb-mount" viewBox="0 0 48 48"><path d="M13 39c-5-9-5-29 11-29s16 20 11 29h-7c5-8 5-21-4-21s-9 13-4 21Z" fill="#E8962A" stroke="#14324A" stroke-width="2.5" stroke-linejoin="round"/><g fill="#14324A"><circle cx="14" cy="21" r="1.5"/><circle cx="34" cy="21" r="1.5"/><circle cx="19" cy="14.5" r="1.5"/><circle cx="29" cy="14.5" r="1.5"/></g></symbol><symbol id="alb-abito" viewBox="0 0 48 48"><path d="M20 14a4 4 0 1 1 4 4v4L7 34a2 2 0 0 0 1 4h32a2 2 0 0 0 1-4L24 22" fill="none" stroke="#B3261E" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="alb-gesto" viewBox="0 0 48 48"><path d="M8 11h32v22H24l-8 7v-7H8Z" fill="#BDE6F7" stroke="#14324A" stroke-width="2.5" stroke-linejoin="round"/><path d="M18 24c3 4 9 4 12 0M19 18v1M29 18v1" fill="none" stroke="#14324A" stroke-width="2.8" stroke-linecap="round"/></symbol><symbol id="alb-dono" viewBox="0 0 48 48"><path d="M10 22h28v17H10Z" fill="#B3261E" stroke="#14324A" stroke-width="2.5"/><path d="M7 15h34v7H7Z" fill="#CF4A3F" stroke="#14324A" stroke-width="2.5"/><path d="M24 15v24M24 15c-3-8-12-7-10-2 1 2 6 2 10 2 4 0 9 0 10-2 2-5-7-6-10 2Z" fill="none" stroke="#F6D98A" stroke-width="2.6"/></symbol></svg>`;
// niente stelle dietro al titolo, e dietro ai nomi solo puntini appena visibili: sembravano segni di punteggiatura
const ALBO_STELLE = `<svg class="notte-stelle" viewBox="0 0 1280 900" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false"><circle cx="103" cy="79" r="2.6" opacity="0.8"/><circle cx="197" cy="379" r="1" opacity="0.35"/><circle cx="1044" cy="224" r="1" opacity="0.35"/><circle cx="893" cy="433" r="1" opacity="0.35"/><circle cx="190" cy="569" r="1" opacity="0.35"/><circle cx="1163" cy="131" r="1" opacity="0.8"/><circle cx="1198" cy="68" r="1.4" opacity="0.8"/><circle cx="1145" cy="884" r="1" opacity="0.35"/><circle cx="1174" cy="320" r="1.4" opacity="0.8"/><circle cx="389" cy="386" r="1" opacity="0.35"/><circle cx="133" cy="582" r="1" opacity="0.35"/><circle cx="880" cy="800" r="1" opacity="0.35"/><circle cx="1204" cy="469" r="1" opacity="0.35"/><circle cx="513" cy="818" r="1" opacity="0.35"/><circle cx="1080" cy="511" r="1" opacity="0.35"/><circle cx="246" cy="529" r="1" opacity="0.35"/><circle cx="85" cy="689" r="1" opacity="0.35"/><circle cx="1178" cy="813" r="1" opacity="0.35"/><circle cx="701" cy="716" r="1" opacity="0.35"/><circle cx="145" cy="865" r="1" opacity="0.35"/><circle cx="975" cy="718" r="1" opacity="0.35"/><circle cx="129" cy="753" r="1" opacity="0.35"/><circle cx="1188" cy="702" r="1" opacity="0.35"/><circle cx="587" cy="738" r="1" opacity="0.35"/><circle cx="349" cy="630" r="1" opacity="0.35"/><circle cx="125" cy="228" r="2.6" opacity="0.5"/><circle cx="269" cy="761" r="1" opacity="0.35"/><circle cx="805" cy="897" r="1" opacity="0.35"/><circle cx="345" cy="464" r="1" opacity="0.35"/><circle cx="1131" cy="290" r="2" opacity="0.5"/><circle cx="739" cy="704" r="1" opacity="0.35"/><circle cx="480" cy="679" r="1" opacity="0.35"/><circle cx="998" cy="856" r="1" opacity="0.35"/><circle cx="1164" cy="331" r="1" opacity="0.8"/><circle cx="1060" cy="637" r="1" opacity="0.35"/><circle cx="115" cy="472" r="1" opacity="0.35"/><circle cx="1150" cy="406" r="1" opacity="0.35"/><circle cx="432" cy="456" r="1" opacity="0.35"/><circle cx="5" cy="585" r="1" opacity="0.35"/><circle cx="212" cy="377" r="1" opacity="0.35"/><circle cx="149" cy="900" r="1" opacity="0.35"/><circle cx="256" cy="123" r="2.6" opacity="0.5"/><circle cx="180" cy="152" r="1" opacity="0.8"/><circle cx="706" cy="763" r="1" opacity="0.35"/><circle cx="1086" cy="375" r="1" opacity="0.35"/><circle cx="1117" cy="32" r="2.6" opacity="0.8"/><circle cx="615" cy="663" r="1" opacity="0.35"/><circle cx="733" cy="795" r="1" opacity="0.35"/><circle cx="1114" cy="802" r="1" opacity="0.35"/><circle cx="461" cy="632" r="1" opacity="0.35"/><circle cx="495" cy="842" r="1" opacity="0.35"/><circle cx="733" cy="753" r="1" opacity="0.35"/><circle cx="1244" cy="357" r="1" opacity="0.35"/><circle cx="720" cy="378" r="1" opacity="0.35"/><circle cx="214" cy="237" r="1.4" opacity="0.35"/><circle cx="1254" cy="865" r="1" opacity="0.35"/><circle cx="709" cy="823" r="1" opacity="0.35"/><circle cx="250" cy="402" r="1" opacity="0.35"/><circle cx="815" cy="479" r="1" opacity="0.35"/><circle cx="178" cy="747" r="1" opacity="0.35"/><circle cx="265" cy="33" r="1" opacity="0.8"/><circle cx="958" cy="830" r="1" opacity="0.35"/><circle cx="1257" cy="851" r="1" opacity="0.35"/><circle cx="273" cy="26" r="1" opacity="0.8"/><circle cx="215" cy="544" r="1" opacity="0.35"/><circle cx="893" cy="897" r="1" opacity="0.35"/><circle cx="62" cy="262" r="1" opacity="0.5"/><circle cx="1031" cy="251" r="2.6" opacity="0.8"/><circle cx="273" cy="67" r="2" opacity="0.5"/><circle cx="943" cy="683" r="1" opacity="0.35"/><circle cx="866" cy="851" r="1" opacity="0.35"/><circle cx="1094" cy="160" r="1.4" opacity="0.8"/><circle cx="43" cy="898" r="1" opacity="0.35"/><circle cx="1251" cy="9" r="2.6" opacity="0.35"/><circle cx="251" cy="574" r="1" opacity="0.35"/><circle cx="1066" cy="548" r="1" opacity="0.35"/><circle cx="222" cy="578" r="1" opacity="0.35"/><circle cx="1044" cy="468" r="1" opacity="0.35"/><circle cx="134" cy="458" r="1" opacity="0.35"/></svg>`;
const fotoPremio = (p) => p.immagine ? `<img src="${esc(p.immagine)}" alt="" loading="lazy" decoding="async">` : `<svg aria-hidden="true" focusable="false"><use href="#alb-${ALBO_SIMBOLI[p.categoria] || "dono"}"/></svg>`;
const mioPremio = (p) => { const u = S.dati.utente; return !!u && p.vincitori.some((v) => v.id === u.id); };
const nomiVincitori = (p) => {
  const u = S.dati.utente;
  return p.vincitori.map((v) => `<span class="nv${u && v.id === u.id ? " io" : ""}">${v.aiutante ? esc(v.nome).replace(/\S+$/, (w) => `<span class="nv-fine">${w}${SEGNO()}</span>`) : esc(v.nome)}</span>`).join(", ") || `<span class="nv nessuno">Nessun vincitore</span>`;
};
const titoloPremio = (p) => `${esc(p.etichetta)}${p.posti > 1 ? ` (x${p.posti})` : ""}`;

// Le palline suonano (23/12, idea di Altea): do, re, mi… da sinistra a destra, e oscillano smorzandosi.
const NOTE_PALLINE = [["do", 523.25], ["re", 587.33], ["mi", 659.25], ["fa", 698.46], ["sol", 783.99], ["la", 880], ["si", 987.77]];
let audioPalline = null;
function rintocco(hz) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  audioPalline ||= new Ctx();
  const c = audioPalline;
  if (c.state !== "running") c.resume().catch(() => {});
  const t = c.currentTime + 0.01, uscita = c.createGain();
  uscita.gain.value = 0.22; uscita.connect(c.destination);
  // timbro da campanella: la nota e i suoi armonici, i più acuti si spengono prima
  let ultimo;
  for (const [mult, forza, durata] of [[1, 1, 1.8], [2, 0.45, 1.1], [3.01, 0.22, 0.6], [5.4, 0.1, 0.25]]) {
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.value = hz * mult;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(forza, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + durata);
    o.connect(g).connect(uscita); o.start(t); o.stop(t + durata + 0.05);
    ultimo ||= o;
  }
  ultimo.onended = () => uscita.disconnect();
}
function suonaPallina(b, e) {
  rintocco(NOTE_PALLINE[Number(b.dataset.nota) % NOTE_PALLINE.length][1]);
  if (!b.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // parte dal lato opposto a dove la si tocca; si somma al dondolio leggero, così non fa scatti
  const q = b.getBoundingClientRect(), verso = e.clientX && e.clientX < q.left + q.width / 2 ? -1 : 1;
  b._oscilla?.cancel();
  b._oscilla = b.animate([0, 15, -12, 9, -6.5, 4, -2.5, 1.2, 0].map((g) => ({ transform: `rotate(${g * verso}deg)`, easing: "ease-in-out" })), { duration: 2600, composite: "add" });
}

// Un'immagine senza sfondo si vede intera dentro il tondo; una con lo sfondo lo riempie
document.addEventListener("load", (e) => {
  const im = e.target;
  if (im.tagName !== "IMG" || !im.closest(".sfera,.np-img,.premio-card")) return;
  try {
    const n = 40, c = document.createElement("canvas"); c.width = c.height = n;
    const g = c.getContext("2d"), k = n / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
    g.drawImage(im, (n - w) / 2, (n - h) / 2, w, h);
    const p = g.getImageData(0, 0, n, n).data; let vuoti = 0, raggio = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const a = p[(y * n + x) * 4 + 3];
      if (a < 128 && (!x || !y || x === n - 1 || y === n - 1)) vuoti++;
      if (a > 110) raggio = Math.max(raggio, Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2));
    }
    if (vuoti < (4 * n - 4) * 0.4 || !raggio) return;
    im.classList.add("trasp");
    // nel tondo: grande quanto basta perché l'oggetto ci stia tutto
    if (im.closest(".sfera")) im.style.width = im.style.height = `${Math.min(112, Math.max(86, 96 / raggio))}%`;
  } catch { /* resta com'è */ }
}, true);

function nottiPrima() {
  const a = S.albo, f = S.alboFiltro || "";
  const notti = a.giorni.slice(0, -1).reverse()
    .map((g) => ({ ...g, premi: f ? g.premi.filter((p) => p.categoria === f) : g.premi })).filter((g) => g.premi.length || !f);
  const corrente = a.anno === S.dati.edizione.anno;
  return notti.map((g) => {
    const num = corrente ? `<a class="luce l${g.n % 4}" href="#casella-${g.n}" aria-label="Apri la busta del giorno ${g.n}">${g.n}</a>` : `<span class="luce l${g.n % 4}">${g.n}</span>`;
    return `<li class="notte">${num}<div class="notte-premi">${g.premi.map((p) => `<div class="np${mioPremio(p) ? " mio" : ""}"><span class="np-img">${fotoPremio(p)}</span>
      <div class="np-t"><b>${nomiVincitori(p)}</b><span>${titoloPremio(p)}</span>${p.dettagli ? `<span>${esc(p.dettagli)}</span>` : ""}<small>${esc(p.offerto)}</small></div></div>`).join("") || `<p class="notte-vuota">Nessun premio.</p>`}</div></li>`;
  }).join("") || `<li class="notte-vuota">Nessun premio di questo tipo nelle notti precedenti.</li>`;
}

async function vAlbo() {
  const v = $("#vista");
  let a;
  try { a = await api("/api/albo" + (S.alboAnno ? `?anno=${S.alboAnno}` : "")); } catch (e) { v.innerHTML = `<div class="avviso"><p>${esc(e.message)}</p></div>`; return; }
  if (S.vista !== "albo") return;
  S.albo = a;
  const corrente = a.anno === S.dati.edizione.anno;
  const anni = a.anni.length > 1 ? `<div class="notte-filtri" role="group" aria-label="Edizione">${a.anni.map((y) => `<button type="button" aria-pressed="${y === a.anno}" data-act="albo-anno" data-anno="${y}">${y}</button>`).join("")}</div>` : "";
  if (!a.giorni.length) {
    v.innerHTML = `${ALBO_STELLE}<div class="notte-albo"><h1>Albo dei vincitori</h1>${anni}<p class="notte-sotto">${corrente ? `Ancora nessuna estrazione. I primi vincitori compariranno qui alla mezzanotte tra il ${dataLunga(S.dati.edizione.inizio).replace(/ .*/, "")} e il ${dataLunga(addGiorni(S.dati.edizione.inizio, 1))}, dopo la prima busta, e poi ogni notte fino all'ultima busta.` : "Nessuna estrazione in questa edizione."}</p></div>`;
    return;
  }
  const ult = a.giorni[a.giorni.length - 1];
  const stanotte = corrente && ult.data && addGiorni(ult.data, 1) === S.dati.oggi;
  // una pallina per ogni vincitore, anche quando il premio è lo stesso (24/12, Altea): così si suonano sempre
  const palline = ult.premi.flatMap((p) => p.vincitori.length > 1 ? p.vincitori.map((v) => ({ ...p, posti: 1, vincitori: [v] })) : [p]);
  const prima = a.giorni.slice(0, -1);
  const cat = [...new Set(prima.flatMap((g) => g.premi.map((p) => p.categoria)))].sort((x, y) => x.localeCompare(y, "it"));
  if (!cat.includes(S.alboFiltro)) S.alboFiltro = "";
  v.innerHTML = `${ALBO_SVG}${ALBO_STELLE}<div class="notte-albo">
    <span class="label">Albo dei vincitori · ${nomeEd({ anno: a.anno })}</span>
    <h1>${stanotte ? "Stanotte hanno vinto" : "L'ultima notte hanno vinto"}</h1>
    <p class="notte-sotto">${stanotte ? "Estrazione di mezzanotte, busta" : "Busta"} ${ult.data ? ([8, 11].includes(ult.n) ? "dell'" : "del ") + dataLunga(ult.data) : `del giorno ${ult.n}`}</p>
    <div class="palline"><svg class="ghirlanda" viewBox="0 0 1160 46" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M0 4Q580 46 1160 4"/></svg>
      ${palline.map((p, i) => `<div class="pallina p${i % 4}${mioPremio(p) ? " mio" : ""}"><button type="button" class="palla" data-act="pallina" data-nota="${i}" aria-label="Fai suonare la pallina: ${NOTE_PALLINE[i % NOTE_PALLINE.length][0]}"><i class="filo"></i><i class="cappuccio"></i><span class="sfera"><span>${fotoPremio(p)}</span></span></button>
        <div class="pallina-t"><b>${nomiVincitori(p)}</b><span>${titoloPremio(p)}</span>${p.dettagli ? `<span>${esc(p.dettagli)}</span>` : ""}<small>${esc(p.offerto)}</small></div></div>`).join("") || `<p class="notte-vuota">Nessun premio.</p>`}</div>
    ${anni}
    ${prima.length ? `<div class="notte-testa"><h2>Le notti precedenti</h2>${cat.length > 1 ? `<div class="notte-filtri" role="group" aria-label="Filtra per tipo di premio">${["", ...cat].map((c) => `<button type="button" aria-pressed="${c === S.alboFiltro}" data-act="albo-filtro" data-cat="${esc(c)}">${esc(c || "Tutti")}</button>`).join("")}</div>` : ""}</div>
    <ul class="notti" id="notti">${nottiPrima()}</ul>` : ""}</div>`;
}

async function mioDicembre() {
  const box = $("#mio-dicembre");
  if (!box || !connesso()) return;
  let m;
  try { m = await api("/api/mio"); } catch { return; }
  if (!$("#mio-dicembre")) return;
  const d = S.dati, ed = d.edizione;
  const giorniVinti = new Set(m.vincite.map((v) => v.giorno));
  const consolazione = m.partecipazioni.filter((n) => !giorniVinti.has(n)).length * (ed.biscotti_partecipazione || 0);
  const bonus = m.partecipazioni.length ? ed.tappe.filter((t) => d.lettere >= t.s).reduce((s, t) => s + t.b, 0) : 0;
  const tot = (d.giorni.length || 25);
  box.innerHTML = `<div class="sotto" style="margin-top:0">
    <section class="pannello"><h3>Il tuo dicembre</h3>
      <p class="sub"><span class="num">${m.partecipazioni.length}</span> ${m.partecipazioni.length === 1 ? "partecipazione" : "partecipazioni"} · <span class="num">${consolazione + bonus}</span> Biscotti di Tullio maturati${bonus ? ` (di cui ${bonus} dai traguardi)` : ""}</p>
      <div class="chips" aria-label="Giorni a cui hai partecipato">${Array.from({ length: tot }, (_, i) => i + 1).map((n) => `<span class="chip ${giorniVinti.has(n) ? "vinto" : m.partecipazioni.includes(n) ? "si" : ""}" title="${n} dicembre">${n}</span>`).join("")}</div>
      <div class="legenda" style="margin-top:10px"><span><i class="dot" style="background:var(--primary)"></i>Partecipato</span><span><i class="dot" style="background:var(--accent)"></i>Vinto</span></div>
      <p class="aiuto" style="margin-top:10px">I Biscotti vengono accreditati tutti insieme a gennaio.</p>
    </section>
    <section class="pannello"><h3>Premi vinti</h3>
      ${m.vincite.length ? `<ul class="vinti">${m.vincite.map((v) => `<li><span class="vg"><b class="num">${v.giorno}</b><span>dic</span></span><span class="vt"><b>${esc(v.etichetta)}</b><span>${esc(v.categoria)} · consegna a ${esc(d.utente.pg || "il tuo personaggio")}${d.utente.mondo ? " · " + esc(d.utente.mondo) : ""}</span>${v.consegnato ? pill("ok", "Consegnato") : v.non_ritirato ? pill("err", "Non ritirato") : pill("warn", `Da consegnare dal ${dataLunga(ed.consegna_da)} al ${dataLunga(ed.consegna_a)}`)}</span></li>`).join("")}</ul>`
        : `<p class="sub">Ancora niente. Le buste da aprire sono tante.</p>`}
    </section></div>`;
}

async function riempiEstrazioni() {
  const corpo = $("#staff-corpo");
  let a;
  try { a = await api(conSim("/api/admin/estrazioni")); } catch (e) { corpo.innerHTML = `<p class="avviso">${esc(e.message)}</p>`; return; }
  const STATI_E = { estratta: ["ok", "Estratta"], da_estrarre: ["warn", "Da estrarre"], in_corso: ["acc", "Aperta oggi"], futura: ["", "In arrivo"] };
  corpo.innerHTML = `<h2>Estrazioni</h2><p class="intro">Il sito estrae da solo ogni notte a mezzanotte. Qui vedete come è andata, e potete ripetere un'estrazione se serve (per esempio se un vincitore rinuncia prima della consegna).</p>
  ${a.classifica.length ? `<details class="pannello" style="margin-bottom:16px"><summary><b>Premi vinti per persona</b> <span class="aiuto">tetto: ${a.tetto}</span></summary>
    <ul class="grazie" style="margin-top:12px">${a.classifica.map((c) => `<li>${esc(c.nome)} · ${c.vinti}</li>`).join("")}</ul></details>` : ""}
  <div class="doni">${a.giorni.map((g) => {
    const [c, t] = STATI_E[g.stato];
    return `<div class="dono">
      <div class="dono-t"><b>Giorno ${g.n} <span class="aiuto">${GG[new Date(g.data + "T12:00:00Z").getUTCDay()]} ${dataBreve(g.data)}</span></b><span class="fila">${pill(c, t)}</span></div>
      <p class="aiuto">${g.partecipanti} ${g.partecipanti === 1 ? "partecipante" : "partecipanti"}${g.di_prova ? ` (+ ${g.di_prova} con account di prova, che non conta)` : ""} · ${g.posti} ${g.posti === 1 ? "premio" : "premi"} in palio${g.eseguita_at ? ` · estratta il ${new Date(g.eseguita_at).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} (${esc(g.eseguita_da)})` : ""}</p>
      ${g.premi.length ? `<ul class="ass-lista vinc-staff">${g.premi.map((p) => `<li><b>${esc(p.etichetta)}${p.posti > 1 ? ` (x${p.posti})` : ""}</b>
        ${p.vincitori.length ? `<ul>${p.vincitori.map((v) => `<li><span>${esc(v.nome)} <span class="aiuto">@${esc(v.username || "")}</span></span>${v.consegnato === 1 ? pill("ok", "Consegnato") : `<button class="btn quieto piccolo" data-act="riestrai-uno" data-id="${v.vincita}" data-nome="${esc(v.nome)}">Rinuncia: riestrai</button>`}</li>`).join("")}</ul>` : " → <i>nessun vincitore</i>"}</li>`).join("")}</ul>` : ""}
      ${g.log.some((l) => l.startsWith("Rinuncia")) ? `<p class="aiuto">${g.log.filter((l) => l.startsWith("Rinuncia")).map(esc).join("<br>")}</p>` : ""}
      ${g.log.some((l) => l.startsWith("Nessun")) ? `<p class="aiuto" style="color:var(--warn)">${g.log.filter((l) => l.startsWith("Nessun")).map(esc).join("<br>")}</p>` : ""}
      <div class="fila">${g.stato === "da_estrarre" ? `<button class="btn piccolo" data-act="estrai" data-n="${g.n}">Estrai ora</button>` : ""}
        ${g.stato === "estratta" ? `<button class="btn quieto piccolo pericolo-testo" data-act="ripeti-estrazione" data-n="${g.n}">Ripeti tutta l'estrazione del giorno</button>` : ""}</div>
    </div>`;
  }).join("")}</div>`;
}

document.addEventListener("submit", async (e) => {
  const f = e.target;
  if (f.id === "form-sfida") {
    e.preventDefault();
    const r = f.querySelector("input[name=r]:checked");
    if (!r) { toast("Scegli una risposta"); return; }
    try {
      const res = await api(`/api/partecipa/${f.dataset.n}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ risposta: Number(r.value) }) });
      toast(msgPartecipa("Risposta registrata!", res)); S.dati.lettere = res.lettere; await carica();
    } catch (err) { toast(err.message); }
  }
  if (f.classList.contains("form-assegna")) {
    e.preventDefault();
    const id = f.dataset.id;
    const body = { giorno: Number($(`#ag-${id}`).value), vincitori: Number($(`#av-${id}`).value), a_testa: Number($(`#at-${id}`).value) };
    try { await api(`/api/admin/donazione/${id}/assegna`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); toast(`Assegnato al giorno ${body.giorno}`); riempiPremi(); }
    catch (err) { toast(err.message); }
  }
});

/* ---------- Biscotti per Tullio ---------- */
async function riempiBiscotti() {
  const corpo = $("#staff-corpo");
  let a;
  try { a = await api("/api/admin/estrazioni/biscotti"); } catch (e) { corpo.innerHTML = `<p class="avviso">${esc(e.message)}</p>`; return; }
  S.biscotti = a;
  const n = (x) => x.toLocaleString("it-IT");
  const tot = a.lista.reduce((s, x) => s + x.totale, 0), versati = a.lista.reduce((s, x) => s + x.versato, 0), daV = a.lista.reduce((s, x) => s + x.da_versare, 0);
  corpo.innerHTML = `<h2>Biscotti per Tullio</h2>
  <p class="intro">I Biscotti del calendario vanno da soli nel saldo di Tullio di ogni giocatore, ogni notte dopo l'estrazione: ${a.per_partecipazione} per ogni giorno già estratto in cui ha partecipato senza vincere${a.bonus ? `, più ${a.bonus} dai traguardi raggiunti (${a.lettere} lettere)` : ""}. Chi vince quel giorno non riceve i biscotti di consolazione. I movimenti compaiono in Tullio come "Calendario dell'Avvento".</p>
  ${a.prova ? `<p class="avviso">Edizione di prova: non si versa niente.</p>` : !a.collegato ? `<p class="avviso">Tullio non risulta collegato: per ora non si versa niente.</p>` : ""}
  <div class="stats">
    <div class="stat"><b>${a.lista.length}</b><span>Persone</span></div>
    <div class="stat"><b>${n(versati)}</b><span>Già versati</span></div>
    <div class="stat"><b>${n(daV)}</b><span>Da versare</span></div>
  </div>
  ${a.lista.length ? `<div class="fila" style="margin-bottom:12px"><button class="btn sec piccolo" data-act="versa-biscotti" ${daV && a.collegato && !a.prova ? "" : "disabled"}>Versa adesso</button><span class="aiuto">Non serve premerlo: lo fa da solo ogni notte. Versa solo la parte non ancora versata.</span></div>
  <ul class="lista-biscotti">${a.lista.map((x) => `<li class="${x.da_versare ? "" : "fatto"}">
      <span class="lb-nome"><b>${esc(x.nome)}</b> <span class="aiuto">@${esc(x.username)} · ${x.da_versare ? `${n(x.da_versare)} da versare` : "tutto versato"}</span></span>
    <span class="lb-tot num">${n(x.versato)} / ${n(x.totale)}</span></li>`).join("")}</ul>`
  : `<p class="prossimamente">Ancora nessuna partecipazione.</p>`}`;
}

document.addEventListener("click", async (e) => {
  const b = e.target.closest('[data-act="versa-biscotti"]'); if (!b) return;
  b.disabled = true;
  try {
    const r = await api("/api/admin/estrazioni/biscotti/versa", { method: "POST" });
    toast(r.errori?.length ? `Versati ${r.versati} biscotti; non riusciti: ${r.errori.length}` : r.persone ? `Versati ${r.versati} biscotti a ${r.persone} persone` : "Niente da versare");
    riempiBiscotti();
  } catch (err) { toast(err.message); b.disabled = false; }
});

// Correzione di nome, quantità o GIL di un dono
document.addEventListener("submit", async (e) => {
  const f = e.target.closest(".form-rinomina"); if (!f) return;
  e.preventDefault();
  const id = f.dataset.id;
  const body = f.dataset.gil === "1"
    ? { gil: Number($(`#rg-${id}`).value) }
    : { descrizione: $(`#rn-${id}`).value.trim(), quantita: Number($(`#rq-${id}`).value) };
  try { await putJson(`/api/admin/donazione/${id}`, body); toast("Correzione salvata"); riempiStaff(); }
  catch (err) { toast(err.message); }
});

// Elenco dei premi ricevuti come testo: "oggetto - chi l'ha donato - mondo (in chiaro/anonimo)"
document.addEventListener("click", async (e) => {
  if (!e.target.closest('[data-act="copia-ricevuti"]')) return;
  const ricevuti = (S.adminDoni?.donazioni || []).filter((d) => d.stato === "ricevuta").slice().reverse();
  const righe = ricevuti.map((d) => {
    const chi = d.user_id ? d.u_nome || d.u_username || "?" : d.donatore_nome || "Staff di Our Elysion";
    const mondo = d.user_id ? d.u_mondo || "mondo non indicato" : "";
    return [d.etichetta, chi, mondo].filter(Boolean).join(" - ") + ` (${d.anonimo ? "anonimo" : "in chiaro"})`;
  });
  try { await navigator.clipboard.writeText(righe.join("\n")); toast(`Elenco copiato: ${righe.length} premi`); }
  catch { toast("Non riesco a copiare, riprova da un altro browser"); }
});

/* ---------- Consegne di gennaio ---------- */
async function riempiConsegne() {
  const corpo = $("#staff-corpo");
  let a;
  try { a = await api("/api/admin/estrazioni/consegne"); } catch (e) { corpo.innerHTML = `<p class="avviso">${esc(e.message)}</p>`; return; }
  S.consegne = a;
  disegnaConsegne();
}

function disegnaConsegne() {
  const corpo = $("#staff-corpo"), a = S.consegne;
  const f = S.filtroConsegne || "da";
  const q = (S.cercaConsegne || "").toLowerCase();
  const tutte = a.vincite;
  const n = (st) => tutte.filter((v) => v.consegnato === st).length;
  // raggruppa per data center → mondo → persona
  const persone = new Map();
  for (const v of tutte) {
    if (f === "da" && v.consegnato !== 0) continue;
    if (f === "fatte" && v.consegnato === 0) continue;
    if (q && ![v.nome, v.username, v.pg].some((x) => (x || "").toLowerCase().includes(q))) continue;
    if (!persone.has(v.user_id)) persone.set(v.user_id, { ...v, vincite: [] });
    persone.get(v.user_id).vincite.push(v);
  }
  const gruppi = new Map();
  for (const p of persone.values()) {
    const k = `${p.dc || "Senza data center"}|${p.mondo || "Mondo non indicato"}`;
    if (!gruppi.has(k)) gruppi.set(k, []);
    gruppi.get(k).push(p);
  }
  const filtri = [["da", "Da consegnare", n(0)], ["fatte", "Consegnate o chiuse", n(1) + n(2)], ["tutte", "Tutte", tutte.length]];
  corpo.innerHTML = `<h2>Consegne</h2>
  <p class="intro">I premi da consegnare in gioco dal ${dataLunga(a.consegna_da)} al ${dataLunga(a.consegna_a)}, raggruppati per data center e mondo così vi spostate il meno possibile. Ogni persona riceve tutti i suoi premi in un'unica consegna.</p>
  <div class="stats">
    <div class="stat"><b>${n(1)}/${tutte.length}</b><span>Premi consegnati</span></div>
    <div class="stat"><b>${n(0)}</b><span>Da consegnare</span></div>
    <div class="stat"><b>${n(2)}</b><span>Non ritirati</span></div>
  </div>
  <div class="fila filtri" role="group" aria-label="Filtra">${filtri.map(([k, t, c]) => `<button class="btn ${f === k ? "" : "sec"} piccolo" data-act="filtro-consegne" data-f="${k}">${t} · ${c}</button>`).join("")}</div>
  <div class="campo" style="max-width:360px;margin-top:12px"><label for="cerca-consegne">Cerca per nome o personaggio</label><input type="text" id="cerca-consegne" value="${esc(S.cercaConsegne || "")}" placeholder="Es. Mimi"></div>
  ${gruppi.size ? [...gruppi.entries()].map(([k, ps]) => {
    const [dc, mondo] = k.split("|");
    return `<section class="gruppo-consegne"><h3>${esc(mondo)} <span class="aiuto">${esc(dc)} · ${ps.length} ${ps.length === 1 ? "persona" : "persone"}</span></h3>
      <div class="doni">${ps.map(cardConsegna).join("")}</div></section>`;
  }).join("") : `<p class="prossimamente">${tutte.length ? "Niente in questo elenco." : "Ancora nessun vincitore."}</p>`}`;
}

function cardConsegna(p) {
  const gil = p.vincite.filter((v) => v.consegnato === 0).reduce((s, v) => s + (v.gil || 0), 0);
  const aperte = p.vincite.filter((v) => v.consegnato === 0);
  return `<div class="dono consegna">
    <div class="dono-t"><b>${esc(p.pg || "Personaggio non indicato")}</b><span class="aiuto">${esc(p.nome)} · @${esc(p.username)}</span></div>
    ${gil ? `<p class="aiuto">GIL da dare in tutto: <b>${gil.toLocaleString("it-IT")}</b></p>` : ""}
    <ul class="consegna-lista">${p.vincite.map((v) => `<li class="${v.consegnato === 1 ? "fatto" : v.consegnato === 2 ? "chiuso" : ""}">
      <label for="cv-${v.id}"><input type="checkbox" id="cv-${v.id}" data-consegna="${v.id}" ${v.consegnato === 1 ? "checked" : ""} ${v.consegnato === 2 ? "disabled" : ""}>
        <span><b>${esc(v.etichetta)}</b> <span class="aiuto">${esc(v.categoria || "")} · giorno ${v.giorno}</span>
        ${v.consegnato === 1 && v.consegnato_da ? `<span class="aiuto"> · consegnato da ${esc(v.consegnato_da)}</span>` : ""}${v.consegnato === 2 ? ` ${pill("err", "Non ritirato")}` : ""}</span></label>
      <span class="fila">${v.consegnato === 2 ? `<button class="btn quieto piccolo" data-act="riapri-consegna" data-id="${v.id}">Riapri</button>` : v.consegnato === 0 ? `<button class="btn quieto piccolo" data-act="non-ritirato" data-id="${v.id}">Non ritirato</button>` : ""}</span>
      <input type="text" class="nota-consegna" id="nc-${v.id}" data-nota="${v.id}" maxlength="200" value="${esc(v.nota || "")}" placeholder="Nota (es. glielo lascio in casa FC)" aria-label="Nota sulla consegna">
    </li>`).join("")}</ul>
    ${aperte.length > 1 ? `<button class="btn piccolo" data-act="consegna-tutto" data-ids="${aperte.map((v) => v.id).join(",")}" style="justify-self:start">Consegnato tutto</button>` : ""}
  </div>`;
}

async function aggiornaVincita(id, body) {
  await putJson(`/api/admin/estrazioni/vincita/${id}`, body);
  const v = S.consegne.vincite.find((x) => x.id === Number(id));
  if (v) Object.assign(v, body);
}

document.addEventListener("change", async (e) => {
  const t = e.target;
  try {
    if (t.dataset?.consegna) { await aggiornaVincita(t.dataset.consegna, { consegnato: t.checked ? 1 : 0 }); toast(t.checked ? "Segnato come consegnato" : "Tolto il segno"); riempiConsegne(); }
    if (t.dataset?.nota) { await aggiornaVincita(t.dataset.nota, { nota: t.value }); toast("Nota salvata"); }
  } catch (err) { toast(err.message); }
});
document.addEventListener("input", (e) => {
  if (e.target.id !== "cerca-consegne") return;
  S.cercaConsegne = e.target.value;
  const pos = e.target.selectionStart;
  disegnaConsegne();
  const el = $("#cerca-consegne"); el.focus(); el.setSelectionRange(pos, pos);
});
document.addEventListener("click", async (e) => {
  const a = e.target.closest("[data-act]");
  if (!a) return;
  try {
    if (a.dataset.act === "filtro-consegne") { S.filtroConsegne = a.dataset.f; disegnaConsegne(); }
    if (a.dataset.act === "non-ritirato") { await aggiornaVincita(a.dataset.id, { consegnato: 2 }); riempiConsegne(); }
    if (a.dataset.act === "riapri-consegna") { await aggiornaVincita(a.dataset.id, { consegnato: 0 }); riempiConsegne(); }
    if (a.dataset.act === "consegna-tutto") {
      for (const id of a.dataset.ids.split(",")) await aggiornaVincita(id, { consegnato: 1 });
      toast("Tutti i premi segnati come consegnati"); riempiConsegne();
    }
  } catch (err) { toast(err.message); }
});

/* ---------- messaggi per Tullio ---------- */
// testi del riquadro "messaggio per Tullio": quelli scritti dallo staff, altrimenti questi
const POSTA_PREDEFINITI = {
  titolo: "Un messaggio per la community",
  testo: "Lascia un messaggio a Tullio: da buon portavoce di Our Elysion, lo consegnerà a tutta la community il {data}.",
  esempio: "Caro Tullio, porta questo messaggio a tutti…",
};
// promemoria a finestra per chi non ha ancora scritto a Tullio
const PROMEMORIA_PREDEFINITI = {
  giorno: 12,
  titolo: "Hai già scritto a Tullio?",
  testo: "Tullio sta raccogliendo i messaggi per la community e li consegnerà a tutti il {data}.\n\nHai tempo fino al {fino} per affidargli il tuo: un saluto, un ricordo dell'anno, un grazie a qualcuno.",
};
const testoPosta = (k, a) => (S.dati.edizione.posta_testi?.[k] || POSTA_PREDEFINITI[k]).replaceAll("{data}", a ? dataLunga(a.pubblici_dal) : "{data}");

async function boxMessaggi() {
  let a;
  try { a = await api(conSim("/api/messaggi")); } catch { return; }
  const box = $("#box-messaggi");
  if (!box) return;
  const u = S.dati.utente;
  promemoriaMessaggi(a);
  let h = `<h3>${esc(testoPosta("titolo", a))}</h3>`;
  if (a.pubblicata) {
    const n = a.posta.length;
    box.outerHTML = `<section class="pannello posta-invito" id="box-messaggi"><h3>La posta di Tullio</h3>
      ${n ? `<p class="sub">Tullio ha appeso all'albero ${n === 1 ? "una lettera" : `${n} lettere`} per tutta la community. Tocca una busta per aprirla.</p>
      <a class="btn" href="#posta">Vai all'albero delle lettere</a>` : `<p class="sub">Quest'anno la sacca di Tullio è rimasta vuota.</p>`}</section>`;
    return;
  }
  h += paragrafi(testoPosta("testo", a)).map((t) => `<p class="sub">${esc(t)}</p>`).join("");
  if (!a.aperti) h += `<p class="prossimamente">${S.dati.oggi < a.da ? `Potrai scrivere dal ${dataLunga(a.da)}.` : "Tullio ha chiuso la sacca: i messaggi saranno consegnati domani."}</p>`;
  else if (!u) h += `<a class="btn-discord" href="/api/auth/login">Accedi per scrivere</a>`;
  else {
    const st = a.mio ? { attesa: ["warn", "In attesa di approvazione"], ok: ["ok", "Approvato"], no: ["err", "Non approvato: puoi modificarlo"] }[a.mio.stato] : null;
    h += `<form id="form-msg">
      <div class="campo"><label for="msg-tullio">Il tuo messaggio</label>
        <textarea id="msg-tullio" maxlength="500" placeholder="${esc(testoPosta("esempio", a))}">${esc(a.mio?.testo || "")}</textarea>
        <span class="aiuto" id="msg-cont">${(a.mio?.testo || "").length} / 500 caratteri · modificabile fino al ${dataLunga(a.fino)}</span></div>
      <div class="fila"><button class="btn" type="submit">${a.mio ? "Aggiorna il messaggio" : "Affida il messaggio a Tullio"}</button>${st ? pill(st[0], st[1]) : ""}
      ${a.mio ? `<button type="button" class="btn quieto piccolo" data-act="msg-elimina">Ritira</button>` : ""}</div></form>`;
  }
  box.innerHTML = h;
}

function promemoriaMessaggi(a) {
  const u = S.dati.utente, ed = S.dati.edizione, pt = ed.posta_testi || {};
  if (!u || !u.pg || a.mio || !a.aperti || $("#promemoria-msg")) return;
  const giorno = Number.isInteger(pt.prom_giorno) ? pt.prom_giorno : PROMEMORIA_PREDEFINITI.giorno;
  if (!giorno || giorniTra(ed.inizio, S.dati.oggi) + 1 < giorno) return;
  // una volta sola per edizione (con la data simulata dello staff si rivede sempre, per provarlo)
  const chiave = `oe_prom_msg_${ed.anno}`;
  if (!sim()) { try { if (localStorage.getItem(chiave)) return; localStorage.setItem(chiave, "1"); } catch {} }
  const sost = (t) => t.replaceAll("{data}", dataLunga(a.pubblici_dal)).replaceAll("{fino}", dataLunga(a.fino));
  const titolo = sost(pt.prom_titolo || PROMEMORIA_PREDEFINITI.titolo);
  const testo = paragrafi(sost(pt.prom_testo || PROMEMORIA_PREDEFINITI.testo));
  document.body.insertAdjacentHTML("beforeend", `<dialog class="foglio-lettera promemoria-msg" id="promemoria-msg" aria-labelledby="pm-tit">
    <div class="fl-carta svela"><span class="label">Dalla sacca di Tullio</span><h3 id="pm-tit">${esc(titolo)}</h3>
      ${testo.map((t) => `<p class="fl-testo">${esc(t)}</p>`).join("")}</div>
    <div class="fl-azioni"><button type="button" class="btn sec piccolo" data-act="prom-dopo">Più tardi</button>
      <button type="button" class="btn piccolo" data-act="prom-scrivi" autofocus>Scrivi il messaggio</button></div></dialog>`);
  const d = $("#promemoria-msg");
  d.addEventListener("close", () => d.remove());
  d.addEventListener("click", (e) => {
    if (e.target === d || e.target.closest('[data-act="prom-dopo"]')) d.close();
    if (e.target.closest('[data-act="prom-scrivi"]')) {
      d.close();
      const box = $("#box-messaggi"); box?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
      setTimeout(() => $("#msg-tullio")?.focus({ preventScroll: true }), 450);
    }
  });
  setTimeout(() => { if (d.isConnected && !d.open) d.showModal(); }, 600);
}

async function riempiMessaggi() {
  const corpo = $("#staff-corpo");
  let a;
  try { a = await api("/api/admin/extra/messaggi"); } catch (e) { corpo.innerHTML = `<p class="avviso">${esc(e.message)}</p>`; return; }
  S.messaggi = a;
  const f = S.filtroMsg || "attesa";
  const n = (st) => a.messaggi.filter((x) => x.stato === st).length;
  const lista = a.messaggi.filter((x) => f === "tutti" || x.stato === f);
  const STM = { attesa: ["warn", "Da approvare"], ok: ["ok", "Approvato"], no: ["err", "Nascosto"] };
  corpo.innerHTML = `<h2>Messaggi per Tullio</h2>
  <p class="intro">I giocatori scrivono dal ${dataLunga(a.da)} al ${dataLunga(a.fino)}; il ${dataLunga(a.pubblici_dal)} i messaggi approvati compaiono a tutti come "La posta di Tullio". Se qualcuno modifica un messaggio, torna da approvare.</p>
  <div class="fila filtri" role="group">${[["attesa", "Da approvare", n("attesa")], ["ok", "Approvati", n("ok")], ["no", "Nascosti", n("no")], ["tutti", "Tutti", a.messaggi.length]].map(([k, t, c]) => `<button class="btn ${f === k ? "" : "sec"} piccolo" data-act="filtro-msg" data-f="${k}">${t} · ${c}</button>`).join("")}
    ${n("ok") ? `<button class="btn quieto piccolo" data-act="copia-msg">Copia gli approvati</button><a class="btn quieto piccolo" href="#posta">Anteprima dell'albero</a>` : ""}</div>
  <div class="doni" style="margin-top:14px">${lista.length ? lista.map((x) => `<div class="dono">
    <div class="dono-t"><b style="font-size:18px">${esc(x.nome)} <span class="aiuto">@${esc(x.username)}</span></b>${pill(...STM[x.stato])}</div>
    <p class="msg-testo">${esc(x.testo)}</p>
    <div class="fila">${x.stato !== "ok" ? `<button class="btn piccolo" data-act="msg-stato" data-id="${x.user_id}" data-s="ok">Approva</button>` : ""}
      ${x.stato !== "no" ? `<button class="btn quieto piccolo" data-act="msg-stato" data-id="${x.user_id}" data-s="no">Nascondi</button>` : ""}
      ${x.moderato_da ? `<span class="aiuto">da ${esc(x.moderato_da)}</span>` : ""}</div></div>`).join("") : `<p class="prossimamente">Nessun messaggio in questo elenco.</p>`}</div>
  <h3 style="margin-top:30px">Lettere riportate da Tullio</h3>
  <p class="intro">Lettere scritte dallo staff con la voce di Tullio, per esempio i messaggi lasciati nel libro dei visitatori in gioco. Compaiono sull'albero insieme ai messaggi approvati, con la firma che scegli.</p>
  <div class="doni">${(a.tullio || []).map((x) => `<form class="dono form-tullio" data-id="${x.id}">
    <div class="campo"><label for="lt-t-${x.id}">Testo</label><textarea id="lt-t-${x.id}" maxlength="2000" style="min-height:150px">${esc(x.testo)}</textarea></div>
    <div class="campo"><label for="lt-f-${x.id}">Firma</label><input type="text" id="lt-f-${x.id}" maxlength="80" value="${esc(x.firma || "")}" placeholder="Tullio Astulio"></div>
    <div class="fila"><button class="btn piccolo" type="submit">Salva</button><button type="button" class="btn quieto piccolo" data-act="lt-togli" data-id="${x.id}">Togli dall'albero</button>
      <span class="aiuto">aggiunta da ${esc(x.creato_da || "staff")}</span></div></form>`).join("")}
    <form class="dono form-tullio" data-id="">
      <div class="campo"><label for="lt-t-nuova">Nuova lettera</label><textarea id="lt-t-nuova" maxlength="2000" style="min-height:120px" placeholder="Nel libro dei visitatori ho trovato queste righe…"></textarea><span class="aiuto">Una riga vuota per andare a capo con un nuovo paragrafo.</span></div>
      <div class="campo"><label for="lt-f-nuova">Firma</label><input type="text" id="lt-f-nuova" maxlength="80" placeholder="Tullio Astulio"></div>
      <div class="fila"><button class="btn piccolo" type="submit">Appendi all'albero</button></div></form></div>`;
}

/* ---------- albero delle lettere ---------- */
// Sagoma dell'abete in un riquadro 100 × 120: quattro palchi sovrapposti.
const PALCHI = [[10, 38, 17], [24, 60, 28], [42, 80, 38], [60, 99, 47]];
function larghezzaAlbero(y) {
  let w = 0;
  for (const [t, b, hw] of PALCHI) if (y >= t && y <= b) w = Math.max(w, hw * (y - t) / (b - t));
  return w;
}
function semeCasuale(seed) { let x = seed >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }
function hashTesto(t) { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0).toString(36); }

// Palline di vetro: posizione e colore. Le lettere girano al largo.
const PALLE_ALBERO = [[35.5, 37, 0], [64, 37.5, 1], [25.5, 59, 2], [74.5, 59, 0], [41, 57, 1], [59, 65, 2], [15.5, 79, 1], [84.5, 79, 2], [30, 80, 0], [69.5, 77, 1], [6.5, 98, 0], [93.5, 98, 1], [20, 99, 2], [80, 98.5, 0], [50, 97, 1]];
// Dentro la sagoma? Esclude le "tacche" tra i festoni in fondo a ogni palco e lascia un piccolo margine dal bordo.
function dentroAlbero(x, y) {
  let w = -1;
  for (const [t, b, hw] of PALCHI) if (y >= t && y <= b - 3.6) w = Math.max(w, hw * (y - t) / (b - t));
  return Math.abs(x - 50) <= w + 3; // un angolo può sporgere appena sulle punte dei rami
}
// La busta (larga d, alta d·0,75, appesa: sporge 30% sopra e 70% sotto il punto, ruotata fino a ±9°) sta tutta dentro?
function bustaDentro(x, y, d) {
  const h = d * 0.75, mx = d * 0.58, top = y - h * 0.34, bot = y + h * 0.74;
  for (const [px, py] of [[x - mx, top], [x + mx, top], [x - mx, bot], [x + mx, bot], [x, top - d * 0.15], [x - mx, y], [x + mx, y]])
    if (!dentroAlbero(px, py)) return false;
  return true;
}
// Posti per n buste: griglia sfalsata dentro la sagoma, con buste il più grandi possibile
// (mai più piccole di dMin, la misura minima che si riesce a toccare sullo schermo).
function postiLettere(n, dMin = 4) {
  if (!n) return { posti: [], dim: 0 };
  let libere = true; // finché c'è posto, non coprire le palline
  const prova = (d) => {
    const cand = [];
    let riga = 0;
    for (let y = 21; y <= 98; y += d * 0.98, riga++) {
      const passo = d * 1.16, off = riga % 2 ? passo / 2 : 0;
      for (let x = 50 - 48 + off; x <= 98; x += passo) if (bustaDentro(x, y, d) && (!libere || !PALLE_ALBERO.some(([a, b]) => Math.abs(x - a) < d * 0.5 + 2.2 && Math.abs(y + d * 0.15 - b) < d * 0.4 + 2.6))) cand.push({ x, y });
    }
    return cand;
  };
  let d = Math.min(12, 60 / Math.sqrt(n)), cand = prova(d);
  // un po' più posti del necessario, così le buste si spargono in modo naturale invece di formare una griglia piena
  while (cand.length < Math.ceil(n * 1.18) && d > dMin) { d = Math.max(dMin, d - 0.25); cand = prova(d); }
  if (cand.length < n) { libere = false; d = Math.max(dMin, d); cand = prova(d); }
  // se proprio non bastano, le ultime si appendono sui posti già usati, un po' spostate
  const rnd = semeCasuale(n * 7919);
  const scelti = [];
  if (cand.length >= n) {
    // sceglie n posti ben distanziati: ogni volta il più lontano da quelli già presi (contano di più le distanze in largo)
    const lontano = (p, q) => ((p.x - q.x) / 1.15) ** 2 + (p.y - q.y) ** 2;
    const liberi = cand.map((p) => ({ p, d: Infinity }));
    let k = Math.floor(liberi.length / 2);
    for (let i = 0; i < n; i++) {
      const [{ p }] = liberi.splice(k, 1); scelti.push(p); k = 0;
      liberi.forEach((c, j) => { c.d = Math.min(c.d, lontano(c.p, p)); if (c.d > liberi[k].d) k = j; });
    }
  } else {
    for (let i = 0; i < n; i++) scelti.push(cand[i % Math.max(1, cand.length)] || { x: 50, y: 60 });
  }
  const posti = scelti.map((p) => {
    // piccolo spostamento casuale, ma solo se la busta resta dentro
    let q = p;
    for (let k = 0; k < 4; k++) {
      const t = { x: p.x + (rnd() - 0.5) * d * 0.25, y: p.y + (rnd() - 0.5) * d * 0.2 };
      if (bustaDentro(t.x, t.y, d)) { q = t; break; }
    }
    return { x: q.x, y: q.y, r: Math.round((rnd() - 0.5) * 14), dur: (3.2 + rnd() * 2.4).toFixed(2), rit: (rnd() * -4).toFixed(2) };
  });
  // mescola i posti così le lettere non seguono l'ordine di arrivo
  for (let i = posti.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [posti[i], posti[j]] = [posti[j], posti[i]]; }
  return { posti, dim: d };
}

// Fiocchi di neve che scendono davanti all'albero (solo decorazione)
function neveScena(n = 26) {
  const rnd = semeCasuale(77);
  let h = "";
  for (let i = 0; i < n; i++) h += `<i style="left:${(rnd() * 100).toFixed(1)}%;--s:${(2 + rnd() * 4).toFixed(1)}px;--d:${(7 + rnd() * 9).toFixed(1)}s;--r:${(-rnd() * 16).toFixed(1)}s;--x:${((rnd() - 0.5) * 40).toFixed(0)}px"></i>`;
  return `<div class="neve-scena" aria-hidden="true">${h}</div>`;
}

// L'albero (ridisegnato il 23/12, Altea): rami a ciuffi sovrapposti, ghirlande di luci, palline di vetro, stella e regali.
function svgAlbero() {
  const rnd = semeCasuale(25), f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2);
  // ciuffi d'abete, dal basso verso l'alto: ogni palco copre l'attacco di quello sotto
  let rami = "";
  for (let i = PALCHI.length - 1; i >= 0; i--) {
    const [t, b, hw] = PALCHI[i], passoY = 3.7, righe = Math.round((b - t - 5) / passoY);
    for (let k = 0; k <= righe; k++) {
      const y = b - 8 - k * passoY, w = Math.max(0, hw * (y + 5 - t) / (b - t) - 1.5), n = Math.max(1, Math.round((w * 2) / 5.6));
      for (let j = 0; j <= n; j++) {
        // dai lati verso il centro, così le punte esterne restano dietro
        const l = j % 2 ? n - (j >> 1) : j >> 1, q = n ? (l / n) * 2 - 1 : 0;
        const x = 50 + q * w + (rnd() - 0.5) * 0.9, sc = 0.82 + (i * 0.07) + rnd() * 0.12;
        // più chiaro verso le punte, più scuro sotto il palco di sopra
        const tono = Math.min(4, Math.max(0, Math.round(k * 0.62 + (rnd() - 0.5) * 1.3 + (i > 0 && k > righe * 0.55 ? 1 : 0))));
        const dove = `transform="translate(${f1(x)} ${f1(y + Math.abs(q) * 1.6 + rnd() * 0.6)}) rotate(${f1(-q * 34 + (rnd() - 0.5) * 7)}) scale(${f2(sc)})"`;
        rami += `<use href="#ab-ciuffo" class="t${tono}" ${dove}/>`;
        if (k === 0) rami += `<use href="#ab-neve" ${dove}/>`; // un velo di neve sulle punte in fondo a ogni palco
      }
    }
  }
  // ghirlande: un filo dorato che scende da un lato all'altro, con le lampadine a distanza regolare
  let fili = ""; const lampade = ["", "", ""];
  [[27, 30.5, 3.4], [44, 48.5, 4.6], [62, 67, 5.6], [82, 87, 6.4]].forEach(([ya, yb, sag], i) => {
    if (i % 2) [ya, yb] = [yb, ya];
    const xa = 50 - larghezzaAlbero(ya) - 0.4, xb = 50 + larghezzaAlbero(yb) + 0.4, cx = 50, cy = (ya + yb) / 2 + sag * 2;
    fili += `<path d="M${f1(xa)} ${f1(ya)}Q${cx} ${f1(cy)} ${f1(xb)} ${f1(yb)}"/>`;
    const n = Math.round((xb - xa) / 5.2);
    for (let j = 0; j <= n; j++) {
      const u = j / n, v = 1 - u, x = v * v * xa + 2 * v * u * cx + u * u * xb, y = v * v * ya + 2 * v * u * cy + u * u * yb;
      const c = j % 3;
      lampade[c] += `<circle cx="${f1(x)}" cy="${f1(y + 0.7)}" r="2.6" fill="url(#ab-g${c})"/><circle cx="${f1(x)}" cy="${f1(y + 0.7)}" r=".78" class="lampada"/>`;
    }
  });
  // palline appese alle punte dei palchi (dove le lettere non arrivano) e qualcuna tra i rami
  const palle = PALLE_ALBERO
    .map(([x, y, c]) => `<use href="#ab-palla" x="${x}" y="${y}" class="v${c}"/>`).join("");
  return `<svg class="albero-svg" viewBox="0 0 100 120" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <radialGradient id="ab-g0"><stop offset="0" stop-color="#FFE7A8" stop-opacity=".95"/><stop offset="1" stop-color="#FFC24A" stop-opacity="0"/></radialGradient>
      <radialGradient id="ab-g1"><stop offset="0" stop-color="#FFD0B0" stop-opacity=".95"/><stop offset="1" stop-color="#F2704A" stop-opacity="0"/></radialGradient>
      <radialGradient id="ab-g2"><stop offset="0" stop-color="#DDF3FF" stop-opacity=".95"/><stop offset="1" stop-color="#6CC3EE" stop-opacity="0"/></radialGradient>
      <radialGradient id="ab-alone"><stop offset="0" stop-color="#FFD77A" stop-opacity=".7"/><stop offset=".45" stop-color="#F2B45E" stop-opacity=".2"/><stop offset="1" stop-color="#F2B45E" stop-opacity="0"/></radialGradient>
      <symbol id="ab-ciuffo" overflow="visible"><path class="ab-c" d="M0-3C3-1 5.2 2.4 5.7 6.8L3.9 5.5 4.1 9 2 7.2 0 11.2-2 7.2-4.1 9-3.9 5.5-5.7 6.8C-5.2 2.4-3-1 0-3Z"/><path class="ab-n" d="M0-1V8.6M.4 1 3.2 6.8M-.4 1-3.2 6.8"/></symbol>
      <symbol id="ab-neve" overflow="visible"><path class="ab-f" d="M5.7 6.8 3.9 5.5 3.7 4.6Q4.9 4.6 5.45 5.4ZM4.1 9 2 7.2 2 6.1Q3.3 6 3.97 7.1ZM0 11.2-2 7.2Q-1.2 7.7-.7 7.1 0 8 .7 7.1 1.2 7.7 2 7.2ZM-4.1 9-2 7.2-2 6.1Q-3.3 6-3.97 7.1ZM-5.7 6.8-3.9 5.5-3.7 4.6Q-4.9 4.6-5.45 5.4Z"/></symbol>
      <symbol id="ab-palla" overflow="visible"><path d="M0-4.2V-2.4" stroke="#E9D7B0" stroke-width=".3"/><rect x="-.75" y="-2.9" width="1.5" height="1" rx=".25" fill="#E8B04B"/><circle r="2.3"/><path d="M1.5-1.75A2.3 2.3 0 0 1-1.6 1.65 2.7 2.7 0 0 0 1.5-1.75Z" fill="#000" opacity=".22"/><ellipse cx="-.8" cy="-.9" rx=".62" ry=".42" transform="rotate(-40 -.8 -.9)" fill="#fff" opacity=".75"/></symbol>
    </defs>
    <ellipse cx="50" cy="112.5" rx="35" ry="3.4" fill="#0A1824" opacity=".28"/>
    <path d="M45.8 96h8.4l1.3 15.6q-5.5 2-11 0Z" class="tronco"/><path d="M48 97.5 47.4 111M51.6 97.5l.7 13.6" stroke="#4E2F18" stroke-width=".5"/>
    <g class="rami">${rami}</g>
    <g class="fili">${fili}</g>
    ${lampade.map((l, i) => `<g class="lampade l${i}">${l}</g>`).join("")}
    ${palle}
    <g class="regali">
      <g transform="translate(20 105.5)"><rect width="13" height="9" rx=".6" fill="#B3261E"/><rect x="5.4" width="2.2" height="9" fill="#F6D98A"/><rect x="-.6" y="-2" width="14.2" height="2.8" rx=".5" fill="#CF4A3F"/><rect x="5.4" y="-2" width="2.2" height="2.8" fill="#F6D98A"/><path d="M6.5-2C4.7-5.6 1.2-4.9 2.2-3 2.8-2 5-1.9 6.5-2ZM6.5-2C8.3-5.6 11.8-4.9 10.8-3 10.2-2 8-1.9 6.5-2Z" fill="none" stroke="#F6D98A" stroke-width=".9"/></g>
      <g transform="translate(34.4 108)"><rect width="8.4" height="7" rx=".5" fill="#6CC3EE"/><rect x="3.4" width="1.6" height="7" fill="#FFF7EA"/><rect y="2.7" width="8.4" height="1.6" fill="#FFF7EA"/></g>
      <g transform="translate(58.5 107)"><rect width="9.6" height="8" rx=".5" fill="#E8962A"/><rect x="3.9" width="1.8" height="8" fill="#B3261E"/><rect x="-.5" y="-1.8" width="10.6" height="2.4" rx=".5" fill="#F2B45E"/><rect x="3.9" y="-1.8" width="1.8" height="2.4" fill="#B3261E"/><path d="M4.8-1.8C3.4-4.6.8-4 1.6-2.6 2-1.9 3.6-1.7 4.8-1.8ZM4.8-1.8C6.2-4.6 8.8-4 8-2.6 7.6-1.9 6-1.7 4.8-1.8Z" fill="none" stroke="#B3261E" stroke-width=".8"/></g>
      <g transform="translate(70.5 101.5)"><path d="M3.4 2.6C-.6 5.6-1.4 13.6 1 14.2h11.6C15 13.6 14.2 5.6 10.2 2.6Z" fill="#A9774A"/><path d="M10.2 2.6c4 3 4.8 11 2.4 11.6H9.4C12 11 12 6 10.2 2.6Z" fill="#000" opacity=".14"/><path d="M3.6-.4 7.6-1.8l.9 3.6-4 1ZM7.4-.9l4 .9-.9 3.2-3.8-.7Z" fill="#FFF7EA" stroke="#D9C7A6" stroke-width=".3"/><path d="M2.8 1.8q4 1.7 8 0l.4 1.5q-4.4 1.9-8.8 0Z" fill="#7C5230"/><circle cx="6.8" cy="8.4" r="2.1" fill="#D79A55"/><circle cx="6.1" cy="7.9" r=".35" fill="#5B3317"/><circle cx="7.5" cy="8.2" r=".35" fill="#5B3317"/><circle cx="6.7" cy="9.3" r=".35" fill="#5B3317"/></g>
    </g>
    <g transform="translate(0 -5)"><circle cx="50" cy="8.4" r="13" fill="url(#ab-alone)" class="alone"/>
    <path d="M50 .8l2.35 5.1 5.55.65-4.1 3.85 1.1 5.5L50 13.2l-4.9 2.7 1.1-5.5-4.1-3.85 5.55-.65Z" fill="#F6C65A" stroke="#D8922B" stroke-width=".35" stroke-linejoin="round"/>
    <path d="M50 .8 47.65 5.9 50 8.6ZM57.9 6.55 52.35 5.9 50 8.6ZM54.9 15.9 53.8 10.4 50 8.6ZM45.1 15.9 50 13.2V8.6ZM42.1 6.55l4.1 3.85L50 8.6Z" fill="#FFE9A9" opacity=".85"/></g>
  </svg>`;
}
// Paesaggio dietro all'albero: cielo, abeti lontani e colline innevate, larghi quanto la scena
function svgPaesaggio() {
  const rnd = semeCasuale(41);
  let stelle = "", bosco = "";
  for (let i = 0; i < 70; i++) stelle += `<circle cx="${(rnd() * 200).toFixed(1)}" cy="${(rnd() * 82).toFixed(1)}" r="${(0.16 + rnd() * rnd() * 0.5).toFixed(2)}" opacity="${(0.3 + rnd() * 0.6).toFixed(2)}"/>`;
  for (let i = 0; i < 26; i++) {
    const x = i * 8 + (rnd() - 0.5) * 5, h = 13 + rnd() * 13, y = 104 + Math.sin(x / 22) * 2.4, w = h * 0.27;
    bosco += `<path d="M${x.toFixed(1)} ${(y - h).toFixed(1)}l${(w * 0.62).toFixed(1)} ${(h * 0.42).toFixed(1)}h${(-w * 0.2).toFixed(1)}l${(w * 0.58).toFixed(1)} ${(h * 0.58).toFixed(1)}h${(-w * 2).toFixed(1)}l${(w * 0.58).toFixed(1)} ${(-h * 0.58).toFixed(1)}h${(-w * 0.2).toFixed(1)}Z"/>`;
  }
  return `<svg class="paesaggio" viewBox="0 0 200 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="#EAF2F7">${stelle}</g>
    <g fill="#1C4258">${bosco}</g>
    <path d="M0 105Q28 95 62 103T128 101 200 104V130H0Z" fill="#7FA3B8"/><path d="M0 113Q40 103 92 110T200 109V130H0Z" fill="#BFD5E1"/><path d="M0 120Q60 111 110 116T200 117V130H0Z" fill="#EAF2F7"/></svg>`;
}
const SVG_BUSTA = `<svg viewBox="0 0 40 30" aria-hidden="true"><path class="cordino" d="M20 -14V3"/><rect class="carta" x="1" y="3" width="38" height="26" rx="1.5"/><path class="lembo" d="M1.5 4L20 18 38.5 4"/><circle class="ceralacca" cx="20" cy="17" r="3.4"/></svg>`;

function letteLeggi(anno) { try { return new Set(JSON.parse(localStorage.getItem("oe_lette_" + anno) || "[]")); } catch { return new Set(); } }
function letteSalva(anno, set) { try { localStorage.setItem("oe_lette_" + anno, JSON.stringify([...set])); } catch {} }

async function vPosta() {
  const v = $("#vista");
  let a;
  try { a = await api(conSim("/api/messaggi")); } catch (e) { v.innerHTML = `<p class="avviso">${esc(e.message)}</p>`; return; }
  if (S.vista !== "posta") return;
  const anno = S.dati.edizione.anno;
  const staff = S.dati.utente?.ruolo === "admin";
  const indietro = `<a class="indietro" href="#calendario">← Torna al calendario</a>`;
  if (!a.pubblicata && !staff) {
    v.innerHTML = `${indietro}<div class="pannello sigillata-box"><span class="label">La posta di Tullio</span>
      <h2>Tullio sta ancora raccogliendo le lettere</h2><p style="color:var(--muted)">Le appenderà all'albero il ${dataLunga(a.pubblici_dal)}, per tutta la community.</p></div>`;
    return;
  }
  const posta = a.posta;
  S.posta = { anno, posta, chiavi: posta.map((x) => hashTesto(x.nome + "\u0000" + x.testo)), aperta: -1 };
  const lette = letteLeggi(anno);
  // misura minima toccabile: 22 px sulla larghezza reale dell'albero
  const largo = Math.min(680, (v.clientWidth || 360) - 16);
  const { posti, dim } = postiLettere(posta.length, Math.min(9, (22 / largo) * 100));
  const buste = posta.map((x, i) => {
    const p = posti[i];
    return `<button type="button" class="busta-albero ${lette.has(S.posta.chiavi[i]) ? "letta" : ""}" data-lettera="${i}"
      style="left:${p.x.toFixed(2)}%;top:${((p.y / 120) * 100).toFixed(2)}%;width:${dim.toFixed(2)}%;--r:${p.r}deg;--c:${i % 4};--dur:${p.dur}s;--rit:${p.rit}s;--i:${Math.min(i, 40)}"
      aria-label="Lettera di ${esc(x.nome)}"><span class="oscilla">${SVG_BUSTA}</span></button>`;
  }).join("");
  const anteprima = !a.pubblicata ? `<div class="avviso"><span class="stato">Anteprima</span><p><b>Solo lo staff vede l'albero adesso.</b> I giocatori lo vedranno dal ${dataLunga(a.pubblici_dal)}, con i messaggi approvati a quel momento.</p></div>` : "";
  v.innerHTML = `${indietro}${anteprima}
  <div class="posta-testa"><span class="label">${esc(S.dati.edizione.marchio || "Calendario dell'Avvento")} ${anno}</span>
    <h2>La posta di Tullio</h2>
    <p class="intro">${posta.length ? `Tullio, portavoce di Our Elysion, ha appeso all'albero ${posta.length === 1 ? "la lettera che gli avete affidato" : `le ${posta.length} lettere che gli avete affidato`}. Tocca una busta per leggerla.` : "Quest'anno la sacca di Tullio è rimasta vuota."}</p>
    ${posta.length ? `<p class="aiuto" id="conta-lette"></p>` : ""}</div>
  <div class="albero-scena">${svgPaesaggio()}${neveScena()}<div class="albero">${svgAlbero()}${buste}</div></div>
  ${posta.length ? `<details class="pannello tutte-lettere"><summary><b>Leggile tutte in fila</b></summary>
    <ul class="posta-lista">${posta.map((x) => `<li><p>${esc(x.testo)}</p><span class="aiuto">${esc(x.nome)}${x.aiutante ? SEGNO() : ""}</span></li>`).join("")}</ul></details>` : ""}
  <dialog class="foglio-lettera" id="foglio-lettera" aria-labelledby="fl-chi">
    <div class="fl-carta">
      <span class="label" id="fl-num"></span>
      <p class="fl-testo" id="fl-testo"></p>
      <p class="fl-firma" id="fl-chi"></p>
    </div>
    <div class="fl-azioni">
      <button type="button" class="btn sec piccolo" data-act="lettera-prec" aria-label="Lettera precedente">←</button>
      <button type="button" class="btn piccolo" data-act="lettera-chiudi">Rimetti nella busta</button>
      <button type="button" class="btn sec piccolo" data-act="lettera-succ" aria-label="Lettera successiva">→</button>
    </div>
  </dialog>`;
  contaLette();
  $("#foglio-lettera").addEventListener("close", () => {
    const i = S.posta.aperta; S.posta.aperta = -1;
    $(`[data-lettera="${i}"]`)?.focus({ preventScroll: true });
  });
  $("#foglio-lettera").addEventListener("click", (e) => { if (e.target.id === "foglio-lettera") e.target.close(); });
}
function contaLette() {
  const el = $("#conta-lette"); if (!el || !S.posta) return;
  const lette = letteLeggi(S.posta.anno);
  const k = S.posta.chiavi.filter((c) => lette.has(c)).length, n = S.posta.chiavi.length;
  el.textContent = k === 0 ? "" : k === n ? `Le hai lette tutte: grazie da parte di Tullio!` : `Ne hai aperte ${k} su ${n}.`;
}
function apriLettera(i) {
  const P = S.posta; if (!P || !P.posta.length) return;
  i = (i + P.posta.length) % P.posta.length;
  P.aperta = i;
  const x = P.posta[i];
  $("#fl-num").textContent = `Lettera ${i + 1} di ${P.posta.length}`;
  $("#fl-testo").textContent = x.testo;
  $("#fl-chi").innerHTML = esc(x.nome) + (x.aiutante ? SEGNO() : "");
  const d = $("#foglio-lettera");
  if (!d.open) d.showModal();
  d.querySelector(".fl-carta").classList.remove("svela"); void d.offsetWidth; d.querySelector(".fl-carta").classList.add("svela");
  const lette = letteLeggi(P.anno);
  if (!lette.has(P.chiavi[i])) { lette.add(P.chiavi[i]); letteSalva(P.anno, lette); }
  $(`[data-lettera="${i}"]`)?.classList.add("letta");
  contaLette();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-lettera]");
  if (b) {
    if (b.classList.contains("apre")) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { apriLettera(Number(b.dataset.lettera)); return; }
    b.classList.add("apre"); // la busta si stacca, si avvicina e il lembo si apre
    setTimeout(() => { apriLettera(Number(b.dataset.lettera)); b.classList.remove("apre"); }, 420);
    return;
  }
  const a = e.target.closest("[data-act^='lettera-']"); if (!a || !S.posta) return;
  const act = a.dataset.act;
  if (act === "lettera-chiudi") $("#foglio-lettera").close();
  if (act === "lettera-prec") apriLettera(S.posta.aperta - 1);
  if (act === "lettera-succ") apriLettera(S.posta.aperta + 1);
});
document.addEventListener("keydown", (e) => {
  if (!S.posta || S.posta.aperta < 0 || !$("#foglio-lettera")?.open) return;
  if (e.key === "ArrowLeft") apriLettera(S.posta.aperta - 1);
  if (e.key === "ArrowRight") apriLettera(S.posta.aperta + 1);
});

/* ---------- annunci su Discord ---------- */
const NOME_ANNUNCIO = (k) => {
  const [t, n] = k.split("-");
  return { bonus: "Capitolo bonus aperto", apertura: `Busta del giorno ${n} aperta`, vincitori: `Vincitori del giorno ${n}`, tappa: `Traguardo di ${n} lettere`, albero: "Albero delle lettere" }[t] || k;
};
async function riempiAnnunci() {
  const corpo = $("#staff-corpo");
  let a;
  try { a = await api("/api/admin/annunci"); } catch (e) { corpo.innerHTML = `<p class="avviso">${esc(e.message)}</p>`; return; }
  ESEMPIO_ANN = a.esempio || {};
  corpo.innerHTML = `<h2>Annunci su Discord</h2>
  <p class="intro">Il sito scrive da solo nel canale del webhook: a mezzanotte i vincitori del giorno appena chiuso e la busta che si apre (titolo, categorie in palio, immagine), i traguardi di lettere appena raggiunti e, il giorno di Natale, l'albero di Tullio. I vincitori vengono menzionati, così ricevono la notifica.</p>
  <div class="stats">
    <div class="stat"><b>${a.configurato ? "Sì" : "No"}</b><span>Webhook impostato su Cloudflare</span></div>
    <div class="stat"><b>${a.attivi ? "Accesi" : "Spenti"}</b><span>Annunci automatici</span></div>
  </div>
  ${a.configurato ? "" : `<p class="avviso">Manca il segreto <b>DISCORD_WEBHOOK_URL</b> nelle impostazioni del worker su Cloudflare.</p>`}
  <div class="fila" style="margin-top:14px">
    <button class="btn sec" data-act="annunci-prova" ${a.configurato ? "" : "disabled"}>Invia un messaggio di prova</button>
    <button class="btn ${a.attivi ? "quieto pericolo-testo" : ""}" data-act="annunci-attivi" data-v="${a.attivi ? 0 : 1}" ${a.configurato ? "" : "disabled"}>${a.attivi ? "Spegni gli annunci" : "Accendi gli annunci"}</button>
  </div>
  <p class="aiuto" style="margin-top:8px">Il messaggio di prova parte anche con gli annunci spenti. Quando li accendete, tutto quello che è già successo viene saltato: il sito annuncia solo da quel momento in poi.</p>
  <section class="pannello" style="margin-top:22px"><h3>I testi degli annunci</h3>
    <p class="sub">Ecco cosa scrive il sito su Discord e quando. Potete cambiare titolo e testo di ogni annuncio: le parole tra graffe, come <code>{data}</code>, vengono sostituite in automatico (toccale per inserirle nel testo). Se quel giorno un segnaposto è vuoto, per esempio non ci sono donatori, la sua riga non viene inviata. Su Discord <code>**parola**</code> diventa grassetto e <code>[testo](indirizzo)</code> un link.</p>
    ${a.tipi.map((t) => cartaAnnuncio(t, a)).join("")}
  </section>
  <section class="pannello" style="margin-top:22px"><h3>Ultimi annunci inviati</h3>
    ${a.inviati.length ? `<ul class="ass-lista" style="margin-top:8px">${a.inviati.map((x) => `<li><b>${esc(NOME_ANNUNCIO(x.chiave))}</b> · ${new Date(x.inviato_at).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</li>`).join("")}</ul>` : `<p class="sub">Ancora nessuno.</p>`}</section>`;
}
// Disegna un annuncio come appare su Discord (grassetto e link), con i valori di esempio
function compilaAnnuncio(tpl, v) {
  const righe = [];
  for (const riga of String(tpl || "").split("\n")) {
    let vuota = false;
    const r = riga.replace(/\{([a-z_]+)\}/g, (m, k) => { if (!(k in v)) return m; const x = v[k] == null ? "" : String(v[k]); if (!x) vuota = true; return x; });
    if (!vuota) righe.push(r);
  }
  return righe.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
const mdDiscord = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<span class="ann-link">$1</span>').replace(/\n/g, "<br>");
function anteprimaAnnuncio(titolo, testo, v) {
  return `<div class="ann-tit">${mdDiscord(compilaAnnuncio(titolo, v))}</div><div class="ann-desc">${mdDiscord(compilaAnnuncio(testo, v))}</div>`;
}
function cartaAnnuncio(t, a) {
  const x = a.testi[t.k];
  return `<details class="ann-carta" data-k="${t.k}">
    <summary><b>${esc(t.nome)}</b>${x.modificato ? ` <span class="ann-pers">personalizzato</span>` : ""}<span class="ann-quando">${esc(t.quando)}</span></summary>
    <div class="ann-corpo">
      <div class="ann-prev" aria-label="Anteprima con dati di esempio">${anteprimaAnnuncio(x.titolo, x.testo, a.esempio)}</div>
      <p class="aiuto" style="margin:4px 0 12px">Anteprima con dati di esempio.</p>
      <div class="campo"><label for="ann-t-${t.k}">Titolo</label><input type="text" id="ann-t-${t.k}" class="ann-in-tit" maxlength="240" value="${esc(x.titolo)}"></div>
      <div class="campo"><label for="ann-d-${t.k}">Testo</label><textarea id="ann-d-${t.k}" class="ann-in-testo" maxlength="3500" style="min-height:200px">${esc(x.testo)}</textarea></div>
      <div class="ann-segni">${t.segnaposto.map((k) => `<button type="button" class="ann-segno" data-segno="${k}" title="${esc(a.segnaposto[k] || "")}">{${k}}</button>`).join("")}</div>
      <ul class="ann-leg">${t.segnaposto.map((k) => `<li><code>{${k}}</code> ${esc(a.segnaposto[k] || "")}</li>`).join("")}</ul>
      <div class="fila" style="margin-top:12px">
        <button class="btn" data-act="annunci-salva">Salva il testo</button>
        <button class="btn sec" data-act="annunci-anteprima" ${a.configurato ? "" : "disabled"}>Invia un'anteprima su Discord</button>
        ${x.modificato ? `<button class="btn quieto" data-act="annunci-originale">Torna al testo originale</button>` : ""}
      </div>
    </div>
  </details>`;
}
let ESEMPIO_ANN = {}, ultimoCampoAnn = null;
document.addEventListener("input", (e) => {
  const c = e.target.closest(".ann-carta"); if (!c) return;
  c.querySelector(".ann-prev").innerHTML = anteprimaAnnuncio(c.querySelector(".ann-in-tit").value, c.querySelector(".ann-in-testo").value, ESEMPIO_ANN);
});
document.addEventListener("focusin", (e) => { if (e.target.matches?.(".ann-in-tit, .ann-in-testo")) ultimoCampoAnn = e.target; });
document.addEventListener("click", (e) => {
  const b = e.target.closest(".ann-segno"); if (!b) return;
  const c = b.closest(".ann-carta");
  const campo = ultimoCampoAnn && c.contains(ultimoCampoAnn) ? ultimoCampoAnn : c.querySelector(".ann-in-testo");
  const ins = `{${b.dataset.segno}}`, i = campo.selectionStart ?? campo.value.length, f = campo.selectionEnd ?? i;
  campo.value = campo.value.slice(0, i) + ins + campo.value.slice(f);
  campo.focus(); campo.setSelectionRange(i + ins.length, i + ins.length);
  campo.dispatchEvent(new Event("input", { bubbles: true }));
});
document.addEventListener("click", async (e) => {
  const a = e.target.closest("[data-act^='annunci-']"); if (!a) return;
  const carta = a.closest(".ann-carta");
  if (carta) {
    const k = carta.dataset.k, titolo = carta.querySelector(".ann-in-tit").value, testo = carta.querySelector(".ann-in-testo").value;
    try {
      if (a.dataset.act === "annunci-anteprima") { a.disabled = true; await api("/api/admin/annunci/anteprima", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k, titolo, testo }) }); toast("Anteprima inviata: guarda il canale"); a.disabled = false; return; }
      if (a.dataset.act === "annunci-salva") { await putJson("/api/admin/annunci/testi", { k, titolo, testo }); toast("Testo salvato"); }
      if (a.dataset.act === "annunci-originale") { await putJson("/api/admin/annunci/testi", { k, predefinito: true }); toast("Ripristinato il testo originale"); }
    } catch (err) { toast(err.message); a.disabled = false; return; }
    await riempiAnnunci();
    $(`.ann-carta[data-k="${k}"]`)?.setAttribute("open", "");
    return;
  }
  try {
    if (a.dataset.act === "annunci-prova") { a.disabled = true; await api("/api/admin/annunci/prova", { method: "POST" }); toast("Messaggio di prova inviato: guarda il canale"); }
    if (a.dataset.act === "annunci-attivi") { await putJson("/api/admin/annunci", { attivi: a.dataset.v === "1" }); toast(a.dataset.v === "1" ? "Annunci accesi" : "Annunci spenti"); }
  } catch (err) { toast(err.message); }
  riempiAnnunci();
});

document.addEventListener("click", async (e) => {
  const a = e.target.closest("[data-act='bonus-forza']"); if (!a) return;
  if (a.dataset.v === "1" && a.dataset.conferma !== "1") { a.dataset.conferma = "1"; a.textContent = "Conferma: apri il capitolo bonus a tutti"; a.classList.add("conferma"); return; }
  try { await putJson("/api/admin/bonus", { forzato: a.dataset.v === "1" }); toast(a.dataset.v === "1" ? "Capitolo bonus aperto a tutti" : "Capitolo bonus richiuso"); S.dati = await api(conSim("/api/stato")); riempiStaff(); }
  catch (err) { toast(err.message); }
});
// caricamento del video del capitolo bonus, con la barra di avanzamento
document.addEventListener("change", (e) => {
  if (e.target.id !== "b-video") return;
  const f = e.target.files[0]; if (!f) return;
  if (f.size > 95 * 1024 * 1024) { toast("Video troppo pesante: massimo 95 MB"); e.target.value = ""; return; }
  const prog = $("#b-video-prog"); prog.hidden = false; prog.value = 0;
  e.target.disabled = true;
  const xhr = new XMLHttpRequest();
  xhr.open("PUT", "/api/admin/giorno/0/video");
  xhr.setRequestHeader("Content-Type", f.type || "video/mp4");
  xhr.upload.onprogress = (ev) => { if (ev.lengthComputable) prog.value = Math.round((ev.loaded / ev.total) * 100); };
  xhr.onload = async () => {
    let r = {}; try { r = JSON.parse(xhr.responseText); } catch {}
    if (xhr.status >= 200 && xhr.status < 300) { toast("Video caricato"); const x = await api("/api/admin/giorni"); S.adminBonus = x.bonus; riempiStaff(); }
    else { toast(r.errore || "Caricamento non riuscito, riprova"); e.target.disabled = false; prog.hidden = true; }
  };
  xhr.onerror = () => { toast("Caricamento interrotto: controlla la connessione e riprova"); e.target.disabled = false; prog.hidden = true; };
  xhr.send(f);
});
document.addEventListener("click", async (e) => {
  const a = e.target.closest("[data-act='togli-video']"); if (!a) return;
  if (a.dataset.conferma !== "1") { a.dataset.conferma = "1"; a.textContent = "Conferma: togli il video"; a.classList.add("conferma"); return; }
  try { await api("/api/admin/giorno/0/video", { method: "DELETE" }); toast("Video tolto"); const x = await api("/api/admin/giorni"); S.adminBonus = x.bonus; riempiStaff(); }
  catch (err) { toast(err.message); }
});

document.addEventListener("change", async (e) => {
  if (e.target.id !== "b-modo") return;
  try { await putJson("/api/admin/bonus", { modo: e.target.value }); toast("Salvato"); S.dati = await api(conSim("/api/stato")); riempiStaff(); }
  catch (err) { toast(err.message); }
});

document.addEventListener("click", async (e) => {
  const a = e.target.closest("[data-act='tester']"); if (!a) return;
  try {
    await putJson(`/api/admin/extra/partecipante/${a.dataset.id}`, { tester: a.dataset.v === "1" });
    toast(a.dataset.v === "1" ? "Ora è un account di prova: partecipa ma non vince e non conta" : "Tornato giocatore normale");
    riempiPartecipanti();
  } catch (err) { toast(err.message); }
});

document.addEventListener("click", async (e) => {
  const a = e.target.closest("[data-act='prova-avvia'],[data-act='prova-termina']"); if (!a) return;
  const avvia = a.dataset.act === "prova-avvia";
  if (a.dataset.conferma !== "1") {
    a.dataset.conferma = "1"; a.classList.add("conferma");
    a.textContent = avvia ? "Conferma: tutto il sito passa alla prova" : "Conferma: cancella la prova e torna al calendario vero";
    return;
  }
  try {
    if (avvia) { const r = await api("/api/admin/prova", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ inizio: $("#pv-inizio").value, giorni: Number($("#pv-giorni").value) }) }); toast(`Prova generale avviata: ${dataBreve(r.inizio)} – ${dataBreve(r.fine)}`); }
    else { await api("/api/admin/prova/termina", { method: "POST" }); toast("Prova terminata: il sito è tornato al calendario vero"); }
    await carica(); location.hash = "staff"; riempiEdizioni();
  } catch (err) { toast(err.message); }
});

/* ---------- partecipanti ---------- */
async function riempiPartecipanti() {
  const corpo = $("#staff-corpo");
  let a;
  try { a = await api("/api/admin/extra/partecipanti"); } catch (e) { corpo.innerHTML = `<p class="avviso">${esc(e.message)}</p>`; return; }
  S.partecipanti = a.partecipanti;
  disegnaPartecipanti();
  aggiornaPresenza();
}
function disegnaPartecipanti() {
  const corpo = $("#staff-corpo"), q = (S.cercaPart || "").toLowerCase();
  const tutti = S.partecipanti;
  const lista = tutti.filter((x) => !q || [x.nome, x.username, x.pg].some((y) => (y || "").toLowerCase().includes(q)));
  const senzaProfilo = tutti.filter((x) => !x.staff && !x.pg).length;
  corpo.innerHTML = `<div class="pannello online-staff" id="box-online"></div><h2>Partecipanti</h2>
  <p class="intro">Tutti quelli che sono entrati nel sito con Discord. Chi viene escluso non può più partecipare, scrivere a Tullio né vincere; le partecipazioni già fatte restano ma non contano nelle estrazioni.</p>
  <div class="stats">
    <div class="stat"><b>${tutti.filter((x) => !x.staff && !x.tester).length}</b><span>Iscritti</span></div>
    <div class="stat"><b>${senzaProfilo}</b><span>Senza personaggio indicato</span></div>
    <div class="stat"><b>${tutti.filter((x) => x.escluso).length}</b><span>Esclusi</span></div>
    <div class="stat"><b>${tutti.filter((x) => x.free_trial && !x.staff).length}</b><span>Free trial (niente premi)</span></div>
  </div>
  <div class="campo" style="max-width:360px"><label for="cerca-part">Cerca per nome o personaggio</label><input type="text" id="cerca-part" value="${esc(S.cercaPart || "")}"></div>
  <div class="doni">${lista.map((x) => `<div class="dono${x.escluso ? " escluso" : ""}">
    <div class="dono-t"><b style="font-size:20px">${esc(x.nome)} <span class="aiuto">@${esc(x.username)}</span></b><span class="fila">${x.staff ? pill("", "Staff") : ""}${x.escluso ? pill("err", "Escluso") : ""}${x.tester ? pill("acc", "Account di prova") : ""}${x.free_trial ? pill("warn", "Free trial") : ""}${!x.staff && !x.pg ? pill("warn", "Profilo incompleto") : ""}</span></div>
    <p class="aiuto">${x.pg ? `${esc(x.pg)} · ${esc(x.mondo || "")} (${esc(x.dc || "")})` : "Personaggio non indicato"} · ${x.partecipazioni} ${x.partecipazioni === 1 ? "partecipazione" : "partecipazioni"} · ${x.vincite} ${x.vincite === 1 ? "premio" : "premi"}${x.doni ? ` · aiutante (${x.doni})` : ""}${x.last_login ? ` · ultimo accesso ${dataOra(x.last_login)}` : ""}</p>
    ${x.staff ? "" : `<div class="fila"><button class="btn quieto piccolo ${x.escluso ? "" : "pericolo-testo"}" data-act="escludi" data-id="${x.id}" data-v="${x.escluso ? 0 : 1}">${x.escluso ? "Riammetti" : "Escludi"}</button><button class="btn quieto piccolo" data-act="tester" data-id="${x.id}" data-v="${x.tester ? 0 : 1}">${x.tester ? "Torna giocatore normale" : "Rendi account di prova"}</button><button class="btn quieto piccolo" data-sez="registro" data-cerca="${esc(x.username || x.nome)}">Attività</button><button class="btn quieto piccolo" data-act="free-trial" data-id="${x.id}" data-v="${x.free_trial ? 0 : 1}">${x.free_trial ? "Togli free trial" : "Segna free trial"}</button></div>`}
  </div>`).join("") || `<p class="prossimamente">Nessuno trovato.</p>`}</div>`;
}

/* ---------- edizioni e backup ---------- */
async function riempiEdizioni() {
  const corpo = $("#staff-corpo");
  let a;
  try { a = await api("/api/admin/extra/edizioni"); } catch (e) { corpo.innerHTML = `<p class="avviso">${esc(e.message)}</p>`; return; }
  const cur = a.edizioni.find((e) => e.year === a.corrente);
  const finita = cur && a.oggi > cur.fine;
  let pv = null;
  try { pv = await api("/api/admin/prova"); } catch {}
  const domani = new Date(Date.parse(a.oggi + "T12:00:00Z") + 86400000).toISOString().slice(0, 10);
  corpo.innerHTML = `<h2>Edizioni e backup</h2>
  <section class="pannello" style="margin-bottom:16px;border-color:var(--primary)"><h3 style="font-size:22px">Prova generale</h3>
    ${pv?.in_corso ? `<p class="sub">La prova è <b>in corso</b>: ${dataLunga(pv.inizio)} – ${dataLunga(pv.fine)}. Tutto il sito mostra il calendario di prova, con l'avviso in cima. Premi, capitoli e giorni della prova si modificano dalle solite sezioni.</p>
      <p class="aiuto">"Termina la prova" riporta il sito al calendario ${pv.base || "vero"} e cancella partecipazioni, vincite, messaggi, premi e capitoli della prova. I profili delle persone restano.</p>
      <button class="btn pericolo-testo quieto" data-act="prova-termina">Termina la prova e torna al calendario vero</button>`
    : `<p class="sub">Un mini calendario di prova con capitoli e premi finti, che gira come quello vero: buste a mezzanotte, estrazioni, annunci su Discord, traguardi bassi (5, 10 e 15 lettere) e capitolo bonus. Il calendario vero non viene toccato.</p>
      <div class="due"><div class="campo"><label for="pv-inizio">Primo giorno</label><input type="date" id="pv-inizio" value="${a.oggi < "2026-11-21" ? "2026-11-21" : domani}"></div>
        <div class="campo"><label for="pv-giorni">Quante buste</label><input type="number" id="pv-giorni" min="1" max="7" value="3"></div></div>
      <p class="aiuto">Il giorno 2 è una sfida di prova. Per far vincere anche il tuo account di prova, in Partecipanti premi "Torna giocatore normale" durante la prova.</p>
      <button class="btn" data-act="prova-avvia">Avvia la prova generale</button>`}
  </section>
  <section class="pannello"><h3 style="font-size:22px">Backup</h3>
    <p class="sub">Scarica una copia di tutti i dati (edizioni, capitoli, iscritti, premi, partecipazioni, vincite, consegne, messaggi). Le immagini restano nel sito. Conviene farlo prima del 1° dicembre e a fine evento.</p>
    <a class="btn sec" href="/api/admin/extra/backup" download>Scarica il backup</a></section>
  <section class="pannello" style="margin-top:16px"><h3 style="font-size:22px">Edizioni</h3>
    <div class="doni">${a.edizioni.map((e) => `<div class="dono"><div class="dono-t"><b>${e.year} · ${esc(e.titolo || "")}</b>${e.year === a.corrente ? pill("ok", "Corrente") : pill("", "Archiviata")}</div>
      <p class="aiuto">${dataLunga(e.inizio)} – ${dataLunga(e.fine)} · ${e.partecipazioni} partecipazioni · ${e.vincite} premi vinti${e.da_consegnare ? ` · ${e.da_consegnare} ancora da consegnare` : ""}</p></div>`).join("")}</div>
    <div style="margin-top:14px;display:grid;gap:8px">
      <p class="sub">Quando l'edizione ${a.corrente} è finita e le consegne sono chiuse, apri l'edizione ${a.corrente + 1}: testi, regole e giorni di sfida vengono copiati con le date spostate di un anno; capitoli, premi e partecipazioni ripartono da zero. L'albo del ${a.corrente} resta consultabile.</p>
      <button class="btn" data-act="nuova-edizione" ${finita ? "" : "disabled"} style="justify-self:start">Apri l'edizione ${a.corrente + 1}</button>
      ${finita ? "" : `<span class="aiuto">Disponibile dal giorno dopo il ${dataLunga(cur.fine)}.</span>`}
    </div></section>`;
}

document.addEventListener("submit", async (e) => {
  const f = e.target.closest?.(".form-tullio");
  if (!f) return;
  e.preventDefault();
  const id = f.dataset.id, k = id || "nuova";
  const body = { testo: $(`#lt-t-${k}`).value, firma: $(`#lt-f-${k}`).value };
  try {
    if (id) await putJson(`/api/admin/extra/lettera-tullio/${id}`, body);
    else await api("/api/admin/extra/lettera-tullio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    toast(id ? "Lettera salvata" : "Lettera appesa all'albero"); riempiMessaggi();
  } catch (err) { toast(err.message); }
});

document.addEventListener("submit", async (e) => {
  if (e.target.id !== "form-msg") return;
  e.preventDefault();
  try { await putJson("/api/messaggi", { testo: $("#msg-tullio").value }); toast("Messaggio affidato a Tullio: lo staff lo leggerà presto"); boxMessaggi(); }
  catch (err) { toast(err.message); }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "cerca-part") {
    S.cercaPart = e.target.value; const pos = e.target.selectionStart; disegnaPartecipanti();
    const el = $("#cerca-part"); el.focus(); el.setSelectionRange(pos, pos);
  }
});
document.addEventListener("click", async (e) => {
  const a = e.target.closest("[data-act]");
  if (!a) return;
  const act = a.dataset.act;
  try {
    if (act === "albo-anno") { S.alboAnno = Number(a.dataset.anno); vAlbo(); }
    if (act === "pallina") { suonaPallina(a, e); return; }
    if (act === "albo-filtro") {
      S.alboFiltro = a.dataset.cat;
      a.parentElement.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === a)));
      $("#notti").innerHTML = nottiPrima();
    }
    if (act === "msg-elimina") {
      if (a.dataset.conferma !== "1") { a.dataset.conferma = "1"; a.textContent = "Conferma: ritira il messaggio"; return; }
      await api("/api/messaggi", { method: "DELETE" }); toast("Messaggio ritirato"); boxMessaggi();
    }
    if (act === "filtro-msg") { S.filtroMsg = a.dataset.f; riempiMessaggi(); }
    if (act === "lt-togli") {
      if (!confirm("Togliere questa lettera dall'albero?")) return;
      await api(`/api/admin/extra/lettera-tullio/${a.dataset.id}`, { method: "DELETE" }); toast("Lettera tolta dall'albero"); riempiMessaggi();
    }
    if (act === "msg-stato") { await putJson(`/api/admin/extra/messaggio/${a.dataset.id}`, { stato: a.dataset.s }); riempiMessaggi(); }
    if (act === "copia-msg") {
      const t = S.messaggi.messaggi.filter((x) => x.stato === "ok").map((x) => `${x.nome}: ${x.testo}`).join("\n\n");
      try { await navigator.clipboard.writeText(t); toast("Messaggi copiati"); } catch { toast("Non riesco a copiare"); }
    }
    if (act === "free-trial") {
      await putJson(`/api/admin/extra/partecipante/${a.dataset.id}`, { free_trial: a.dataset.v === "1" }); toast(a.dataset.v === "1" ? "Segnato come free trial: niente estrazioni dei premi" : "Tolto dalla free trial: partecipa alle estrazioni"); riempiPartecipanti();
    }
    if (act === "escludi") {
      if (a.dataset.v === "1" && a.dataset.conferma !== "1") { a.dataset.conferma = "1"; a.textContent = "Conferma esclusione"; a.classList.add("conferma"); return; }
      await putJson(`/api/admin/extra/partecipante/${a.dataset.id}`, { escluso: a.dataset.v === "1" }); toast(a.dataset.v === "1" ? "Escluso dall'evento" : "Riammesso"); riempiPartecipanti();
    }
    if (act === "nuova-edizione") {
      if (a.dataset.conferma !== "1") { a.dataset.conferma = "1"; a.textContent = "Conferma: archivia e apri la nuova edizione"; a.classList.add("conferma"); return; }
      const r = await api("/api/admin/extra/edizioni", { method: "POST" }); toast(`Edizione ${r.anno} aperta`); await carica(); riempiEdizioni();
    }
  } catch (err) { toast(err.message); }
});

document.addEventListener("click", async (e) => {
  const a = e.target.closest('[data-act="riestrai-uno"]');
  if (!a) return;
  if (a.dataset.conferma !== "1") { a.dataset.conferma = "1"; a.textContent = `Conferma: togli il premio a ${a.dataset.nome} e riestrai`; a.classList.add("conferma"); return; }
  a.disabled = true;
  try { const r = await api(`/api/admin/estrazioni/vincita/${a.dataset.id}/riestrai`, { method: "POST" }); toast(`Premio passato da ${r.prima} a ${r.dopo}`); riempiEstrazioni(); }
  catch (err) { toast(err.message); a.disabled = false; }
});


/* ---------- chi è online ---------- */
// Il numero lo vedono tutti; i nomi solo lo staff, nella sezione Partecipanti.
function pillOnline() {
  const n = S.presenza?.online || 0;
  return `<span class="online" id="online" ${n ? "" : "hidden"} title="Persone che hanno usato il sito negli ultimi 5 minuti" aria-label="${n} ${n === 1 ? "persona" : "persone"} sul sito in questo momento"><span class="pallino" aria-hidden="true"></span>${n} online</span>`;
}
async function aggiornaPresenza() {
  if (document.visibilityState !== "visible") return;
  try {
    const r = await api("/api/presenza");
    S.presenza = r;
    const el = $("#online");
    if (el) el.outerHTML = pillOnline();
    if (S.vista === "staff" && S.staffSez === "partecipanti") disegnaOnline();
  } catch {}
}
function disegnaOnline() {
  const box = $("#box-online"); if (!box || !S.presenza?.chi) return;
  const chi = S.presenza.chi;
  box.innerHTML = `<b>Online adesso (${chi.length})</b> ${chi.length ? chi.map((x) => `<span class="chip-palio">${esc(x.nome)} <span class="aiuto">@${esc(x.username || "")}</span></span>`).join(" ") : `<span class="aiuto">nessuno</span>`}`;
}
aggiornaPresenza();
setInterval(aggiornaPresenza, 60000);
document.addEventListener("visibilitychange", aggiornaPresenza);
// la sezione Partecipanti si ridisegna quando si cerca: rimette anche chi è online
{ const disegna = disegnaPartecipanti; disegnaPartecipanti = function () { disegna(); disegnaOnline(); }; }

// Staff: durante la prova generale si passa dal calendario di prova a quello vero (vale solo per chi lo preme)
document.addEventListener("click", async (e) => {
  const a = e.target.closest("[data-act='vista-ed']"); if (!a) return;
  document.cookie = a.dataset.v ? `oe_ed=${a.dataset.v}; path=/; SameSite=Lax; max-age=604800` : "oe_ed=; path=/; max-age=0";
  await carica();
  toast(a.dataset.v ? "Stai guardando il calendario vero (solo staff)" : "Di nuovo sulla prova generale");
  if (S.vista === "staff") riempiStaff();
});

// Risposta veloce alla domanda sulla free trial (per chi aveva già il profilo)
document.addEventListener("click", async (e) => {
  const a = e.target.closest('[data-act="rispondi-ft"]'); if (!a) return;
  a.disabled = true;
  try {
    await putJson("/api/profilo/free-trial", { free_trial: a.dataset.v === "1" });
    toast(a.dataset.v === "1" ? "Grazie! Partecipi per i Biscotti e le lettere della community" : "Grazie! Partecipi anche alle estrazioni dei premi");
    await carica();
  } catch (err) { toast(err.message); a.disabled = false; }
});

// Chi ha fatto l'accesso ma non è nel server Discord: riquadro con il link per entrare (disegnato da renderTesta)
async function mostraInvito() {
  let link = "";
  try { link = (await api("/api/invito")).link || ""; } catch {}
  S.invito = link;
  if (S.dati) renderTesta();
}

// ---------- Registro attività (area staff) ----------
const quando = (ms) => new Date(ms).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const RUOLI_REG = { staff: "Staff", giocatore: "Giocatore", prova: "Account di prova", sistema: "Sito" };
async function riempiRegistro(altre = false) {
  const corpo = $("#staff-corpo"); if (!corpo) return;
  const f = (S.regFiltro ||= { chi: "", q: "" });
  if (!altre) {
    corpo.innerHTML = `<h2>Registro attività</h2>
      <p class="sub">Chi ha fatto cosa sul sito: accessi, buste aperte, partecipazioni, tentativi non riusciti (con il motivo), profilo, offerte e tutte le modifiche dello staff. Le semplici visite non vengono registrate. Si conserva per 90 giorni.</p>
      <form id="form-registro" class="fila reg-filtri" role="search">
        <div class="campo"><label for="reg-q">Cerca un nome o un'azione</label><input type="text" enterkeyhint="search" id="reg-q" value="${esc(f.q)}" placeholder="Es. Arbaal, giorno 3, non riuscito"></div>
        <div class="campo"><label for="reg-chi">Chi</label><select id="reg-chi">${[["", "Tutti"], ["giocatori", "Giocatori"], ["staff", "Staff"], ["sistema", "Sito (automatico)"]].map(([v, t]) => `<option value="${v}" ${f.chi === v ? "selected" : ""}>${t}</option>`).join("")}</select></div>
        <button class="btn" type="submit">Cerca</button>
      </form>
      <ol class="reg-lista" id="reg-lista"></ol><div id="reg-altre"></div>`;
    S.regUltimo = 0;
  }
  const qs = new URLSearchParams({ ...(f.q ? { q: f.q } : {}), ...(f.chi ? { chi: f.chi } : {}), ...(S.regUltimo ? { prima: S.regUltimo } : {}) });
  let d;
  try { d = await api(`/api/admin/registro?${qs}`); } catch (e) { $("#reg-lista").innerHTML = `<li class="avviso">${esc(e.message)}</li>`; return; }
  const lista = $("#reg-lista");
  if (!d.righe.length && !altre) lista.innerHTML = `<li class="reg-vuoto">Nessuna attività${f.q ? ` per «${esc(f.q)}»` : ""}.</li>`;
  lista.insertAdjacentHTML("beforeend", d.righe.map((x) => `<li class="reg-riga${/^Tentativo non riuscito|^Accesso rifiutato/.test(x.azione) ? " ko" : ""}">
    <time>${quando(x.ts)}</time><span class="reg-chi"><b>${esc(x.chi)}</b> <span class="reg-ruolo r-${esc(x.ruolo)}">${RUOLI_REG[x.ruolo] || esc(x.ruolo)}</span></span><span class="reg-azione">${esc(x.azione)}</span></li>`).join(""));
  if (d.righe.length) S.regUltimo = d.righe[d.righe.length - 1].id;
  $("#reg-altre").innerHTML = d.altre ? `<button class="btn sec" data-act="reg-altre">Carica altre</button>` : "";
}
document.addEventListener("submit", (e) => {
  if (e.target.id !== "form-registro") return;
  e.preventDefault();
  S.regFiltro = { q: $("#reg-q").value.trim(), chi: $("#reg-chi").value };
  riempiRegistro();
});
document.addEventListener("click", (e) => { if (e.target.closest('[data-act="reg-altre"]')) riempiRegistro(true); });

// Aggiornamento automatico dopo mezzanotte (ora italiana): si apre la busta nuova e arrivano i vincitori di ieri.
// Si aggiorna subito al cambio di data, poi di nuovo dopo 2 e 6 minuti (l'estrazione può metterci un attimo).
// Non tocca le pagine dove si sta scrivendo (area staff, profilo) né un campo con il cursore dentro.
const dataRoma = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date());
let giornoVisto = dataRoma();
async function aggiornaMezzanotte() {
  if (!S.dati || ["staff", "profilo"].includes(S.vista)) return;
  const a = document.activeElement;
  if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
  try { await carica(); } catch {}
}
function controllaGiorno() {
  const g = dataRoma();
  if (g === giornoVisto) return;
  giornoVisto = g;
  aggiornaMezzanotte();
  setTimeout(aggiornaMezzanotte, 2 * 60000);
  setTimeout(aggiornaMezzanotte, 6 * 60000);
}
setInterval(controllaGiorno, 20000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) controllaGiorno(); });
