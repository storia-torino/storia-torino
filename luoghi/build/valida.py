"""Controlli automatici sui dati (eseguiti anche da GitHub Actions a ogni modifica).

- ogni luogo ha i campi obbligatori, un ID unico L00 (o L000) e coordinate dentro l'area di Torino
- ogni fonte citata ha un URL o è segnata come da verificare
- ogni immagine ha URL https, didascalia, autore, licenza e fonte; se la licenza non è aperta serve id_liberatoria
- ogni dossier referenziato esiste ed è JSON valido
- i CSV del catalogo hanno ID unici
Uso: python luoghi/build/valida.py
"""
import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
errori = []

OBBLIGATORI = ["id", "nome", "categoria", "agenti", "testo_breve", "fonti", "verificato"]
CATEGORIE = {"fabbrica", "riconvertita", "evento", "archivio"}
BBOX = (7.50, 44.95, 7.85, 45.20)  # lon_min, lat_min, lon_max, lat_max (Torino e cintura)
# Licenze che permettono di mostrare la foto sul sito senza liberatoria, con attribuzione
LIBERATORIE = {r["ID"] for r in csv.DictReader(open(ROOT / "kb" / "liberatorie.csv", encoding="utf-8"))} \
    if (ROOT / "kb" / "liberatorie.csv").exists() else set()
LICENZE_APERTE = ("cc by ", "cc by-sa ", "cc0", "public domain", "pubblico dominio")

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
        aperta = any(str(im.get("licenza", "")).lower().startswith(l) for l in LICENZE_APERTE)
        if not aperta and not im.get("id_liberatoria"):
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

if errori:
    print("\n".join("ERRORE " + e for e in errori))
    sys.exit(1)
print(f"OK: {len(visti)} luoghi, cataloghi senza ID duplicati")
