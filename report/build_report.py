"""Trasforma report/rapporto.md nella pagina del sito report.html.

Uso: python report/build_report.py [percorso di uscita]
Il testo si scrive nel Google Doc «08.1 Stor-IA – Rapporto di ricerca (testo del sito)»
(cartella Drive 08.1_Report finale). Va sul sito solo dopo il check del gruppo: si avvia a mano
il workflow «Controlla i dati e pubblica il sito» con la casella «Prendi il testo del rapporto dal
Google Doc». GitHub lo legge tramite il servizio del sito, lo converte con report/da_drive.py in
rapporto.md e ripubblica la pagina: non modificare rapporto.md a mano, verrebbe sovrascritto. Questo script aggiunge testata, indice laterale e stile del sito.
"""
import html
import re
import sys
from pathlib import Path

import markdown

QUI = Path(__file__).resolve().parent
testo = (QUI / "rapporto.md").read_text(encoding="utf-8")

# intestazione tra le due righe ---
meta = {}
m = re.match(r"^---\n(.*?)\n---\n", testo, re.S)
if m:
    for riga in m.group(1).splitlines():
        if ":" in riga:
            k, v = riga.split(":", 1)
            meta[k.strip()] = v.strip()
    testo = testo[m.end():]

md = markdown.Markdown(
    extensions=["tables", "attr_list", "md_in_html", "toc"],
    extension_configs={"toc": {"toc_depth": "2-3", "permalink": False}},
)
corpo = md.convert(testo)
indice = md.toc

# link esterni in una nuova scheda; tabelle scorrevoli su telefono
corpo = re.sub(r'<a href="(https?://[^"]+)"', r'<a href="\1" target="_blank" rel="noopener"', corpo)
corpo = corpo.replace("<table>", '<div class="tabella"><table>').replace("</table>", "</table></div>")

e = html.escape
modificato = ""
if meta.get("modificato"):  # aggiunto da da_drive.py: data dell'ultima modifica del Google Doc
    from datetime import datetime, timezone, timedelta
    try:
        d = datetime.fromisoformat(meta["modificato"].replace("Z", "+00:00")).astimezone(timezone(timedelta(hours=1)))
        modificato = f'\n    <p class="piccolo">Ultima modifica del testo: {d:%d/%m/%Y, %H:%M}</p>'
    except ValueError:
        pass
# «Il progetto in numeri»: numeri a mano da numeri_progetto.json, gli altri contati dai file del repository
import csv, json
RADICE = QUI.parent
NP = json.loads((QUI / "numeri_progetto.json").read_text(encoding="utf-8"))
def _righe(p):
    with open(p, encoding="utf-8", newline="") as f:
        return [r for r in csv.DictReader(f)]
_cat = RADICE / "kb" / "catalogo"
_ids = {(r.get("ID") or "").strip() for f in [_cat / "catalogo_fonti.csv", *sorted(_cat.glob("nuove_fonti_*.csv"))] for r in _righe(f)} - {""}
_luoghi = json.loads((RADICE / "luoghi" / "luoghi.geojson").read_text(encoding="utf-8"))["features"]
_date = _righe(RADICE / "kb" / "testi" / "linea_del_tempo_1899-2027.csv")
_docs = _righe(_cat / "indice_documenti_kb.csv")
def _it(n): return f"{n:,}".replace(",", ".")
numeri = [
    (NP["partecipanti"]["valore"], NP["partecipanti"]["testo"], NP["partecipanti"]["fonte"]),
    (NP["ore_ai"]["valore"], NP["ore_ai"]["testo"], NP["ore_ai"]["fonte"]),
    (_it(len(_docs)), "documenti nella knowledge base, etichettati per personaggio", "indice dei documenti (kb/catalogo), si aggiorna da solo"),
    (NP["parole_fonti"]["valore"], NP["parole_fonti"]["testo"], NP["parole_fonti"]["fonte"]),
    (_it(len(_ids)), "fonti nel catalogo", "cataloghi in kb/catalogo, si aggiorna da solo"),
    (_it(len(_luoghi)), "luoghi sulla mappa", "dati della mappa, si aggiorna da solo"),
    (_it(len(_date)), "date sulla linea del tempo, dal 1899 al 2027", "linea del tempo (kb/testi), si aggiorna da sola"),
    (_it(sum(len(f["properties"].get("immagini", [])) for f in _luoghi)), "foto «com'era / com'è» con autore e licenza", "dati della mappa, si aggiorna da solo"),
    (_it(sum(len(f["properties"].get("video", [])) for f in _luoghi)), "video d'archivio collegati ai luoghi", "dati della mappa, si aggiorna da solo"),
    (NP["mb_drive"]["valore"], NP["mb_drive"]["testo"], NP["mb_drive"]["fonte"]),
]
blocco_numeri = "".join(f'<div class="scheda numero"><b>{e(v)}</b>{e(t)}<span class="nota-num">{e(fo)}</span></div>' for v, t, fo in numeri)

