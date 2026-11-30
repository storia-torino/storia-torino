"""Conta fonti, sitografia e luoghi e scrive _site/numeri.json per la home.

Lo lancia il workflow di pubblicazione: i numeri del sito restano sempre
allineati ai cataloghi nel repository, senza aggiornarli a mano.
"""
import csv
import json
import sys
from pathlib import Path

RADICE = Path(__file__).resolve().parent.parent
KB = RADICE / "kb" / "catalogo"


def righe(nome):
    with open(KB / nome, encoding="utf-8", newline="") as f:
        return [r for r in csv.DictReader(f) if (r.get("ID") or "").strip()]


fonti = righe("catalogo_fonti.csv")
for extra in sorted(KB.glob("nuove_fonti_*.csv")):
    fonti += righe(extra.name)
luoghi = json.loads((RADICE / "luoghi" / "luoghi.geojson").read_text(encoding="utf-8"))

numeri = {
    "fonti": len({r["ID"].strip() for r in fonti}),
    "sitografia": len(righe("sitografia_fonti.csv")),
    "luoghi": len(luoghi["features"]),
}
uscita = Path(sys.argv[1]) if len(sys.argv) > 1 else RADICE / "_site" / "numeri.json"
uscita.write_text(json.dumps(numeri, ensure_ascii=False) + "\n", encoding="utf-8")
print("numeri:", numeri)
