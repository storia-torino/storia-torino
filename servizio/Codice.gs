/**
 * Stor-IA di Torino · Servizio del sito (Google Apps Script, account UniTo)
 *
 * Il sito è statico (GitHub Pages) e non può salvare nulla. Questo script, pubblicato come
 * «app web» dall'account @unito.it, fa da ponte tra il sito e il Drive riservato:
 *   - legge le sessioni e le loro condizioni dal Foglio «Registro del sito» (scheda Sessioni);
 *   - assegna a ogni persona un codice pseudonimo (es. S03-K7QX);
 *   - legge le domande dai quattro Moduli Google e le manda al sito, che le mostra nella pagina;
 *   - rimanda le risposte negli stessi Moduli (finiscono nei fogli risposte di sempre);
 *   - salva nel Foglio il registro delle azioni sul sito (mappa, foto, chat…), sempre e solo col codice.
 * Nessun nome, email o indirizzo IP viene salvato.
 *
 * INSTALLAZIONE: vedi servizio/README.md
 */

/* ---------------- impostazioni ---------------- */

// I quattro Moduli v2 (cartella 01.3): qui c'è l'indirizzo PUBBLICO (quello che inizia con 1FAIpQL…, lo stesso di sito/config.js).
// Si modificano in Moduli Google come sempre: il sito legge la versione pubblicata, aggiornata entro 5 minuti.
// Il servizio non usa FormApp (troppo lento: quasi un minuto per modulo) ma legge e compila il modulo
// pubblicato, come fa il browser di chi lo compila: un secondo per leggere, un secondo per inviare.
const MODULI = {
  iniziale:   '1FAIpQLSdpFD7Lb6u8N1epPAi2Fit46b_KBe8kFwX61D0TudUFTnWMTw',
  preferenze: '1FAIpQLSc8fnE-ruGLTP0JtM-xcfudn9DhpvZYd2mWZbYT3jShgVimLQ',
  intermedio: '1FAIpQLSf1S1_r6b7QO77tinrMbgVyXZOV7KKcZQJzyF9eGNGl__AuiQ',
  finale:     '1FAIpQLScsutob7SeV9Ak5CRVYjpRCd0q9PWTFKYLSvmZ44oSlhES7Mg'
};
const URL_MODULO = function (k, pagina) { return 'https://docs.google.com/forms/d/e/' + MODULI[k] + '/' + pagina; };
// Cartella 06.1 «Dati pseudonimizzati (accesso ristretto)», dove nasce il Foglio del registro.
const CARTELLA_DATI = '1YPiuIxTX0no_1hUuQvobJY8lMeqMifg-';
// Condizioni ammesse nella scheda Sessioni (si possono combinare con +, es. «mappa+avatar»).
const ATTIVITA = ['mappa', 'avatar', 'materiali'];
// Google Doc del rapporto di ricerca (cartella 08.1): il sito ne pubblica il testo nella pagina report.html.
const RAPPORTO = '1ieCr96AqifvyyvTfuAebcjY5cdC4fg_ok0ygHbnGRZQ';
// Lettere per i codici: niente 0/O, 1/I/L, per non confondersi quando si ricopiano.
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/* ---------------- da eseguire UNA volta dall'editor ---------------- */

function prepara() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('FOGLIO')) {
    Logger.log('Il Foglio esiste già: ' + SpreadsheetApp.openById(props.getProperty('FOGLIO')).getUrl());
    return;
  }
  const ss = SpreadsheetApp.create('06.1 Stor-IA – Registro del sito (riservato)');
  DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(CARTELLA_DATI));
  const schede = {
    Sessioni: ['sessione', 'data', 'luogo', 'condizione', 'aperta', 'note'],
    Partecipanti: ['codice', 'sessione', 'condizione', 'creato', 'consenso_versione'],
    Questionari: ['ricevuto', 'codice', 'sessione', 'modulo', 'pagine_viste', 'durata_secondi', 'risposte_json'],
    Eventi: ['ricevuto', 'codice', 'sessione', 'quando', 'pagina', 'tipo', 'oggetto', 'dettaglio']
  };
  Object.keys(schede).forEach(function (nome, i) {
    const sh = i === 0 ? ss.getSheets()[0].setName(nome) : ss.insertSheet(nome);
    sh.getRange(1, 1, 1, schede[nome].length).setValues([schede[nome]]).setFontWeight('bold');
    sh.setFrozenRows(1);
  });
  ss.getSheetByName('Sessioni').getRange(2, 1, 2, 6).setValues([
    ['PROVA', '', 'Prova del sito', 'mappa+avatar', 'sì', 'Sessione per provare: le righe con sessione PROVA si possono cancellare'],
    ['S01', '2026-12-02', 'Feat House', 'mappa', 'no', 'Esempio: metti «sì» in «aperta» solo il giorno dell\'incontro']
  ]);
  ss.getSheetByName('Partecipanti').getRange('A:A').setNumberFormat('@');
  props.setProperty('FOGLIO', ss.getId());
  Logger.log('Creato il Foglio: ' + ss.getUrl());
}

