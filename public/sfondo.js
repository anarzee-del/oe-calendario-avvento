// Sfondo trasparente per le immagini dei premi (23/12/2026, idea di Altea). Tutto nel browser: nessun servizio esterno.
// Riconosce due casi: lo sfondo grigio sfumato delle icone di FFXIV (sempre lo stesso) e uno sfondo in tinta unita
// (es. il bianco delle mount). Con sfondi diversi, o già trasparenti, l'immagine resta com'è.
// Come funziona: per ogni punto si calcola la "salita" minima da superare per arrivarci dal bordo (quanto il colore si
// scosta dallo sfondo lungo la strada migliore). Un oggetto chiaro chiuso da un contorno scuro resta quindi pieno.

// colore dello sfondo delle icone, misurato su una trentina di icone: u e v vanno da -1 a 1
const GRIGIO = [
  [128.16, 3.24, 31.59, -49.11, -41.65, 1.29, -1.28, -6.21, 36.21, -20.78, -14.92],
  [125.77, 3.09, 30.18, -46.64, -39.96, 1.31, -1.17, -5.79, 35.1, -20.02, -13.9],
  [112.9, 2.55, 25.5, -38.96, -32.96, 1.17, -0.17, -4.43, 29.52, -17.03, -11.86]];
function grigioIcona(x, y, w, h, out) {
  const u = ((x + 0.5) / w) * 2 - 1, v = ((y + 0.5) / h) * 2 - 1, uu = u * u, vv = v * v;
  const t = [1, u, v, uu, vv, u * v, uu * uu, vv * vv, uu * vv, vv * v, uu * v];
  for (let k = 0; k < 3; k++) { let s = 0; for (let i = 0; i < 11; i++) s += GRIGIO[k][i] * t[i]; out[k] = s; }
}
const mediana = (a) => a.sort((x, y) => x - y)[a.length >> 1];

