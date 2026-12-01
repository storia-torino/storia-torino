"""Converte il Google Doc del rapporto (esportato in Markdown dal servizio del sito) in report/rapporto.md.

Uso: python report/da_drive.py risposta.json report/rapporto.md
Il Doc deve contenere, prima del testo, la tabella «Campo | Valore» con titolo, sottotitolo,
versione, data e stato: diventa la testata della pagina. Tutto ciò che sta sopra la tabella
(titolo del documento e nota per chi scrive) non va sul sito.
Se qualcosa non torna, lo script esce con errore e il sito usa il rapporto.md già presente.
"""
import json
import re
import sys

ESC = re.compile(r"\\([\\`*_{}\[\]()#+\-.!>|~])")
CAMPI = ["titolo", "sottotitolo", "versione", "data", "stato"]

risposta = json.load(open(sys.argv[1], encoding="utf-8"))
if not risposta.get("ok") or not risposta.get("testo"):
    sys.exit("il servizio non ha restituito il rapporto: " + str(risposta.get("errore")))
righe = risposta["testo"].replace("\r\n", "\n").split("\n")

# 1. testata: la prima tabella «Campo | Valore»
inizio = next((i for i, r in enumerate(righe) if re.match(r"^\|\s*Campo\s*\|\s*Valore\s*\|", r)), None)
if inizio is None:
    sys.exit("manca la tabella Campo | Valore in cima al documento")
meta, i = {}, inizio + 2
while i < len(righe) and righe[i].startswith("|"):
    celle = [c.strip() for c in righe[i].strip().strip("|").split("|")]
    if len(celle) >= 2:
        meta[ESC.sub(r"\1", celle[0]).lower()] = ESC.sub(r"\1", celle[1]).replace("**", "")
    i += 1
mancano = [c for c in CAMPI if not meta.get(c)]
if mancano:
    sys.exit("nella tabella mancano: " + ", ".join(mancano))
corpo = righe[i:]

# 2. pulizia di ciò che l'esportazione di Google aggiunge
out = []
for r in corpo:
    m = re.match(r"^(#{1,6})\s+(.*)$", r)
    if m:  # titoli: via il grassetto e le barre davanti ai punti («1\. Perché»)
        r = m.group(1) + " " + ESC.sub(r"\1", m.group(2).replace("**", "")).strip()
    r = re.sub(r"^>\s?(?=(\d+\.|[*+-])\s)", "", r)  # elenchi messi dentro una citazione
    out.append(r)
# link alle pagine del sito: diventano relativi (restano nella stessa scheda del browser)
testo_tmp = "\n".join(out)
testo_tmp = re.sub(r"\]\((?:https?://storia-torino\.github\.io/storia-torino/|https?://docs\.google\.com/(?!document|spreadsheets|forms|presentation))", "](", testo_tmp)
out = testo_tmp.split("\n")
# paragrafo che comincia in grassetto con «In arrivo.» (o con un grassetto che finisce con «in arrivo.»): riquadro giallo
out = [f'<div class="in-arrivo" markdown="1">\n{r}\n</div>' if re.match(r"^\*\*(?:in arrivo\.|[^*]*in arrivo\.\*\*)", r, re.I) else r for r in out]
# un a capo forzato («  » a fine riga) tra due paragrafi diventa un paragrafo nuovo
testo = "\n".join(out)
testo = re.sub(r" {2,}\n(?!\s*(\d+\.|[*+-]|\|)\s)", "\n\n", testo)
testo = re.sub(r" {2,}\n", "\n", testo)
testo = re.sub(r"\n{3,}", "\n\n", testo).strip() + "\n"

if len(testo) < 2000 or "## " not in testo:
    sys.exit("il testo sembra troppo corto: lascio il rapporto com'era")

testata = "---\n" + "\n".join(f"{c}: {meta[c]}" for c in CAMPI)
if risposta.get("modificato"):
    testata += "\nmodificato: " + risposta["modificato"]
open(sys.argv[2], "w", encoding="utf-8").write(testata + "\n---\n\n" + testo)
print("rapporto aggiornato dal Google Doc:", len(testo), "caratteri")