/** Da eseguire dopo aver cambiato un Modulo se il sito mostra ancora la versione vecchia (di solito non serve). */
function svuotaCache() {
  const c = CacheService.getScriptCache();
  Object.keys(MODULI).forEach(function (k) { c.remove('modulo-' + k); });
  Logger.log('Fatto');
}

/** Prova dall'editor: controlla che i quattro Moduli si leggano. */
function prova() {
  Object.keys(MODULI).forEach(function (k) {
    const m = struttura(k);
    Logger.log(k + ': ' + m.pagine.length + ' pagine, ' +
      m.pagine.reduce(function (n, p) { return n + p.elementi.length; }, 0) + ' domande');
  });
}

/* ---------------- ingresso delle richieste ---------------- */

function doGet(e) {
  return rispondi(function () {
    const p = e.parameter || {};
    switch (p.azione) {
      case 'sessione': return infoSessione(p.sessione);
      case 'verifica': return verifica(p.codice);
      case 'modulo': {
        partecipante(p.codice);
        if (!MODULI[p.id]) throw errore('Modulo sconosciuto');
        return struttura(p.id);
      }
      case 'rapporto': return rapporto();
      default: return { ok: true, servizio: 'Stor-IA', versione: 2 };
    }
  });
}

function doPost(e) {
  return rispondi(function () {
    const d = JSON.parse((e.postData && e.postData.contents) || '{}');
    switch (d.azione) {
      case 'nuovoCodice': return nuovoCodice(d.sessione, d.consenso);
      case 'risposte': return salvaRisposte(d);
      case 'eventi': return salvaEventi(d);
      default: throw errore('Azione sconosciuta');
    }
  });
}

function rispondi(f) {
  let out;
  try { out = f(); if (out.ok === undefined) out.ok = true; }
  catch (err) { out = { ok: false, errore: err.pubblico ? err.message : 'Errore del servizio, riprova tra poco' }; console.error(err); }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function errore(msg) { const e = new Error(msg); e.pubblico = true; return e; }

/* ---------------- Rapporto ---------------- */

/** Testo del Google Doc del rapporto, esportato in Markdown (lo legge GitHub quando ricostruisce il sito). */
function rapporto() {
  const r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + RAPPORTO + '/export?mimeType=text%2Fmarkdown',
    { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw errore('Il rapporto non si legge (' + r.getResponseCode() + ')');
  return { testo: r.getContentText('UTF-8'), modificato: DriveApp.getFileById(RAPPORTO).getLastUpdated().toISOString() };
}

/* ---------------- Foglio ---------------- */

function foglio(nome) {
  const id = PropertiesService.getScriptProperties().getProperty('FOGLIO');
  if (!id) throw errore('Servizio non ancora preparato');
  return SpreadsheetApp.openById(id).getSheetByName(nome);
}
function righe(nome) {
  const sh = foglio(nome), v = sh.getDataRange().getValues(), t = v.shift();
  return v.map(function (r) { const o = {}; t.forEach(function (k, i) { o[k] = r[i]; }); return o; });
}
function aggiungi(nome, valori) {
  if (!valori.length) return;
  const sh = foglio(nome), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { sh.getRange(sh.getLastRow() + 1, 1, valori.length, valori[0].length).setValues(valori); }
  finally { lock.releaseLock(); }
}

/* ---------------- sessioni e codici ---------------- */

function sessione(id) {
  id = String(id || '').trim().toUpperCase();
  const s = righe('Sessioni').filter(function (r) { return String(r.sessione).trim().toUpperCase() === id; })[0];
  if (!s) throw errore('Sessione non trovata: controlla il QR code o chiedi allo staff');
  const cond = String(s.condizione || '').toLowerCase().split(/[+,\s]+/).filter(function (a) { return ATTIVITA.indexOf(a) >= 0; });
  return { sessione: id, data: s.data instanceof Date ? Utilities.formatDate(s.data, 'Europe/Rome', 'yyyy-MM-dd') : String(s.data || ''),
           luogo: String(s.luogo || ''), condizione: cond, aperta: /^(s[iì]|yes|x|1|true)$/i.test(String(s.aperta).trim()) };
}
function infoSessione(id) { return sessione(id); }

function nuovoCodice(idSessione, consenso) {
  const s = sessione(idSessione);
  if (!s.aperta) throw errore('Questa sessione non è aperta in questo momento');
  if (!consenso) throw errore('Serve il consenso all\'informativa');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = foglio('Partecipanti');
    const usati = {};
    sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues().forEach(function (r) { usati[r[0]] = 1; });
    let codice;
    do {
      codice = s.sessione + '-';
      for (let i = 0; i < 4; i++) codice += ALFABETO.charAt(Math.floor(Math.random() * ALFABETO.length));
    } while (usati[codice]);
    const ora = new Date();
    sh.appendRow([codice, s.sessione, s.condizione.join('+'), ora, String(consenso).slice(0, 20)]);
    return { codice: codice, sessione: s.sessione, condizione: s.condizione, data: s.data, luogo: s.luogo };
  } finally { lock.releaseLock(); }
}

/** Cerca il codice tra i partecipanti (legge solo le prime tre colonne, per essere veloce). */
function partecipante(codice) {
  codice = String(codice || '').trim().toUpperCase();
  const sh = foglio('Partecipanti'), n = sh.getLastRow();
  const v = n > 1 ? sh.getRange(2, 1, n - 1, 3).getValues() : [];
  for (let i = 0; i < v.length; i++) {
    if (v[i][0] === codice) return { codice: codice, sessione: v[i][1], condizione: String(v[i][2]).split('+').filter(String) };
  }
  throw errore('Codice non trovato');
}
/** Moduli già inviati da un codice (legge solo le colonne codice e modulo, non le risposte). */
function moduliFatti(codice) {
  const sh = foglio('Questionari'), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 2, n - 1, 3).getValues().filter(function (r) { return r[0] === codice; }).map(function (r) { return r[2]; });
}
/** Controlla un codice e dice a che punto è (serve anche per riprendere da un altro telefono). */
function verifica(codice) {
  const p = partecipante(codice);
  p.fatti = moduliFatti(p.codice);
  return p;
}

