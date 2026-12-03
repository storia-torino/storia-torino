"""Controlli automatici sui dati (eseguiti anche da GitHub Actions a ogni modifica).

- ogni luogo ha i campi obbligatori, un ID unico L00 (o L000) e coordinate dentro l'area di Torino
- ogni fonte citata ha un URL o è segnata come da verificare
- ogni immagine ha URL https, didascalia, autore, licenza e fonte; se la licenza non è aperta serve id_liberatoria
  oppure permesso: "da chiedere" (foto © scelte su richiesta del gruppo, decisione 3/12/2026: escono come AVVISO)
- ogni dossier referenziato esiste ed è JSON valido
- i CSV del catalogo hanno ID unici
- luoghi/fasi.csv: luoghi esistenti, stati ammessi, anni in ordine e senza sovrapposizioni, fonti presenti nel catalogo
- linea del tempo: ogni data ha un anno, i luoghi della colonna Luoghi esistono
Uso: python luoghi/build/valida.py
"""
import csv
import json
import re
import sys
from pathlib import Path

import catalogo

ROOT = Path(__file__).resolve().parents[2]
errori = []
permessi_da_chiedere = []

OBBLIGATORI = ["id", "nome", "categoria", "agenti", "testo_breve", "fonti", "verificato"]
CATEGORIE = {"fabbrica", "riconvertita", "evento", "archivio"}
BBOX = (7.50, 44.95, 7.85, 45.20)  # lon_min, lat_min, lon_max, lat_max (Torino e cintura)
# Licenze che permettono di mostrare la foto sul sito senza liberatoria, con attribuzione
LIBERATORIE = {r["ID"] for r in csv.DictReader(open(ROOT / "kb" / "liberatorie.csv", encoding="utf-8"))} \
    if (ROOT / "kb" / "liberatorie.csv").exists() else set()
LICENZE_APERTE = ("cc by ", "cc by-sa ", "cc0", "public domain", "pubblico dominio")
# Progetto senza fini commerciali: ammesse anche le licenze NC, ma non le ND (decisione 3/12/2026)
LICENZE_NC = ("cc by-nc ", "cc by-nc-sa ")

fc = json.loads((ROOT / "luoghi" / "luoghi.geojson").read_text(encoding="utf-8"))
visti = set()
for f in fc["features"]:
    p = f["properties"]
    pid = p.get("id", "?")
    for c in OBBLIGATORI:
        if c not in p:
            errori.append(f"{pid}: manca il campo '{c}'")
    if not re.fullmatch(r"L\d{2,3}", pid):
        errori.append(f"{pid}: ID non nel formato L00 o L000")
    if pid in visti:
        errori.append(f"{pid}: ID duplicato")
    visti.add(pid)
    if p.get("categoria") not in CATEGORIE:
        errori.append(f"{pid}: categoria '{p.get('categoria')}' non ammessa")
    lon, lat = f["geometry"]["coordinates"][:2]
    if not (BBOX[0] <= lon <= BBOX[2] and BBOX[1] <= lat <= BBOX[3]):
        errori.append(f"{pid}: coordinate fuori da Torino ({lon}, {lat}); ricorda: GeoJSON vuole lon, lat")
    for n, im in enumerate(p.get("immagini", []), 1):
        for c in ["url", "didascalia", "autore", "licenza", "fonte"]:
            if not im.get(c):
                errori.append(f"{pid}: immagine {n} senza '{c}'")
        if not str(im.get("url", "")).startswith("https://"):
            errori.append(f"{pid}: immagine {n} con URL non https")
        aperta = any(str(im.get("licenza", "")).lower().startswith(l) for l in LICENZE_APERTE + LICENZE_NC)
        if not aperta and not im.get("id_liberatoria") and im.get("permesso") == "da chiedere":
            permessi_da_chiedere.append(f"{pid}: immagine {n} ({im.get('fonte')}) © con citazione, permesso da chiedere")
        elif not aperta and not im.get("id_liberatoria"):
            errori.append(f"{pid}: immagine {n} con licenza '{im.get('licenza')}' non aperta e senza liberatoria")
        if im.get("quando") not in (None, "prima", "dopo"):
            errori.append(f"{pid}: immagine {n}, 'quando' deve essere prima o dopo")
    for n, vd in enumerate(p.get("video", []), 1):
        for c in ["titolo", "url", "fonte"]:
            if not vd.get(c):
                errori.append(f"{pid}: video {n} senza '{c}'")
        if vd.get("incorpora") and vd.get("id_liberatoria") not in LIBERATORIE:
            errori.append(f"{pid}: video {n} incorporato senza liberatoria registrata in kb/liberatorie.csv")
    if isinstance(p.get("dossier"), str):
        path = ROOT / "luoghi" / p["dossier"]
        if not path.exists():
            errori.append(f"{pid}: dossier {p['dossier']} non trovato")
        else:
            try:
                json.loads(path.read_text(encoding="utf-8"))
            except json.JSONDecodeError as e:
                errori.append(f"{pid}: dossier non è JSON valido ({e})")

for nome in ["catalogo_fonti.csv", "sitografia_fonti.csv"]:
    righe = list(csv.DictReader((ROOT / "kb" / "catalogo" / nome).open(encoding="utf-8")))
    ids = [r["ID"] for r in righe]
    doppi = {i for i in ids if ids.count(i) > 1}
    if doppi:
        errori.append(f"{nome}: ID duplicati {sorted(doppi)}")

