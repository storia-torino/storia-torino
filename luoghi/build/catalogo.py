"""Indice delle fonti del catalogo (kb/catalogo/*.csv): ID -> titolo e link.

Usato da build.py (per mostrare le fonti delle fasi sulla mappa) e da valida.py
(per controllare che ogni ID citato esista).
"""
import csv
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def indice():
    out = {}
    for f in sorted((ROOT / "kb" / "catalogo").glob("*.csv")):
        for r in csv.DictReader(f.open(encoding="utf-8")):
            i = (r.get("ID") or "").strip()
            if not i:
                continue
            titolo = r.get("Titolo") or r.get("Fonte") or ""
            autore = r.get("Autore o ente") or r.get("Ente / Autore") or ""
            if autore and autore not in titolo:
                titolo = f"{autore}, {titolo}"
            url = (r.get("Link") or r.get("URL") or "").strip()
            out.setdefault(i, {"id": i, "titolo": titolo.strip(), "url": url})
    return out
