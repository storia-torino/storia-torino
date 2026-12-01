"""Trasforma report/rapporto.md nella pagina del sito report.html.

Uso: python report/build_report.py [percorso di uscita]
Il testo si scrive nel Google Doc «08.1 Stor-IA – Rapporto di ricerca (testo del sito)»
(cartella Drive 08.1_Report finale). Ogni mezz'ora GitHub lo legge tramite il servizio del sito,
lo converte con report/da_drive.py in rapporto.md e ripubblica la pagina: non modificare
rapporto.md a mano, verrebbe sovrascritto. Questo script aggiunge testata, indice laterale e stile del sito.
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