# le fonti aggiunte nel tempo (nuove_fonti_*.csv) non devono riusare ID già presenti altrove
visti_id = {}
for f in sorted((ROOT / "kb" / "catalogo").glob("*.csv")):
    if f.name == "sitografia_fonti.csv":
        continue
    for r in csv.DictReader(f.open(encoding="utf-8")):
        i = (r.get("ID") or "").strip()
        if not i:
            continue
        if i in visti_id and visti_id[i] != f.name:
            errori.append(f"ID {i} usato sia in {visti_id[i]} sia in {f.name}")
        visti_id.setdefault(i, f.name)

# --- linea del tempo: fasi dei luoghi ---
STATI = {"attivo", "dismesso", "trasformazione", "riconvertito", "quartiere", "archivio"}
CAT = catalogo.indice()
fasi = {}
for n, r in enumerate(csv.DictReader((ROOT / "luoghi" / "fasi.csv").open(encoding="utf-8")), 2):
    dove = f"fasi.csv riga {n} ({r['luogo']})"
    if r["luogo"] not in visti:
        errori.append(f"{dove}: luogo non presente in luoghi.geojson")
    if r["stato"] not in STATI:
        errori.append(f"{dove}: stato '{r['stato']}' non ammesso ({', '.join(sorted(STATI))})")
    if r["incerto"] not in ("", "inizio", "fine", "date"):
        errori.append(f"{dove}: incerto deve essere vuoto, inizio, fine o date")
    if not r["fonti"].split():
        errori.append(f"{dove}: manca la fonte")
    for i in r["fonti"].split():
        if i not in CAT:
            errori.append(f"{dove}: la fonte {i} non è nel catalogo (kb/catalogo)")
    try:
        dal, al = int(r["dal"]), (int(r["al"]) if r["al"] else None)
    except ValueError:
        errori.append(f"{dove}: dal e al devono essere anni (al vuoto = ancora oggi)")
        continue
    if al is not None and al < dal:
        errori.append(f"{dove}: l'anno di fine viene prima di quello d'inizio")
    fasi.setdefault(r["luogo"], []).append((dal, al, n))
for lid, ff in fasi.items():
    for (d1, a1, n1), (d2, a2, n2) in zip(ff, ff[1:]):
        if d2 < d1 or (a1 is not None and d2 < a1):
            errori.append(f"fasi.csv righe {n1} e {n2} ({lid}): fasi fuori ordine o sovrapposte")

# --- linea del tempo: eventi ---
avvisi = []
LINEA = ROOT / "kb" / "testi" / "linea_del_tempo_1899-2027.csv"
for n, r in enumerate(csv.DictReader(LINEA.open(encoding="utf-8")), 2):
    if not re.search(r"(1[789]\d\d|20\d\d)", r["Data"]):
        errori.append(f"linea del tempo riga {n}: nella data «{r['Data']}» non c'è un anno")
    for lid in r.get("Luoghi", "").split():
        if lid not in visti:
            errori.append(f"linea del tempo riga {n}: luogo {lid} non presente in luoghi.geojson")
    link = [x.strip() for x in re.split(r"\s+;\s+", r["Link"]) if x.strip()]
    if not link or all("wikipedia.org" in x for x in link):
        avvisi.append(f"linea del tempo riga {n} ({r['Data']}): solo Wikipedia, resta fuori dalla mappa")

# --- percorsi guidati ---
PERC = json.loads((ROOT / "luoghi" / "percorsi.json").read_text(encoding="utf-8"))
IMM = {f["properties"]["id"]: f["properties"].get("immagini", []) for f in fc["features"]}
ids, numeri = set(), set()
for pc in PERC["percorsi"]:
    dove = f"percorsi.json «{pc.get('id')}»"
    for k in ("id", "numero", "titolo", "zona", "intro", "tappe"):
        if not pc.get(k):
            errori.append(f"{dove}: manca {k}")
    if pc.get("id") in ids or pc.get("numero") in numeri:
        errori.append(f"{dove}: id o numero ripetuto")
    ids.add(pc.get("id")); numeri.add(pc.get("numero"))
    if len(pc.get("tappe", [])) < 3:
        errori.append(f"{dove}: servono almeno 3 tappe")
    for n, t in enumerate(pc.get("tappe", []) + [dict(pc.get("copertina") or {}, guarda="-", domanda="-", copertina=True)], 1):
        cosa = "copertina" if t.get("copertina") else f"tappa {n}"
        if t.get("luogo") not in IMM:
            errori.append(f"{dove}, {cosa}: luogo {t.get('luogo')} non presente in luoghi.geojson"); continue
        if t.get("foto") is not None and not (isinstance(t["foto"], int) and 0 <= t["foto"] < len(IMM[t["luogo"]])):
            errori.append(f"{dove}, {cosa}: foto {t['foto']} non esiste per {t['luogo']} (ne ha {len(IMM[t['luogo']])})")
        if not t.get("guarda") or not t.get("domanda"):
            errori.append(f"{dove}, {cosa}: mancano «guarda» o «domanda»")
        if not t.get("copertina") and not t.get("perche"):
            errori.append(f"{dove}, {cosa}: manca «perche» (perché la tappa è in questo percorso)")
        if t.get("anno") is not None and not (1700 <= int(t["anno"]) <= 2100):
            errori.append(f"{dove}, {cosa}: anno strano")

avvisi += permessi_da_chiedere
for a in avvisi:
    print("AVVISO " + a)
if errori:
    print("\n".join("ERRORE " + e for e in errori))
    sys.exit(1)
print(f"OK: {len(visti)} luoghi, {sum(map(len, fasi.values()))} fasi, {len(PERC["percorsi"])} percorsi, cataloghi senza ID duplicati")