/** Toglie lo sfondo dai pixel (RGBA). Restituisce { dati, tipo } oppure { tipo: "gia" | "no" } se non c'è niente da fare. */
export function togliSfondo(px, w, h) {
  const N = w * h, bordo = [];
  const sp = Math.max(1, Math.round(Math.min(w, h) / 40));
  let vuoti = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (x >= sp && y >= sp && x < w - sp && y < h - sp) continue;
    const i = y * w + x;
    if (px[i * 4 + 3] < 200) vuoti++; else bordo.push(i);
  }
  const quanti = bordo.length + vuoti;
  if (vuoti > quanti * 0.4) return { tipo: "gia" };
  const c = [0, 0, 0], tinta = [0, 1, 2].map((k) => mediana(bordo.map((i) => px[i * 4 + k])));
  const scosta = (i, b) => Math.max(Math.abs(px[i * 4] - b[0]), Math.abs(px[i * 4 + 1] - b[1]), Math.abs(px[i * 4 + 2] - b[2]));
  const quota = (f) => bordo.filter(f).length / bordo.length;
  let tipo = "no";
  if (quota((i) => scosta(i, tinta) < 8) > 0.7) tipo = "tinta";
  if (quota((i) => { grigioIcona(i % w, (i / w) | 0, w, h, c); return scosta(i, c) < 16; }) > 0.6) tipo = "icona";
  if (tipo === "no") return { tipo };
  const chiaro = tipo === "tinta" && Math.min(...tinta) > 235;
  const lo = tipo === "icona" ? 11 : 5, hi = tipo === "icona" ? 24 : chiaro ? 90 : 45;
  // scostamento dallo sfondo, appena ammorbidito contro il rumore della compressione
  const d = new Float32Array(N), s = new Uint8Array(N), sf = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    if (tipo === "icona") grigioIcona(i % w, (i / w) | 0, w, h, c); else { c[0] = tinta[0]; c[1] = tinta[1]; c[2] = tinta[2]; }
    sf.set(c, i * 3); d[i] = px[i * 4 + 3] < 200 ? 0 : scosta(i, c);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let t = 0, p = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const q = a || b ? (a && b ? 0.02 : 0.1) : 0.6; t += d[Y * w + X] * q; p += q;
    }
    s[y * w + x] = Math.min(255, t / p);
  }
  // salita minima dal bordo (code per valore: si parte dai punti più simili allo sfondo)
  const m = new Uint8Array(N).fill(255), visto = new Uint8Array(N), code = Array.from({ length: 256 }, () => []);
  const metti = (i, v) => { if (!visto[i]) { visto[i] = 1; m[i] = v; code[v].push(i); } };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!x || !y || x === w - 1 || y === h - 1) metti(y * w + x, s[y * w + x]);
  for (let v = 0; v < 256; v++) for (let k = 0; k < code[v].length; k++) {
    const i = code[v][k], x = i % w;
    if (x) metti(i - 1, Math.max(v, s[i - 1]));
    if (x < w - 1) metti(i + 1, Math.max(v, s[i + 1]));
    if (i >= w) metti(i - w, Math.max(v, s[i - w]));
    if (i < N - w) metti(i + w, Math.max(v, s[i + w]));
  }
  // nelle icone un alone luminoso (torce, magie) sfuma più a lungo di un contorno
  // (24/12) se così resta quasi tutto mezzo trasparente, luce e sfondo sono mescolati (la torcia): seconda passata, "fiamma",
  // che tiene solo i punti di colore davvero caldo e toglie l'alone
  const passata = (fiamma) => {
  const dati = new Uint8ClampedArray(px); let tolti = 0, meta = 0;
  for (let i = 0; i < N; i++) {
    let su = fiamma ? 34 : hi;
    const dr = px[i * 4] - sf[i * 3], dg = px[i * 4 + 1] - sf[i * 3 + 1], db = px[i * 4 + 2] - sf[i * 3 + 2];
    if (tipo === "icona" && dr + dg > 8 && (dr + dg) / 2 - db > 5 && m[i] - s[i] < 6) su = 60;
    // punto simile allo sfondo ma chiuso da un contorno: fa parte dell'oggetto, resta pieno
    if (chiaro) su -= 52 * Math.min(1, Math.max(0, (m[i] - s[i] - 4) / 12));
    let a = Math.min(1, Math.max(0, (m[i] - (fiamma ? 22 : lo)) / (su - (fiamma ? 22 : lo))));
    if (fiamma && m[i] - s[i] < 6 && s[i] < 60 && (dg > 4 || m[i] < 28)) a = Math.min(a, Math.max(0, Math.min(1, ((dr + dg) / 2 - db - 34) / 36)));
    if (a < 1) {
      const q = Math.max(a, 0.05);
      for (let k = 0; k < 3; k++) dati[i * 4 + k] = (px[i * 4 + k] - sf[i * 3 + k] * (1 - q)) / q;
      dati[i * 4 + 3] = px[i * 4 + 3] * a;
    }
    if (a < 0.1) tolti++; else if (a < 0.9) meta++;
  }
  if (fiamma) { // richiude le fessure sottili dentro all'oggetto (il riflesso lungo il manico): allarga di 3 punti e restringe
    const giro = (da, pieno) => { const z = new Uint8Array(N); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let ok = !pieno; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const X = x + a, Y = y + b; if (a * a + b * b > 10 || X < 0 || Y < 0 || X >= w || Y >= h) continue; if (!!da[Y * w + X] === pieno) ok = pieno; }
      z[y * w + x] = ok ? 1 : 0; } return z; };
    const visti = new Uint8Array(N); for (let i = 0; i < N; i++) visti[i] = dati[i * 4 + 3] > 120 ? 1 : 0;
    const chiusi = giro(giro(visti, true), false);
    for (let i = 0; i < N; i++) if (chiusi[i] && !visti[i]) { for (let k = 0; k < 4; k++) dati[i * 4 + k] = px[i * 4 + k]; tolti--; }
  }
  return { dati, tolti, meta };
  };
  const mescolata = (x) => tipo === "icona" && x.meta > (N - x.tolti) * 0.4;
  let x = passata(false);
  if (mescolata(x)) x = passata(true);
  // se non è sparito quasi niente o quasi tutto, o è ancora quasi tutto mezzo trasparente, meglio non toccare
  if (x.tolti < N * 0.03 || x.tolti > N * 0.985 || mescolata(x)) return { tipo: "no" };
  return { dati: x.dati, tipo };
}