/* ---------------- Moduli: lettura ---------------- */

/** Legge il Modulo pubblicato e lo trasforma in pagine e domande per il sito (cache di 5 minuti). */
function struttura(chiave) {
  const cache = CacheService.getScriptCache(), k = 'modulo-' + chiave;
  const c = cache.get(k);
  if (c) return JSON.parse(c);
  const r = UrlFetchApp.fetch(URL_MODULO(chiave, 'viewform'), { muteHttpExceptions: true, followRedirects: true });
  const m = r.getContentText().match(/FB_PUBLIC_LOAD_DATA_ = ([\s\S]*?);<\/script>/);
  if (r.getResponseCode() !== 200 || !m) throw errore('Il questionario non è raggiungibile: controlla che il Modulo accetti risposte');
  const out = analizzaModulo(JSON.parse(m[1]), chiave);
  try { cache.put(k, JSON.stringify(out), 300); } catch (e) {}
  return out;
}

/* Trasforma FB_PUBLIC_LOAD_DATA_ di un Modulo Google pubblicato in pagine e domande per il sito.
   Codici dei tipi: 0 breve, 1 lungo, 2 scelta singola, 3 elenco, 4 caselle, 5 scala, 6 titolo e descrizione,
   7 griglia, 8 sezione (salto pagina), 9 data, 10 ora, 11 immagine, 12 video. */
function analizzaModulo(d, chiave) {
  const f = d[1] || [], items = f[1] || [];
  const out = { modulo: chiave, titolo: f[8] || d[3] || '', descrizione: f[0] || '', pagine: [] };
  const vai = function (x) { if (x === -3) return 'fine'; if (x === -1) return 'inizio'; return x > 0 ? String(x) : null; };
  let pag = { id: 'p0', titolo: '', descrizione: '', dopo: null, elementi: [] };
  out.pagine.push(pag);
  items.forEach(function (it) {
    const id = String(it[0]), tipo = it[3], en = it[4] || [], e = en[0] || [];
    const base = { id: id, titolo: it[1] || '', aiuto: it[2] || '' };
    const scelte = function () {
      return (e[1] || []).filter(function (c) { return !c[4]; }).map(function (c) { const o = { v: String(c[0]) }; const n = vai(c[2]); if (n) o.vai = n; return o; });
    };
    const altro = (e[1] || []).some(function (c) { return c[4]; });
    let el;
    switch (tipo) {
      case 8:
        pag.dopo = vai(it[5]);
        pag = { id: id, titolo: it[1] || '', descrizione: it[2] || '', dopo: null, elementi: [] };
        out.pagine.push(pag);
        return;
      case 6: case 11: el = { tipo: 'testo' }; break;
      case 0: el = { tipo: 'breve', obbligatoria: !!e[2], entry: e[0] }; if (/codice/i.test(base.titolo)) el.codice = true; break;
      case 1: el = { tipo: 'lungo', obbligatoria: !!e[2], entry: e[0] }; break;
      case 2: el = { tipo: 'singola', obbligatoria: !!e[2], entry: e[0], scelte: scelte(), altro: altro }; break;
      case 3: el = { tipo: 'elenco', obbligatoria: !!e[2], entry: e[0], scelte: scelte() }; break;
      case 4: el = { tipo: 'multipla', obbligatoria: !!e[2], entry: e[0], scelte: scelte(), altro: altro }; break;
      case 5: {
        const v = (e[1] || []).map(function (c) { return Number(c[0]); });
        el = { tipo: 'scala', obbligatoria: !!e[2], entry: e[0], min: Math.min.apply(null, v), max: Math.max.apply(null, v),
               etMin: (e[3] || [])[0] || '', etMax: (e[3] || [])[1] || '' };
        break;
      }
      case 7: {
        const multi = !!(e[11] && e[11][0]);
        el = { tipo: multi ? 'griglia-multipla' : 'griglia', obbligatoria: en.some(function (r) { return !!r[2]; }),
               righe: en.map(function (r) { return (r[3] || [])[0] || ''; }), colonne: (e[1] || []).map(function (c) { return String(c[0]); }),
               entries: en.map(function (r) { return r[0]; }) };
        break;
      }
      default: el = { tipo: 'non-supportato', nota: 'tipo ' + tipo };
    }
    pag.elementi.push(Object.assign(base, el));
  });
  return out;
}

