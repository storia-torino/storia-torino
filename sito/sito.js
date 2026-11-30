/* Stor-IA di Torino — funzioni comuni a tutte le pagine.
   Non serve modificarlo: date e link stanno in config.js. */
(function () {
  "use strict";
  var C = window.STORIA || {};
  var S = (window.StorIA = {});

  /* ---------- codice partecipante (pseudonimo, es. S1-07) ----------
     Arriva dal QR (…?codice=S1-07) o lo scrive la persona.
     Resta solo in questa scheda del browser (sessionStorage). Nessun nome, nessuna email. */
  var FORMATO = /^[A-Z0-9][A-Z0-9-]{1,11}$/;
  S.pulisciCodice = function (v) {
    v = String(v || "").trim().toUpperCase().replace(/\s+/g, "");
    return FORMATO.test(v) ? v : null;
  };
  S.codice = function () {
    try { return sessionStorage.getItem("storia-codice"); } catch (e) { return S._codice || null; }
  };
  S.salvaCodice = function (v) {
    var c = S.pulisciCodice(v);
    if (!c) return null;
    S._codice = c;
    try { sessionStorage.setItem("storia-codice", c); } catch (e) {}
    return c;
  };
  S.segnaFatto = function (passo) {
    try { sessionStorage.setItem("storia-fatto-" + passo, "1"); } catch (e) {}
  };
  S.fatto = function (passo) {
    try { return sessionStorage.getItem("storia-fatto-" + passo) === "1"; } catch (e) { return false; }
  };
  (function () {
    var p = new URLSearchParams(location.search).get("codice");
    if (p) {
      S.salvaCodice(p);
      // toglie il codice dalla barra degli indirizzi, così non finisce in cronologia o screenshot
      var u = new URL(location.href); u.searchParams.delete("codice");
      history.replaceState(null, "", u.pathname + u.search + u.hash);
    }
  })();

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
    var nav = VOCI.map(function (v) {
      return '<li><a href="' + v[0] + '"' + (v[2] === pagina ? ' aria-current="page"' : "") + ">" + v[1] + "</a></li>";
    }).join("");
    var h = '<a class="salta" href="#contenuto">Vai al contenuto</a>' + barra +
      '<header class="nav"><div class="wrap"><a class="marchio" href="index.html"><img src="favicon.svg" alt="" width="34" height="34"><span class="nome">Stor<span>-IA</span> di Torino</span></a>' +
      '<button class="menu-btn" aria-expanded="false" aria-controls="menu">Menu</button>' +
      '<nav id="menu" aria-label="Principale"><ul>' + nav + "</ul></nav></div></header>";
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

  document.addEventListener("DOMContentLoaded", function () { testata(); piede(); });
})();
