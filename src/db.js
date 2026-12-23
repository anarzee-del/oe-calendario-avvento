// Schema del database e dati iniziali. Lo schema si crea da solo alla prima richiesta.

const SCHEMA_VERSION = 33;

// Ogni versione contiene solo le modifiche rispetto alla precedente.
const V1 = [
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`,
  `CREATE TABLE IF NOT EXISTS users (
     id TEXT PRIMARY KEY, username TEXT, global_name TEXT, avatar TEXT,
     role TEXT NOT NULL DEFAULT 'giocatore',
     pg TEXT, dc TEXT, mondo TEXT,
     escluso INTEGER NOT NULL DEFAULT 0,
     created_at INTEGER, last_login INTEGER)`,
  `CREATE TABLE IF NOT EXISTS sessions (
     token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS oauth_states (state TEXT PRIMARY KEY, expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS editions (
     year INTEGER PRIMARY KEY,
     inizio TEXT NOT NULL, fine TEXT NOT NULL,
     consegna_da TEXT, consegna_a TEXT,
     titolo TEXT, sottotitolo TEXT, intro TEXT,
     come_funziona TEXT, regolamento TEXT,
     tappe TEXT,
     stato TEXT NOT NULL DEFAULT 'attiva')`,
  `CREATE TABLE IF NOT EXISTS days (
     edition INTEGER NOT NULL, n INTEGER NOT NULL,
     tipo TEXT NOT NULL DEFAULT 'sorteggio',
     etichetta TEXT, titolo TEXT, testo TEXT,
     fuoco TEXT NOT NULL DEFAULT 'centro',
     domanda TEXT, risposte TEXT, giusta INTEGER,
     premio TEXT, stato_capitolo TEXT NOT NULL DEFAULT 'manca',
     img_ver INTEGER NOT NULL DEFAULT 0,
     updated_at INTEGER, updated_by TEXT,
     PRIMARY KEY (edition, n))`,
  `CREATE TABLE IF NOT EXISTS images (
     edition INTEGER NOT NULL, n INTEGER NOT NULL, kind TEXT NOT NULL,
     mime TEXT NOT NULL, data BLOB NOT NULL,
     PRIMARY KEY (edition, n, kind))`,
];

const V2 = [
  `CREATE TABLE IF NOT EXISTS donazioni (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     edition INTEGER NOT NULL,
     user_id TEXT,
     donatore_nome TEXT,
     tipo TEXT NOT NULL DEFAULT 'oggetto',
     descrizione TEXT,
     quantita INTEGER NOT NULL DEFAULT 1,
     gil INTEGER,
     anonimo INTEGER NOT NULL DEFAULT 0,
     nota TEXT,
     stato TEXT NOT NULL DEFAULT 'offerta',
     giorno INTEGER,
     created_at INTEGER, updated_at INTEGER, gestita_da TEXT)`,
  `CREATE INDEX IF NOT EXISTS donazioni_ed ON donazioni(edition, stato)`,
  `ALTER TABLE days ADD COLUMN premio_id INTEGER`,
  `ALTER TABLE editions ADD COLUMN donazioni_fino TEXT`,
  `ALTER TABLE editions ADD COLUMN aiutanti_intro TEXT`,
  `UPDATE editions SET donazioni_fino = printf('%d-11-30', year) WHERE donazioni_fino IS NULL`,
  `UPDATE editions SET aiutanti_intro = 'Vuoi aiutare il postino a riempire la sua sacca? Offri un premio per il calendario: un oggetto in gioco oppure dei GIL.

Compila il modulo qui sotto, poi consegna il dono in gioco a uno degli admin, Altea Skysinger o Iname Naname (entrambi sul mondo Ragnarok, data center Chaos), entro la scadenza indicata. Quando lo riceviamo, la tua offerta risulterà "Ricevuta".

A dicembre, sotto il premio del giorno, comparirà il tuo nome, oppure "un aiutante anonimo" se preferisci. Sul tuo profilo comparirà il segno di Aiutante. È Natale: il grazie è tutto per te.' WHERE aiutanti_intro IS NULL`,
];

// v3: categorie e immagini dei premi, assegnazioni multiple, partecipazioni, vincite, estrazioni, regole
const V3 = [
  `ALTER TABLE donazioni ADD COLUMN categoria TEXT`,
  `ALTER TABLE donazioni ADD COLUMN dettagli TEXT`,
  `ALTER TABLE donazioni ADD COLUMN img_ver INTEGER NOT NULL DEFAULT 0`,
  `UPDATE donazioni SET categoria='GIL' WHERE tipo='gil'`,
  `CREATE TABLE IF NOT EXISTS assegnazioni (
     id INTEGER PRIMARY KEY AUTOINCREMENT, edition INTEGER NOT NULL, giorno INTEGER NOT NULL,
     donazione_id INTEGER NOT NULL, vincitori INTEGER NOT NULL DEFAULT 1, a_testa INTEGER NOT NULL DEFAULT 1,
     created_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS assegnazioni_giorno ON assegnazioni(edition, giorno)`,
  `INSERT INTO assegnazioni(edition,giorno,donazione_id,vincitori,a_testa,created_at)
     SELECT edition, giorno, id, 1, CASE WHEN tipo='gil' THEN gil ELSE quantita END, updated_at
     FROM donazioni WHERE giorno IS NOT NULL AND stato='ricevuta'`,
  `UPDATE donazioni SET giorno=NULL`,
  `CREATE TABLE IF NOT EXISTS premio_img (donazione_id INTEGER PRIMARY KEY, mime TEXT NOT NULL, data BLOB NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS partecipazioni (
     edition INTEGER NOT NULL, giorno INTEGER NOT NULL, user_id TEXT NOT NULL,
     risposta INTEGER, created_at INTEGER, PRIMARY KEY (edition, giorno, user_id))`,
  `CREATE INDEX IF NOT EXISTS partecipazioni_user ON partecipazioni(edition, user_id)`,
  `CREATE TABLE IF NOT EXISTS vincite (
     id INTEGER PRIMARY KEY AUTOINCREMENT, edition INTEGER NOT NULL, giorno INTEGER NOT NULL,
     assegnazione_id INTEGER NOT NULL, donazione_id INTEGER NOT NULL, user_id TEXT NOT NULL,
     a_testa INTEGER NOT NULL DEFAULT 1,
     consegnato INTEGER NOT NULL DEFAULT 0, consegnato_at INTEGER, consegnato_da TEXT, nota TEXT,
     created_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS vincite_user ON vincite(edition, user_id)`,
  `CREATE INDEX IF NOT EXISTS vincite_giorno ON vincite(edition, giorno)`,
  `CREATE TABLE IF NOT EXISTS estrazioni (
     edition INTEGER NOT NULL, giorno INTEGER NOT NULL, eseguita_at INTEGER, eseguita_da TEXT,
     partecipanti INTEGER, log TEXT, PRIMARY KEY (edition, giorno))`,
  `ALTER TABLE editions ADD COLUMN tetto INTEGER NOT NULL DEFAULT 5`,
  `ALTER TABLE editions ADD COLUMN biglietti_sfida INTEGER NOT NULL DEFAULT 3`,
  `ALTER TABLE editions ADD COLUMN biscotti_partecipazione INTEGER NOT NULL DEFAULT 20`,
  `UPDATE editions SET donazioni_fino='2026-11-27' WHERE year=2026 AND donazioni_fino='2026-11-30'`,
];

// v4: Biscotti già accreditati su Mee6; nome in gioco di Ignus nel testo Aiutanti
const V4 = [
  `CREATE TABLE IF NOT EXISTS biscotti_fatti (edition INTEGER NOT NULL, user_id TEXT NOT NULL, fatto_at INTEGER, fatto_da TEXT, PRIMARY KEY (edition, user_id))`,
  `UPDATE editions SET aiutanti_intro = REPLACE(aiutanti_intro, 'Altea Skysinger o Ignus', 'Altea Skysinger o Iname Naname')`,
];

// v5: mondo degli admin nel testo Aiutanti; note sulle consegne
const V5 = [
  `UPDATE editions SET aiutanti_intro = REPLACE(aiutanti_intro, 'a uno degli admin (Altea Skysinger o Iname Naname)', 'a uno degli admin, Altea Skysinger o Iname Naname (entrambi sul mondo Ragnarok, data center Chaos),')`,
];

// v6: scritta accanto al logo modificabile
const V6 = [
  `ALTER TABLE editions ADD COLUMN marchio TEXT`,
  `UPDATE editions SET marchio = 'Calendario dell''Avvento' WHERE marchio IS NULL`,
];

// v7: messaggi per Tullio
const V7 = [
  `CREATE TABLE IF NOT EXISTS messaggi (
     edition INTEGER NOT NULL, user_id TEXT NOT NULL, testo TEXT NOT NULL,
     stato TEXT NOT NULL DEFAULT 'attesa', created_at INTEGER, updated_at INTEGER, moderato_da TEXT,
     PRIMARY KEY (edition, user_id))`,
];

// V8: "1° dicembre" con l'ordinale
const V8 = [
  `UPDATE editions SET sottotitolo = '1°' || substr(sottotitolo, 2) WHERE sottotitolo LIKE '1 %'`,
];
// V9: offerte da approvare prima dello scambio; testi con la schwa
const V9 = [
  `UPDATE editions SET come_funziona = REPLACE(come_funziona, 'rispondi giusto e ottieni più biglietti', 'rispondi correttamente e ottieni più biglietti')`,
  `UPDATE editions SET come_funziona = REPLACE(come_funziona, 'il sito estrae il vincitore', 'il sito estrae lə vincitorə')`,
  `UPDATE editions SET come_funziona = REPLACE(come_funziona, 'tutti i partecipanti ricevono Biscotti extra', 'tuttə lə partecipanti ricevono Biscotti extra')`,
  `UPDATE editions SET regolamento = REPLACE(regolamento, 'I membri del server Discord di Our Elysion, accedendo', 'Chi fa parte del server Discord di Our Elysion, accedendo')`,
  `UPDATE editions SET aiutanti_intro = REPLACE(aiutanti_intro, 'Compila il modulo qui sotto, poi consegna il dono in gioco a uno degli admin, Altea Skysinger o Iname Naname (entrambi sul mondo Ragnarok, data center Chaos), entro la scadenza indicata. Quando lo riceviamo, la tua offerta risulterà "Ricevuta".', 'Compila il modulo qui sotto: lo staff valuterà la tua offerta. Se viene accettata, ti scriviamo su Discord per organizzare lo scambio in gioco con Altea Skysinger o Iname Naname (entrambi sul mondo Ragnarok, data center Chaos). Se questa volta non possiamo accoglierla, grazie lo stesso: sarà per la prossima!')`,
  `UPDATE editions SET aiutanti_intro = REPLACE(aiutanti_intro, '"un aiutante anonimo"', '"unə aiutante anonimə"')`,
  `UPDATE editions SET aiutanti_intro = REPLACE(aiutanti_intro, 'Sul tuo profilo comparirà il segno di Aiutante.', 'Accanto al tuo nome comparirà il francobollo dorato dell''Aiutante del postino.')`,
];
// V10: niente schwa, si torna al maschile generico (decisione del 21/10)
const V10 = [
  `UPDATE editions SET come_funziona = REPLACE(come_funziona, 'il sito estrae lə vincitorə', 'il sito estrae il vincitore')`,
  `UPDATE editions SET come_funziona = REPLACE(come_funziona, 'tuttə lə partecipanti ricevono', 'tutti i partecipanti ricevono')`,
  `UPDATE editions SET aiutanti_intro = REPLACE(aiutanti_intro, '"unə aiutante anonimə"', '"un aiutante anonimo"')`,
];
// V11: annunci su Discord
const V11 = [
  `CREATE TABLE IF NOT EXISTS annunci (edition INTEGER NOT NULL, chiave TEXT NOT NULL, inviato_at INTEGER, PRIMARY KEY (edition, chiave))`,
  `INSERT OR IGNORE INTO settings(key,value) VALUES('annunci_attivi','0')`,
];
// V12: capitolo bonus (giorno n = 0) e quando si apre
const V12 = [
  `ALTER TABLE editions ADD COLUMN bonus_modo TEXT DEFAULT 'dopo'`,
  `ALTER TABLE editions ADD COLUMN bonus_raggiunto TEXT`,
  `ALTER TABLE editions ADD COLUMN bonus_forzato INTEGER DEFAULT 0`,
  `INSERT OR IGNORE INTO days(edition,n,tipo,titolo) SELECT year, 0, 'bonus', 'Capitolo bonus' FROM editions`,
];
// V13: account di prova (tester): partecipa come tutti ma non vince e non conta
const V13 = [`ALTER TABLE users ADD COLUMN tester INTEGER NOT NULL DEFAULT 0`];
// V14: data di apertura della raccolta premi (vuota = già aperta)
const V14 = [`ALTER TABLE editions ADD COLUMN donazioni_da TEXT`];
// V22: nella prova generale la raccolta premi è chiusa (prima restava aperta il giorno prima della prova)
const V22 = [`UPDATE editions SET donazioni_da='2000-01-01', donazioni_fino='2000-01-01' WHERE prova=1`];
// V21: ultima attività sul sito, per contare chi è online
const V21 = [`ALTER TABLE users ADD COLUMN last_seen INTEGER`];
// V20: l'estrazione premia la costanza: lo si spiega nel regolamento
const V20 = [`UPDATE editions SET regolamento = REPLACE(regolamento, '# Limite di vincite', '# Come si estrae
L''estrazione premia la costanza: ogni giorno in cui partecipi conta. Chi non ha ancora vinto niente ha sempre la precedenza; dopo, i premi vanno a chi ha vinto meno rispetto ai giorni giocati, quindi chi partecipa più spesso ha più occasioni. A parità decide la sorte. Nessuno vince più di un premio al giorno, né il premio che ha offerto.

# Limite di vincite') WHERE regolamento NOT LIKE '%# Come si estrae%'`];
// V30: risposta di Tullio a Raeldion corretta (il «TOMBOLA!» è arrivato a fine Tombola, 21/12)
// V31: i Biscotti del calendario si versano nel saldo di Tullio (21/12, Altea); versato = quanti già versati
const V31 = [`ALTER TABLE biscotti_fatti ADD COLUMN versato INTEGER NOT NULL DEFAULT 0`];
// V33: sfida scherzosa del 25 (23/12, Altea): giusta = -1 vuol dire "tutte giuste"; rivela = {testo, subito}
const V33 = [`ALTER TABLE days ADD COLUMN rivela TEXT`];
// V32: sfondo tolto dalle immagini dei premi (23/12, Altea): orig è l'immagine com'era, per rimetterla
const V32 = [`ALTER TABLE premio_img ADD COLUMN orig BLOB`, `ALTER TABLE premio_img ADD COLUMN orig_mime TEXT`];
const V30 = [
  `UPDATE lettere_tullio SET testo = REPLACE(testo, 'Un giorno di anticipo, Raeldion: la Tombola era la sera dopo! L''entusiasmo però era proprio quello giusto.', 'Gridato a fine serata, quando i numeri erano finiti da un pezzo: era proprio l''urlo giusto. Grazie a tutti per la Tombola, è stata una festa!') WHERE edition=2026 AND testo LIKE '%Un giorno di anticipo, Raeldion%'`,
];
// V29: altre tre lettere dal libro dei visitatori (21/12, richiesta di Altea)
const V29 = [
  `INSERT INTO lettere_tullio(edition,testo,firma,created_at,creato_da) SELECT 2026,'Narengawa Mankhad di Ragnarok ha lasciato nel libro dei visitatori un messaggio misterioso:

«Ancora tanti»

Tanti giorni? Tanti biscotti? Tante buste? Nel dubbio rispondo con ancora tanti auguri a tutti.','Tullio Astulio',1797804660000,'staff (libro dei visitatori)' WHERE EXISTS(SELECT 1 FROM editions WHERE year=2026)`,
  `INSERT INTO lettere_tullio(edition,testo,firma,created_at,creato_da) SELECT 2026,'Lyra Sternritter di Ragnarok ha invece scritto una classifica molto personale:

«Odio Lantis quasi quanto Peccio»

Prendo nota senza commentare. Lantis e Peccio, se vi serve un avvocato, Tullio è disponibile: si accettano pagamenti in biscotti.','Tullio Astulio',1797804661000,'staff (libro dei visitatori)' WHERE EXISTS(SELECT 1 FROM editions WHERE year=2026)`,
  `INSERT INTO lettere_tullio(edition,testo,firma,created_at,creato_da) SELECT 2026,'E infine Raeldion Wesaniel di Ragnarok non ha resistito:

«TOMBOLA!»

Gridato a fine serata, quando i numeri erano finiti da un pezzo: era proprio l''urlo giusto. Grazie a tutti per la Tombola, è stata una festa!','Tullio Astulio',1797804780000,'staff (libro dei visitatori)' WHERE EXISTS(SELECT 1 FROM editions WHERE year=2026)`,
];
// V28: altre cinque lettere dal libro dei visitatori (20/12, richiesta di Altea)
const V28 = [
  `INSERT INTO lettere_tullio(edition,testo,firma,created_at,creato_da) SELECT 2026,'Nel libro dei visitatori Haven Satella di Louisoix ha lasciato una dichiarazione:

«Tullio ti Vollio»

Anche Tullio vi vuole bene, Haven. Persino il moogle postino è arrossito.','Tullio Astulio',1797802020000,'staff (libro dei visitatori)' WHERE EXISTS(SELECT 1 FROM editions WHERE year=2026)`,
  `INSERT INTO lettere_tullio(edition,testo,firma,created_at,creato_da) SELECT 2026,'Poco sotto, A''inallhya Zakuryan di Lich ha scritto con una certa energia:

«MUORI MUORI MUORI!!!!»

Confido che fosse rivolto a un boss e non al povero Tullio. Nel dubbio, mi tengo a distanza di sicurezza.','Tullio Astulio',1797802021000,'staff (libro dei visitatori)' WHERE EXISTS(SELECT 1 FROM editions WHERE year=2026)`,
  `INSERT INTO lettere_tullio(edition,testo,firma,created_at,creato_da) SELECT 2026,'Lantis Arkzerak di Ragnarok ha lasciato una domanda nel libro dei visitatori:

«Si ma Bubi dov''è?»

Ottima domanda. L''ultima volta che l''ho visto passare diceva «Uooo Uooo Uooo»: se lo incontrate, salutatemelo.','Tullio Astulio',1797802140000,'staff (libro dei visitatori)' WHERE EXISTS(SELECT 1 FROM editions WHERE year=2026)`,
  `INSERT INTO lettere_tullio(edition,testo,firma,created_at,creato_da) SELECT 2026,'Sfogliando il libro dei visitatori ho trovato anche queste righe di Regnault Renoir di Spriggan:

«Scusate, ma stiamo per caso parlando di sesso?»

Vi rassicuro: qui si parla di neve, buste e biscotti. Al massimo di qualche sessione di gioco fino a tardi.','Tullio Astulio',1797802200000,'staff (libro dei visitatori)' WHERE EXISTS(SELECT 1 FROM editions WHERE year=2026)`,
  `INSERT INTO lettere_tullio(edition,testo,firma,created_at,creato_da) SELECT 2026,'E infine Tadashi Scientia di Ragnarok ha lasciato un ringraziamento:

«Grazie di tutti i momenti divertenti,passati finora 67»

Il 67 resta un mistero anche per me, ma il grazie l''ho capito benissimo: lo giro volentieri a tutta la community.','Tullio Astulio',1797802560000,'staff (libro dei visitatori)' WHERE EXISTS(SELECT 1 FROM editions WHERE year=2026)`,
];
// V27: lettere che Tullio riporta sull'albero (scritte dallo staff, es. dal libro dei visitatori in gioco); le prime tre del 16/12
const V27 = [
  `CREATE TABLE IF NOT EXISTS lettere_tullio (id INTEGER PRIMARY KEY AUTOINCREMENT, edition INTEGER NOT NULL, testo TEXT NOT NULL, firma TEXT, created_at INTEGER, creato_da TEXT)`,
  `INSERT INTO lettere_tullio(edition,testo,firma,created_at,creato_da) SELECT 2026,'Sfogliando il libro dei visitatori della casa ho trovato queste righe, lasciate da Ludd Galaxy di Louisoix:

«Ma quanta neve manca? Ancora tanta...»

Ne è caduta parecchia, caro Ludd: chiedete pure al nostro moogle postino.','Tullio Astulio',1797460849000,'staff (libro dei visitatori)' WHERE EXISTS(SELECT 1 FROM editions WHERE year=2026)`,
  `INSERT INTO lettere_tullio(edition,testo,firma,created_at,creato_da) SELECT 2026,'Nel libro dei visitatori Mephisto Savage di Ragnarok ha lasciato queste parole:

«Mephisto Savage casts megaflare, nothing happens... Auguri di buon natale a tutti <3»

La megaflare non ha fatto danni, ma gli auguri sono arrivati a destinazione: li consegno volentieri a tutta la community.','Tullio Astulio',1797460849001,'staff (libro dei visitatori)' WHERE EXISTS(SELECT 1 FROM editions WHERE year=2026)`,
  `INSERT INTO lettere_tullio(edition,testo,firma,created_at,creato_da) SELECT 2026,'Nel libro dei visitatori ho trovato anche un messaggio breve ma sentito, firmato Fofolwar Bubulwar di Lich:

«Uooo Uooo Uooo»

Non sono certo di averlo tradotto bene, ma credo volesse salutare tutti.','Tullio Astulio',1797460849002,'staff (libro dei visitatori)' WHERE EXISTS(SELECT 1 FROM editions WHERE year=2026)`,
];
// V26: registro attività (chi ha fatto cosa), conservato 90 giorni
const V26 = [
  `CREATE TABLE IF NOT EXISTS registro (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, user_id TEXT, chi TEXT, ruolo TEXT, azione TEXT)`,
  `CREATE INDEX IF NOT EXISTS registro_utente ON registro(user_id, ts)`,
];
// V25: free trial (NULL = non ancora chiesto, 1 = free trial: niente estrazioni dei premi, sì Biscotti e lettere)
const V25 = [
  `ALTER TABLE users ADD COLUMN free_trial INTEGER`,
  `UPDATE editions SET regolamento = REPLACE(regolamento, 'Un account per persona.', 'Un account per persona.

Chi gioca con la free trial di FFXIV partecipa a tutte le buste, conta per il traguardo della community e riceve i Biscotti di Tullio, ma non partecipa alle estrazioni dei premi, perché con la free trial non si possono ricevere oggetti in gioco.') WHERE regolamento NOT LIKE '%free trial%'`,
];
// V24: giorni "lettera ritrovata": la lettera da leggere e sigillare (JSON: apertura, testo, firma)
const V24 = [`ALTER TABLE days ADD COLUMN lettera TEXT`];
// V23: testi degli annunci su Discord, decisi dallo staff (JSON; vuoto = testi predefiniti)
const V23 = [`ALTER TABLE editions ADD COLUMN annunci_testi TEXT`];
// V19: per il 2026 il capitolo bonus si apre il giorno dopo l'ultima busta (26 dicembre), decisione del 12/11
const V19 = [`UPDATE editions SET bonus_modo='fine' WHERE year=2026`];
// V18: video del capitolo bonus (file nello spazio R2)
const V18 = [
  `ALTER TABLE days ADD COLUMN video_key TEXT`,
  `ALTER TABLE days ADD COLUMN video_ver INTEGER NOT NULL DEFAULT 0`,
];
// V17: testi del riquadro "messaggio per Tullio", decisi dallo staff (JSON; vuoto = testi predefiniti)
const V17 = [`ALTER TABLE editions ADD COLUMN posta_testi TEXT`];
// V16: edizione di prova (prova generale)
const V16 = [`ALTER TABLE editions ADD COLUMN prova INTEGER NOT NULL DEFAULT 0`];
// V15: la raccolta premi diventa "Gli aiutanti di Tullio" (separata dalla storia del moogle)
const V15 = [
  `UPDATE editions SET aiutanti_intro = REPLACE(aiutanti_intro, 'Vuoi aiutare il postino a riempire la sua sacca? Offri un premio per il calendario: un oggetto in gioco oppure dei GIL.', 'Starlight si avvicina e Tullio vuole che a dicembre, ogni giorno, qualcuno della community trovi un regalo nel calendario dell''Avvento. Da solo però non ce la fa: vuoi aiutarlo a riempire la sua dispensa dei doni? Offri un premio: un oggetto in gioco oppure dei GIL.')`,
  `UPDATE editions SET aiutanti_intro = REPLACE(aiutanti_intro, 'Aiutante del postino', 'Aiutante di Tullio')`,
];
const MIGRATIONS = { 1: V1, 2: V2, 3: V3, 4: V4, 5: V5, 6: V6, 7: V7, 8: V8, 9: V9, 10: V10, 11: V11, 12: V12, 13: V13, 14: V14, 15: V15, 16: V16, 17: V17, 18: V18, 19: V19, 20: V20, 21: V21, 22: V22, 23: V23, 24: V24, 25: V25, 26: V26, 27: V27, 28: V28, 29: V29, 30: V30, 31: V31, 32: V32, 33: V33 };

const COME_FUNZIONA_2026 = `Ogni giorno alle 00:00 si apre una busta con un nuovo capitolo della storia.

Nei giorni normali partecipi all'estrazione con un clic. Domeniche e feste hanno una sfida: rispondi correttamente e ottieni più biglietti.

A mezzanotte la busta si chiude e il sito estrae il vincitore. Chi non vince riceve comunque i Biscotti di Tullio.

Ogni partecipazione è una lettera ritrovata. Ai traguardi della community, tutti i partecipanti ricevono Biscotti extra.

I premi si consegnano in gioco dal 2 al 15 gennaio, su Light e Chaos.`;

const REGOLAMENTO_2026 = `# Chi può partecipare
Chi fa parte del server Discord di Our Elysion, accedendo con il proprio account. Un account per persona.

Chi gioca con la free trial di FFXIV partecipa a tutte le buste, conta per il traguardo della community e riceve i Biscotti di Tullio, ma non partecipa alle estrazioni dei premi, perché con la free trial non si possono ricevere oggetti in gioco.

# Orari
Ogni busta si apre alle 00:01 e si chiude alle 23:59 dello stesso giorno, ora italiana. L'estrazione avviene in automatico alle 00:00.

# Sorteggi e sfide
Nei giorni normali basta un clic per partecipare. Nei giorni di sfida si risponde a una domanda: la risposta giusta vale più biglietti. Le risposte giuste si scoprono dopo l'estrazione.

# Come si estrae
L'estrazione premia la costanza: ogni giorno in cui partecipi conta. Chi non ha ancora vinto niente ha sempre la precedenza; dopo, i premi vanno a chi ha vinto meno rispetto ai giorni giocati, quindi chi partecipa più spesso ha più occasioni. A parità decide la sorte. Nessuno vince più di un premio al giorno, né il premio che ha offerto.

# Limite di vincite
Ogni persona può vincere un numero limitato di premi in tutto il calendario. Chi ha raggiunto il limite continua a partecipare per i Biscotti e per il traguardo della community.

# Consegna dei premi
Dal 2 al 15 gennaio, in gioco, sul mondo indicato nel profilo (Light o Chaos). Chi non risulta raggiungibile entro il 15 gennaio perde il premio, che torna nel montepremi.

# Correttezza
Account multipli o tentativi di aggirare il sito portano all'esclusione dall'evento.`;

const SFIDE_2026 = { 1: "Apertura", 6: "S. Nicola", 8: "Immacolata", 13: "S. Lucia", 20: "", 24: "Vigilia", 25: "Natale" };

let ready = false;

export async function ensureSchema(env) {
  if (ready) return;
  const row = await env.DB.prepare(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='settings'"
  ).first();
  let version = 0;
  if (row) {
    const v = await env.DB.prepare("SELECT value FROM settings WHERE key='schema_version'").first();
    version = v ? Number(v.value) : 0;
  }
  if (version < 1) {
    await env.DB.batch(V1.map((s) => env.DB.prepare(s)));
    await seed(env);
    version = 1;
  }
  for (let v = version + 1; v <= SCHEMA_VERSION; v++) {
    try {
      await env.DB.batch(MIGRATIONS[v].map((s) => env.DB.prepare(s)));
    } catch (e) {
      // Un'altra richiesta potrebbe aver già applicato la stessa migrazione
      const cur = await env.DB.prepare("SELECT value FROM settings WHERE key='schema_version'").first();
      if (!cur || Number(cur.value) < v) throw e;
    }
  }
  if (version < SCHEMA_VERSION) {
    await env.DB.prepare(
      "INSERT INTO settings(key,value) VALUES('schema_version',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value"
    ).bind(String(SCHEMA_VERSION)).run();
  }
  await seed(env);
  ready = true;
}

async function seed(env) {
  const cur = await env.DB.prepare("SELECT value FROM settings WHERE key='edizione_corrente'").first();
  if (cur) return;
  const year = 2026;
  const tappe = JSON.stringify([{ s: 100, b: 50 }, { s: 200, b: 100 }, { s: 300, b: 200 }]);
  const stmts = [
    env.DB.prepare(
      `INSERT OR IGNORE INTO editions(year,inizio,fine,consegna_da,consegna_a,titolo,sottotitolo,intro,come_funziona,regolamento,tappe)
       VALUES(?,?,?,?,?,?,?,?,?,?,?)`
    ).bind(
      year, "2026-12-01", "2026-12-25", "2027-01-02", "2027-01-15",
      "Le lettere perdute",
      "1° – 25 dicembre · una lettera al giorno",
      "Una tempesta di neve su Ishgard ha sparso la posta di un moogle per tutta Eorzea. Ogni giorno si apre una busta: leggi il capitolo, partecipa e aiuta a ritrovare le lettere.",
      COME_FUNZIONA_2026, REGOLAMENTO_2026, tappe
    ),
  ];
  for (let n = 1; n <= 25; n++) {
    const sfida = n in SFIDE_2026;
    stmts.push(
      env.DB.prepare(
        "INSERT OR IGNORE INTO days(edition,n,tipo,etichetta,titolo) VALUES(?,?,?,?,?)"
      ).bind(year, n, sfida ? "sfida" : "sorteggio", sfida ? SFIDE_2026[n] : "", `Capitolo ${n}`)
    );
  }
  stmts.push(env.DB.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('edizione_corrente',?)").bind(String(year)));
  await env.DB.batch(stmts);
}

export async function currentEdition(env) {
  // una sola richiesta al database
  return env.DB.prepare(
    "SELECT * FROM editions WHERE year = (SELECT CAST(value AS INTEGER) FROM settings WHERE key='edizione_corrente')"
  ).first();
}