/* ---------------- Moduli: invio delle risposte ---------------- */

/** Spedisce le risposte al Modulo pubblicato, tutte insieme (pageHistory = pagine viste, nell'ordine). */
function salvaRisposte(d) {
  const v = verifica(d.codice);
  if (!MODULI[d.modulo]) throw errore('Modulo sconosciuto');
  if (v.fatti.indexOf(d.modulo) >= 0) return { gia: true };      // doppio invio (doppio clic, rete lenta): non duplicare

  const M = struttura(d.modulo), r = d.risposte || {};
  const viste = (Array.isArray(d.pagine) && d.pagine.length ? d.pagine : [0])
    .map(Number).filter(function (i) { return i >= 0 && i < M.pagine.length; });
  const parti = [], metti = function (k, val) { parti.push(encodeURIComponent(k) + '=' + encodeURIComponent(val)); };
  viste.forEach(function (i) {
    M.pagine[i].elementi.forEach(function (el) {
      const val = el.codice ? v.codice : r[el.id];
      if (val === undefined || val === null || val === '' || (Array.isArray(val) && !val.length)) return;
      const nota = {}; (el.scelte || []).forEach(function (c) { nota[c.v] = 1; });
      const scelta = function (x) {   // valore fuori elenco = «Altro»
        x = String(x);
        if (el.altro && !nota[x]) { metti('entry.' + el.entry, '__other_option__'); metti('entry.' + el.entry + '.other_option_response', x); }
        else metti('entry.' + el.entry, x);
      };
      switch (el.tipo) {
        case 'breve': case 'lungo': case 'elenco': case 'scala': metti('entry.' + el.entry, String(val)); break;
        case 'singola': scelta(val); break;
        case 'multipla': [].concat(val).forEach(scelta); break;
        case 'griglia': case 'griglia-multipla':
          el.entries.forEach(function (en, j) { if (val[j] != null) [].concat(val[j]).forEach(function (x) { metti('entry.' + en, String(x)); }); });
          break;
      }
    });
  });
  metti('pageHistory', viste.join(','));
  metti('fvv', '1');
  const resp = UrlFetchApp.fetch(URL_MODULO(d.modulo, 'formResponse'), {
    method: 'post', contentType: 'application/x-www-form-urlencoded', payload: parti.join('&'), muteHttpExceptions: true, followRedirects: true
  });
  const ok = resp.getResponseCode() === 200;
  // copia di sicurezza: le risposte restano qui anche se il Modulo le rifiuta
  aggiungi('Questionari', [[new Date(), v.codice, v.sessione, ok ? d.modulo : d.modulo + ' (NON ENTRATO NEL MODULO: ' + resp.getResponseCode() + ')',
                            viste.join(','), Number(d.durata) || '', JSON.stringify(r).slice(0, 45000)]]);
  if (!ok) throw errore('Il Modulo non ha accettato le risposte (errore ' + resp.getResponseCode() + '): sono salvate nel registro, avvisa lo staff');
  return { gia: false };
}

/* ---------------- registro delle azioni ---------------- */

function salvaEventi(d) {
  const v = partecipante(d.codice);
  const ev = (d.eventi || []).slice(0, 300);
  const ora = new Date();
  aggiungi('Eventi', ev.map(function (x) {
    let det = x.d === undefined ? '' : (typeof x.d === 'string' ? x.d : JSON.stringify(x.d));
    return [ora, v.codice, v.sessione, x.t ? new Date(x.t) : '', String(x.p || '').slice(0, 200),
            String(x.tipo || '').slice(0, 60), String(x.o || '').slice(0, 200), det.slice(0, 45000)];
  }));
  return { salvati: ev.length };
}
