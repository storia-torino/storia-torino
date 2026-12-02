/* Stor-IA di Torino — funzioni comuni a tutte le pagine.
   Non serve modificarlo: date e link stanno in config.js. */
(function () {
  "use strict";
  var C = window.STORIA || {};
  var S = (window.StorIA = {});

  /* ---------- codice partecipante (pseudonimo, es. S03-K7QX) ----------
     Lo assegna il servizio all'ingresso (partecipa.html?sessione=S03) oppure lo scrive la persona.
     Resta in questo browser (localStorage) finché la persona non preme «Esci»: così può chiudere
     la pagina e riprendere. Nessun nome, nessuna email. */
  var FORMATO = /^[A-Z0-9][A-Z0-9-]{1,11}$/;
  function leggi(k) { try { return localStorage.getItem(k); } catch (e) { return (S._mem || {})[k] || null; } }
  function scrivi(k, v) {
    try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }
    catch (e) { S._mem = S._mem || {}; S._mem[k] = v; }
  }
  S.pulisciCodice = function (v) {
    v = String(v || "").trim().toUpperCase().replace(/\s+/g, "");
    return FORMATO.test(v) ? v : null;
  };
  S.codice = function () { return leggi("storia-codice"); };
  S.salvaCodice = function (v, info) {
    var c = S.pulisciCodice(v);
    if (!c) return null;
    if (S.codice() && c !== S.codice()) S.esci();
    scrivi("storia-codice", c);
    if (info) {
      scrivi("storia-sessione", info.sessione || null);
      scrivi("storia-condizione", (info.condizione || []).join("+") || null);
      (info.fatti || []).forEach(function (m) { S.segnaFatto(m); });
    }
    return c;
  };
  S.sessione = function () { return leggi("storia-sessione"); };
  S.condizione = function () { var c = leggi("storia-condizione"); return c ? c.split("+") : null; };
  /* Chi è in una sessione vede solo le attività del suo gruppo; chi visita il sito senza codice vede tutto. */
  S.permesso = function (attivita) { var c = S.condizione(); return !c || c.indexOf(attivita) >= 0; };
  S.esci = function (silenzioso) {
    if (!silenzioso) S.svuota(true);
    ["storia-codice", "storia-sessione", "storia-condizione", "storia-coda", "storia-cena"].forEach(function (k) { scrivi(k, null); });
    ["iniziale", "preferenze", "individuale", "chat", "intermedio", "mappa", "finale"].forEach(function (m) { scrivi("storia-fatto-" + m, null); });
  };
  S.segnaFatto = function (passo) { scrivi("storia-fatto-" + passo, "1"); };
  S.fatto = function (passo) { return leggi("storia-fatto-" + passo) === "1"; };
  (function () {
    // vecchi link col codice nel QR (…?codice=S1-07): ancora accettati
    var p = new URLSearchParams(location.search).get("codice");
    if (p) {
      S.salvaCodice(p);
      var u = new URL(location.href); u.searchParams.delete("codice");
      history.replaceState(null, "", u.pathname + u.search + u.hash);
    }
  })();

  /* ---------- servizio UniTo (Apps Script) ---------- */
  S.servizio = function () { return C.servizio || null; };
  S.chiedi = function (param) {
    var u = new URL(C.servizio);
    Object.keys(param).forEach(function (k) { u.searchParams.set(k, param[k]); });
    return fetch(u.toString()).then(function (r) { return r.json(); });
  };
  S.manda = function (dati) {
    // text/plain evita la richiesta preliminare CORS, che Apps Script non gestisce
    return fetch(C.servizio, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(dati) })
      .then(function (r) { return r.json(); });
  };

  /* ---------- registro delle azioni (solo per chi ha un codice) ----------
     tipo: pagina, esci-pagina, luogo, foto, filtro, dossier, chat…  oggetto: es. L03  dettaglio: testo o oggetto */
  var PAGINA = location.pathname.replace(/^.*\/storia-torino/, "") || "/";
  function coda() { try { return JSON.parse(leggi("storia-coda") || "[]"); } catch (e) { return []; } }
  S.registra = function (tipo, oggetto, dettaglio) {
    if (!S.codice() || !C.servizio) return;
    var q = coda();
    q.push({ t: Date.now(), p: PAGINA, tipo: tipo, o: oggetto || "", d: dettaglio === undefined ? "" : dettaglio });
    scrivi("storia-coda", JSON.stringify(q.slice(-500)));
    if (q.length >= 20) S.svuota();
  };
  var inVolo = false;
  S.svuota = function (fineSessione) {
    var q = coda(), c = S.codice();
    if (!q.length || !c || !C.servizio || inVolo) return;
    var corpo = JSON.stringify({ azione: "eventi", codice: c, eventi: q });
    if (fineSessione && navigator.sendBeacon) {
      // alla chiusura della pagina: il browser lo spedisce anche se la pagina se ne va
      if (navigator.sendBeacon(C.servizio, new Blob([corpo], { type: "text/plain;charset=utf-8" }))) scrivi("storia-coda", "[]");
      return;
    }
    inVolo = true;
    fetch(C.servizio, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: corpo, keepalive: corpo.length < 60000 })
      .then(function (r) { return r.json(); })
      .then(function (r) { if (r.ok) scrivi("storia-coda", JSON.stringify(coda().slice(q.length))); })
      .catch(function () {})   // resta in coda, riprova al prossimo giro
      .then(function () { inVolo = false; });
  };
  var aperta = Date.now(), visibile = 0, daQuando = document.visibilityState === "visible" ? Date.now() : 0;
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") daQuando = Date.now();
    else { if (daQuando) visibile += Date.now() - daQuando; daQuando = 0; S.svuota(true); }
  });
  window.addEventListener("pagehide", function () {
    if (daQuando) visibile += Date.now() - daQuando;
    S.registra("esci-pagina", "", { secondi_aperta: Math.round((Date.now() - aperta) / 1000), secondi_visibile: Math.round(visibile / 1000) });
    S.svuota(true);
  });
  setInterval(function () { S.svuota(); }, 15000);
  document.addEventListener("DOMContentLoaded", function () { S.registra("pagina", document.title); });
  /* L'app della chat (in un iframe) può mandare i suoi eventi con
     parent.postMessage({ storia: "evento", tipo: "chat", oggetto: "riccardo", dettaglio: {...} }, "*") */
  window.addEventListener("message", function (e) {
    var m = e.data;
    if (!m || m.storia !== "evento" || typeof m.tipo !== "string") return;
    if (C.appChat && e.origin !== new URL(C.appChat).origin) return;
    S.registra(m.tipo.slice(0, 60), String(m.oggetto || "").slice(0, 200), m.dettaglio);
  });

  /* ---------- date ---------- */
  var TZ = "Europe/Rome";
  // fuso di Torino: +02:00 con l'ora legale (dall'ultima domenica di marzo all'ultima di ottobre), altrimenti +01:00
  function fuso(data) {
    var a = +data.slice(0, 4), ultimaDomenica = function (m) {
      var d = new Date(Date.UTC(a, m + 1, 0)); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d.toISOString().slice(0, 10);
    };
    return (data >= ultimaDomenica(2) && data < ultimaDomenica(9)) ? "+02:00" : "+01:00";
  }
  S.inizio = function (inc) {
    // senza orario si considera la fine della giornata, per non dare l'incontro per passato
    var ora = inc.ora || "23:59";
    return new Date(inc.data + "T" + ora + ":00" + fuso(inc.data));
  };
  S.dataLunga = function (inc) {
    var d = new Date(inc.data + "T12:00:00+01:00");
    var s = d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", timeZone: TZ });
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
  S.incontri = function () {
    return (C.incontri || []).slice().sort(function (a, b) { return a.data < b.data ? -1 : 1; });
  };
  S.prossimo = function () {
    var ora = Date.now();
    return S.incontri().filter(function (i) { return S.inizio(i).getTime() > ora; })[0] || null;
  };
  S.giorniA = function (inc) {
    var oggi = new Date().toLocaleDateString("sv-SE", { timeZone: TZ });
    return Math.round((Date.parse(inc.data) - Date.parse(oggi)) / 86400000);
  };

  /* ---------- Moduli Google ---------- */
  S.urlModulo = function (q, incorporato) {
    if (!q || !q.url) return null;
    var u;
    try { u = new URL(q.url); } catch (e) { return null; }
    if (u.hostname === "docs.google.com") {
      u.pathname = u.pathname.replace(/\/(viewform|formResponse|edit)?\/?$/, "/viewform");
      var keep = new URLSearchParams();
      if (incorporato) keep.set("embedded", "true");
      var c = S.codice();
      if (c && q.campoCodice) { keep.set("usp", "pp_url"); keep.set(q.campoCodice, c); }
      u.search = keep.toString();
    }
    return u.toString();
  };

  /* ---------- testata e piede comuni ---------- */
  var VOCI = [
    ["index.html", "Il progetto", "home"],
    ["index.html#incontri", "Incontri", "incontri"],
    ["partecipa.html", "Partecipa", "partecipa"],
    ["chat.html", "Personaggi", "chat"],
    ["mappa/", "Mappa", "mappa"],
    ["percorsi.html", "Percorsi", "percorsi"],
    ["report.html", "Report", "report"],
    ["fonti.html", "Fonti", "fonti"]
  ];
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }
  S.esc = esc;

  function testata() {
    var pagina = document.body.getAttribute("data-pagina");
    var p = S.prossimo();
    var barra = "";
    if (p) {
      var g = S.giorniA(p);
      var quando = g <= 0 ? "è oggi" : g === 1 ? "è domani" : "mancano " + g + " giorni";
      barra = '<div class="barra"><div class="wrap"><span>Prossimo incontro: ' + esc(S.dataLunga(p)) +
        (p.ora ? " · ore " + esc(p.ora) : "") + " · " + esc(p.luogo) + " · " + quando +
        '</span><a href="index.html#incontri">Vedi gli incontri →</a></div></div>';
    }
    var nav = VOCI.filter(function (v) {
      return !((v[2] === "mappa" || v[2] === "percorsi") && !S.permesso("mappa"));
    }).map(function (v) {
      return '<li><a href="' + v[0] + '"' + (v[2] === pagina ? ' aria-current="page"' : "") + ">" + v[1] + "</a></li>";
    }).join("");
    var h = '<a class="salta" href="#contenuto">Vai al contenuto</a>' + barra +
      '<header class="nav"><div class="wrap"><a class="marchio" href="index.html"><img src="favicon.svg" alt="" width="34" height="34"><span class="testo"><span class="nome">Stor<span>-IA</span> di Torino</span><span class="motto">un mosaico di racconti</span></span></a>' +
      '<button class="menu-btn" aria-expanded="false" aria-controls="menu">Menu</button>' +
      '<nav id="menu" aria-label="Principale"><ul>' + nav + "</ul></nav></div></header>";
    // chi partecipa a un incontro vede sempre il suo codice e la strada per tornare al percorso
    if (S.codice() && pagina !== "partecipa") {
      h += '<div class="barra-partecipante"><div class="wrap"><span>Codice <b>' + esc(S.codice()) + '</b></span><a href="partecipa.html">Torna al tuo percorso →</a></div></div>';
    }
    document.body.insertAdjacentHTML("afterbegin", h);
    var b = document.querySelector(".menu-btn"), n = document.getElementById("menu");
    b.addEventListener("click", function () {
      var a = n.classList.toggle("aperto"); b.setAttribute("aria-expanded", a ? "true" : "false");
    });
  }

  function piede() {
    var mail = C.email ? '<li><a href="mailto:' + esc(C.email) + '">Contatti</a></li>' : "";
    var h =
      '<section class="partner" aria-label="Partner"><div class="wrap gruppi">' +
      '<div><p class="etichetta">Realizzato da</p><div class="loghi"><img src="img/loghi/centro-einaudi.png" alt="Centro di Ricerca e Documentazione Luigi Einaudi" style="max-height:80px"></div></div>' +
      '<div><p class="etichetta">Con il sostegno di</p><div class="loghi"><img src="img/loghi/fondazione-crt.png" alt="Fondazione CRT"><img src="img/loghi/banca-italia.png" alt="Banca d\'Italia — Eurosistema" style="max-height:48px"></div></div>' +
      '<div><p class="etichetta">Community partner</p><div class="loghi"><a href="https://www.clubtosto.com/"><img src="img/loghi/club-tosto.png" alt="Club TOsto"></a><img src="img/loghi/global-shapers-turin.png" alt="Global Shapers Community Turin" style="max-height:80px"><img src="img/loghi/confindustria-giovani.png" alt="Confindustria Giovani Imprenditori" style="max-height:76px"></div></div>' +
      "</div></section>" +
      '<footer class="piede"><div class="wrap"><span>Stor-IA di Torino · un progetto del Centro Einaudi · 2026</span><ul>' +
      '<li><a href="' + esc(C.github || "#") + '">GitHub</a></li><li><a href="fonti.html">Fonti e licenze</a></li><li><a href="privacy.html">Privacy</a></li>' + mail +
      "</ul></div></footer>";
    document.body.insertAdjacentHTML("beforeend", h);
  }

  document.addEventListener("DOMContentLoaded", function () {
    // la mappa ha una sua impaginazione: testata e piede solo nelle pagine del sito
    if (document.body.hasAttribute("data-pagina")) { testata(); piede(); }
  });
})();
