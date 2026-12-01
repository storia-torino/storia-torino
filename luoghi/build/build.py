"""Genera mappa/index.html e luoghi/luoghi.kml da luoghi/luoghi.geojson e luoghi/dossier/*.json.

La linea del tempo della mappa usa anche luoghi/fasi.csv (che cosa era ogni luogo, anno per anno)
e kb/testi/linea_del_tempo_1899-2027.csv (gli eventi, con i luoghi collegati nella colonna Luoghi).

Uso (dalla radice del repository):
    python luoghi/build/build.py

Nessuna dipendenza esterna: solo libreria standard di Python 3.9+.
"""
import csv
import html
import json
import re
from pathlib import Path

import catalogo

ROOT = Path(__file__).resolve().parents[2]
LUOGHI = ROOT / "luoghi"
VERSIONE = (ROOT / "VERSION").read_text(encoding="utf-8").strip() if (ROOT / "VERSION").exists() else "dev"

COL_KML = {"fabbrica": "ff2e3ab2", "riconvertita": "ff6d7d2f", "evento": "ff1d78c7", "archivio": "ff925b3b"}  # aabbggrr
AGENTI = {"R": "Riccardo", "G": "Giovanni", "F": "Fatima"}


def carica():
    """Legge i luoghi e incorpora i dossier referenziati."""
    fc = json.loads((LUOGHI / "luoghi.geojson").read_text(encoding="utf-8"))
    for f in fc["features"]:
        p = f["properties"]
        if isinstance(p.get("dossier"), str):
            p["dossier"] = json.loads((LUOGHI / p["dossier"]).read_text(encoding="utf-8"))
    return fc


def anni(testo):
    """Primo e ultimo anno citati in una data scritta a mano («16–18/10/1980», «1954–1957», «fine 1969»)."""
    a = [int(x) for x in re.findall(r"(1[789]\d\d|20\d\d)", testo)]
    return (a[0], a[-1]) if a else (None, None)


def solo_wikipedia(link):
    u = [x.strip() for x in re.split(r"\s+;\s+", link) if x.strip()]
    return not u or all("wikipedia.org" in x for x in u)


def carica_tempo():
    """Fasi dei luoghi (con le fonti risolte dal catalogo) ed eventi della linea del tempo."""
    cat = catalogo.indice()
    fasi = {}
    for r in csv.DictReader((LUOGHI / "fasi.csv").open(encoding="utf-8")):
        fasi.setdefault(r["luogo"], []).append({
            "stato": r["stato"], "dal": int(r["dal"]), "al": int(r["al"]) if r["al"] else None,
            "incerto": r["incerto"], "nota": r["nota"],
            "fonti": [cat[i] for i in r["fonti"].split()]})
    eventi, esclusi = [], 0
    for r in csv.DictReader((ROOT / "kb" / "testi" / "linea_del_tempo_1899-2027.csv").open(encoding="utf-8")):
        a, b = anni(r["Data"])
        if a is None or solo_wikipedia(r["Link"]):
            esclusi += 1
            continue
        eventi.append({"data": r["Data"], "a": a, "b": b, "testo": r["Evento"], "fonte": r["Fonte"],
                       "stato": r["Stato"], "agenti": [x.strip() for x in r["Agenti"].split(",") if x.strip()],
                       "luoghi": r["Luoghi"].split(), "link": [x.strip() for x in re.split(r"\s+;\s+", r["Link"]) if x.strip()]})
    return {"fasi": fasi, "eventi": eventi, "esclusi": esclusi}


def scrivi_mappa(fc, tempo):
    t = (LUOGHI / "build" / "template.html").read_text(encoding="utf-8")
    t = (t.replace("/*LUOGHI*/", json.dumps(fc, ensure_ascii=False))
          .replace("/*TEMPO*/", json.dumps(tempo, ensure_ascii=False))
          .replace("/*PERCORSI*/", json.dumps(json.loads((LUOGHI / "percorsi.json").read_text(encoding="utf-8"))["percorsi"], ensure_ascii=False))
          .replace("/*VERSIONE*/", VERSIONE))
    out = ROOT / "mappa" / "index.html"
    out.write_text(t, encoding="utf-8")
    return out