pagina = f"""<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(meta.get("titolo", "Rapporto di ricerca"))}</title>
<meta name="description" content="{e(meta.get("sottotitolo", ""))}">
<link rel="icon" href="favicon.svg">
<link rel="stylesheet" href="stile.css">
<script src="config.js"></script>
<script src="sito.js"></script>
</head>
<body data-pagina="report">
<main id="contenuto">
<section class="hero" style="padding:56px 0 48px">
  <div class="wrap" style="display:block">
    <p class="etichetta">Rapporto di ricerca · versione {e(meta.get("versione", ""))} · {e(meta.get("data", ""))}</p>
    <h1 style="font-size:clamp(34px,5vw,56px);max-width:900px">{e(meta.get("titolo", ""))}</h1>
    <p class="lead">{e(meta.get("sottotitolo", ""))}</p>
    <p class="stato-report">{e(meta.get("stato", ""))}</p>{modificato}
  </div>
</section>
<section class="in-numeri" aria-labelledby="titolo-numeri">
  <div class="wrap">
    <h2 id="titolo-numeri">Il progetto in numeri</h2>
    <div class="griglia-numeri">{blocco_numeri}</div>
    <p class="piccolo">Aggiornati al {e(NP["aggiornato"])}; i numeri della mappa e del catalogo si aggiornano da soli a ogni pubblicazione. Sotto ogni numero c'è da dove viene.</p>
  </div>
</section>
<section style="padding-top:40px">
  <div class="wrap report">
    <aside class="indice" aria-label="Indice del rapporto">
      <p class="etichetta">Indice</p>
      {indice}
      <p class="piccolo" style="margin-top:18px"><a href="https://github.com/storia-torino/storia-torino/commits/main/report/rapporto.md">Testo sorgente e cronologia delle modifiche</a></p>
    </aside>
    <article class="testo-report">
{corpo}
    </article>
  </div>
</section>
</main>
<script>
// evidenzia nell'indice la sezione che si sta leggendo
(function () {{
  var link = {{}};
  document.querySelectorAll(".indice a").forEach(function (a) {{ link[a.getAttribute("href").slice(1)] = a; }});
  var obs = new IntersectionObserver(function (voci) {{
    voci.forEach(function (v) {{
      if (v.isIntersecting && link[v.target.id]) {{
        document.querySelectorAll(".indice a.attivo").forEach(function (a) {{ a.classList.remove("attivo"); }});
        link[v.target.id].classList.add("attivo");
      }}
    }});
  }}, {{ rootMargin: "-20% 0px -70% 0px" }});
  document.querySelectorAll(".testo-report h2[id], .testo-report h3[id]").forEach(function (h) {{ obs.observe(h); }});
}})();
</script>
</body>
</html>
"""

uscita = Path(sys.argv[1]) if len(sys.argv) > 1 else QUI.parent / "_site" / "report.html"
uscita.parent.mkdir(parents=True, exist_ok=True)
uscita.write_text(pagina, encoding="utf-8")
print("scritto", uscita)
