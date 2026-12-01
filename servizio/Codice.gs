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

// I quattro Moduli v2 (cartella 01.3). Si modificano in Moduli Google come sempre: il sito si aggiorna da solo.
const MODULI = {
  iniziale:   '1Yb70kndQgVa7lv-5oEdab9NQGyXOPftbd8lU3QYuojw',
  preferenze: '1TRsRiO5rIMGdxQjBOCVv4Wj_1ZxVp0kUl7q4TbYk7JI',
  intermedio: '1UpeHFiATya0p14jcQpYMuAfC-HOjVr9MGg3nv_syESc',
  finale:     '1e533mF3HgBSx1jXczjI-BOg2i97n7eOEQx4otv51EbY'
};
// Cartella 06.1 «Dati pseudonimizzati (accesso ristretto)», dove nasce il Foglio del registro.
const CARTELLA_DATI = '1YPiuIxTX0no_1hUuQvobJY8lMeqMifg-';
// Condizioni ammesse nella scheda Sessioni (si possono combinare con +, es. «mappa+avatar»).
const ATTIVITA = ['mappa', 'avatar', 'materiali'];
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
    Questionari: ['ricevuto', 'codice', 'sessione', 'modulo', 'id_risposta_modulo', 'durata_secondi', 'risposte_json'],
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
      default: return { ok: true, servizio: 'Stor-IA', versione: 1 };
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

const T = FormApp.ItemType;
function navigazione(tipo, pagina) {
  if (tipo === FormApp.PageNavigationType.GO_TO_PAGE && pagina) return pagina.getId();
  if (tipo === FormApp.PageNavigationType.SUBMIT) return 'fine';
  if (tipo === FormApp.PageNavigationType.RESTART) return 'inizio';
  return null; // continua
}
function scelte(lista) {
  return lista.map(function (c) {
    const o = { v: c.getValue() };
    try { const n = navigazione(c.getPageNavigationType(), c.getGotoPage()); if (n) o.vai = n; } catch (e) {}
    return o;
  });
}

/** Legge un Modulo e lo trasforma in pagine e domande per il sito (con cache: si aggiorna quando il Modulo cambia). */
function struttura(chiave) {
  const id = MODULI[chiave];
  const versione = DriveApp.getFileById(id).getLastUpdated().getTime();
  const cache = CacheService.getScriptCache(), k = 'modulo-' + chiave;
  const c = cache.get(k);
  if (c) { const o = JSON.parse(c); if (o.versione === versione) return o; }

  const f = FormApp.openById(id);
  const out = { modulo: chiave, versione: versione, titolo: f.getTitle(), descrizione: f.getDescription(), pagine: [] };
  let pag = { id: 'p0', titolo: '', descrizione: '', dopo: null, elementi: [] };
  out.pagine.push(pag);
  f.getItems().forEach(function (it) {
    const t = it.getType(), base = { id: it.getId(), titolo: it.getTitle(), aiuto: it.getHelpText() };
    let el = null;
    switch (t) {
      case T.PAGE_BREAK: {
        const pb = it.asPageBreakItem();
        // la navigazione scritta su un salto pagina vale alla fine della pagina PRECEDENTE
        pag.dopo = navigazione(pb.getPageNavigationType(), pb.getGoToPage());
        pag = { id: it.getId(), titolo: it.getTitle(), descrizione: it.getHelpText(), dopo: null, elementi: [] };
        out.pagine.push(pag);
        return;
      }
      case T.SECTION_HEADER: el = { tipo: 'testo' }; break;
      case T.IMAGE: el = { tipo: 'testo' }; break;
      case T.TEXT: {
        el = { tipo: 'breve', obbligatoria: it.asTextItem().isRequired() };
        if (/codice/i.test(it.getTitle())) el.codice = true;      // lo compila il sito
        break;
      }
      case T.PARAGRAPH_TEXT: el = { tipo: 'lungo', obbligatoria: it.asParagraphTextItem().isRequired() }; break;
      case T.MULTIPLE_CHOICE: { const x = it.asMultipleChoiceItem();
        el = { tipo: 'singola', obbligatoria: x.isRequired(), scelte: scelte(x.getChoices()), altro: x.hasOtherOption() }; break; }
      case T.CHECKBOX: { const x = it.asCheckboxItem();
        el = { tipo: 'multipla', obbligatoria: x.isRequired(), scelte: scelte(x.getChoices()), altro: x.hasOtherOption() }; break; }
      case T.LIST: { const x = it.asListItem();
        el = { tipo: 'elenco', obbligatoria: x.isRequired(), scelte: scelte(x.getChoices()) }; break; }
      case T.SCALE: { const x = it.asScaleItem();
        el = { tipo: 'scala', obbligatoria: x.isRequired(), min: x.getLowerBound(), max: x.getUpperBound(),
               etMin: x.getLeftLabel(), etMax: x.getRightLabel() }; break; }
      case T.GRID: { const x = it.asGridItem();
        el = { tipo: 'griglia', obbligatoria: x.isRequired(), righe: x.getRows(), colonne: x.getColumns() }; break; }
      case T.CHECKBOX_GRID: { const x = it.asCheckboxGridItem();
        el = { tipo: 'griglia-multipla', obbligatoria: x.isRequired(), righe: x.getRows(), colonne: x.getColumns() }; break; }
      default:
        el = { tipo: 'non-supportato', nota: String(t) };
    }
    pag.elementi.push(Object.assign(base, el));
  });
  try { cache.put(k, JSON.stringify(out), 21600); } catch (e) {}   // 6 ore; oltre 100 KB non entra in cache, pazienza
  return out;
}