def scrivi_kml(fc):
    e = html.escape
    k = ['<?xml version="1.0" encoding="UTF-8"?>',
         '<kml xmlns="http://www.opengis.net/kml/2.2"><Document>',
         f"<name>Stor-IA di Torino — luoghi {e(VERSIONE)}</name>",
         "<description>Strato D della KB. Coordinate © OpenStreetMap contributors (ODbL).</description>"]
    for cat, col in COL_KML.items():
        k.append(f'<Style id="{cat}"><IconStyle><color>{col}</color><scale>1.1</scale><Icon>'
                 '<href>http://maps.google.com/mapfiles/kml/paddle/wht-blank.png</href></Icon></IconStyle></Style>')
    for cat in COL_KML:
        k.append(f"<Folder><name>{cat.capitalize()}</name>")
        for f in fc["features"]:
            p = f["properties"]
            if p["categoria"] != cat:
                continue
            lon, lat = f["geometry"]["coordinates"][:2]
            fonti = "<br/>".join(f'<a href="{s["url"]}">{e(s["id"])} · {e(s["titolo"])}</a>' for s in p["fonti"])
            d = (f'<p>{e(p["testo_breve"])}</p><p><i>Ne parla: {", ".join(AGENTI[a] for a in p["agenti"])}</i></p>'
                 f'<p><b>Fonti</b><br/>{fonti}</p><p><small>Verifica: {e(p["verificato"])} · {p["id"]}</small></p>')
            for vd in p.get("video", []):
                d += f'<p>▶ <a href="{e(vd["url"])}">{e(vd["titolo"])}</a> <small>({e(vd["fonte"])})</small></p>'
            for im in p.get("immagini", []):
                d += (f'<p><img src="{e(im["url"])}" width="320"/><br/><small>{e(im.get("quando", ""))} · '
                      f'{e(im["didascalia"])} — {e(im["autore"])}, {e(im["licenza"])}, '
                      f'<a href="{e(im.get("pagina") or im["url"])}">{e(im["fonte"])}</a></small></p>')
            if isinstance(p.get("dossier"), dict):
                D = p["dossier"]
                d += f'<hr/><p><b>Dossier: {e(D["titolo"])}</b></p><p>{e(D["sintesi"])}</p>'
                if D.get("numeri_contesi"):
                    d += f'<p><i>Numeri contesi: {e(D["numeri_contesi"])}</i></p>'
                tipi = list(dict.fromkeys(m["tipo"] for m in D["materiali"]))
                for tp in tipi:
                    voci = [(f'<a href="{m["url"]}">{e(m["titolo"])}</a>' if m["url"] else e(m["titolo"]))
                            + f' — {e(m["fonte"])} [{e(m["prospettiva"])}]'
                            for m in D["materiali"] if m["tipo"] == tp]
                    d += f"<p><b>{e(tp)}</b><br/>" + "<br/>".join(voci) + "</p>"
            k.append(f'<Placemark><name>{e(p["nome"])}</name><styleUrl>#{cat}</styleUrl>'
                     f"<description><![CDATA[{d}]]></description>"
                     f"<Point><coordinates>{lon},{lat},0</coordinates></Point></Placemark>")
        k.append("</Folder>")
    k.append("</Document></kml>")
    out = LUOGHI / "luoghi.kml"
    out.write_text("\n".join(k), encoding="utf-8")
    return out


if __name__ == "__main__":
    fc = carica()
    tempo = carica_tempo()
    print("scritto", scrivi_mappa(fc, tempo).relative_to(ROOT),
          f"({len(tempo['eventi'])} eventi sulla linea del tempo, {tempo['esclusi']} esclusi perché solo Wikipedia)")
    print("scritto", scrivi_kml(fc).relative_to(ROOT))