/* ---------------- Moduli: invio delle risposte ---------------- */

function salvaRisposte(d) {
  const v = verifica(d.codice);
  if (!MODULI[d.modulo]) throw errore('Modulo sconosciuto');
  if (v.fatti.indexOf(d.modulo) >= 0) return { gia: true };      // doppio invio (doppio clic, rete lenta): non duplicare

  const f = FormApp.openById(MODULI[d.modulo]);
  const r = d.risposte || {};
  let resp = f.createResponse();
  f.getItems().forEach(function (it) {
    const t = it.getType(), id = String(it.getId());
    let val = r[id];
    if (t === T.TEXT && /codice/i.test(it.getTitle())) val = v.codice;
    if (val === undefined || val === null || val === '' || (Array.isArray(val) && !val.length)) return;
    try {
      switch (t) {
        case T.TEXT: resp = resp.withItemResponse(it.asTextItem().createResponse(String(val))); break;
        case T.PARAGRAPH_TEXT: resp = resp.withItemResponse(it.asParagraphTextItem().createResponse(String(val))); break;
        case T.MULTIPLE_CHOICE: resp = resp.withItemResponse(it.asMultipleChoiceItem().createResponse(String(val))); break;
        case T.CHECKBOX: resp = resp.withItemResponse(it.asCheckboxItem().createResponse([].concat(val).map(String))); break;
        case T.LIST: resp = resp.withItemResponse(it.asListItem().createResponse(String(val))); break;
        case T.SCALE: resp = resp.withItemResponse(it.asScaleItem().createResponse(Number(val))); break;
        case T.GRID: {
          const x = it.asGridItem();
          resp = resp.withItemResponse(x.createResponse(x.getRows().map(function (_, i) { return val[i] == null ? null : String(val[i]); })));
          break;
        }
        case T.CHECKBOX_GRID: {
          const x = it.asCheckboxGridItem();
          resp = resp.withItemResponse(x.createResponse(x.getRows().map(function (_, i) { return val[i] ? [].concat(val[i]).map(String) : null; })));
          break;
        }
      }
    } catch (err) { console.warn('Risposta non valida per ' + it.getTitle() + ': ' + err); }
  });
  const inviata = resp.submit();
  // copia di sicurezza: se una risposta non entra nel Modulo, resta qui
  aggiungi('Questionari', [[new Date(), v.codice, v.sessione, d.modulo, inviata.getId(), Number(d.durata) || '', JSON.stringify(r).slice(0, 45000)]]);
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
