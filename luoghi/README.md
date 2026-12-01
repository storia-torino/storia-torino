# Luoghi

| File | Contenuto |
|---|---|
| `luoghi.geojson` | I luoghi (L01…), schema in [`docs/schema-dati.md`](../docs/schema-dati.md) |
| `dossier/` | Un file per dossier: materiali ordinati per tipo e per punto di vista |
| `luoghi.kml` | Generato: da importare in Google Earth web |
| `inventario_siti.csv` | 25 siti industriali e riconvertiti (uso, chiusura, nuovo uso, stato 2026, fonti), dal dossier del 27/11/2026: candidati per i prossimi luoghi L13… |
| `build/build.py` | Genera `mappa/index.html` e `luoghi.kml` |
| `build/valida.py` | Controlli automatici sui dati |
| `build/sfondo_osm.geojson` | Confine comunale, fiumi e Valentino da OpenStreetMap (sfondo vettoriale per le anteprime offline) |

Coordinate: OpenStreetMap Nominatim, 2/11/2026 (© OpenStreetMap contributors, ODbL). Per Mirafiori il punto è sul civico di corso Agnelli 200, non al centro dello stabilimento.

## Immagini (27/11/2026)

22 foto con licenza aperta da Wikimedia Commons su 7 luoghi, divise in «prima» e «dopo»: L01 Lingotto 4, L02 Mirafiori 4, L03 OGR 4, L04 Teatro Nuovo 1, L05 Piazza San Carlo 2, L06 Parco Dora 4, L12 Grattacielo Lancia 3. Mancano L07–L11. Le copie di lavoro, con il registro dei crediti, sono nel Drive del progetto (02.D Immagini, `id_drive`). Regole: [`docs/schema-dati.md`](../docs/schema-dati.md#immagini-di-un-luogo).

## Stato della verifica (v0.1.0)

| ID | Luogo | Verifica |
|---|---|---|
| L01–L06, L08–L20, L22–L26 | Tutti i luoghi della mappa | sì: ogni luogo ha una scheda in 8 punti con fonti numerate nella cartella Drive «02.H_Schede luoghi (testi del progetto)», aggiornata il 1/12/2026 |
| L04, L05 | Teatro Nuovo e Piazza San Carlo, con dossier (marcia dei 40mila; Berlinguer a Torino il 26/9/1980) | sì |
| L12 | Area Lancia: dal 1/12/2026 comprende anche l'ex L21 Fondazione Merz | sì |
| L07 | Cittadella Politecnico: dal 1/12/2026 confluita in L25 Spazio MRF | rimosso dalla mappa |
| L19 | Ex ThyssenKrupp: tono sobrio (Guida), nomi delle vittime e foto da decidere | da confermare |
| L27 | Michelin (Spina 3): scheda pronta su Drive, entra in mappa quando le coordinate sono verificate | da fare |
| L23 | Fabbrica del Chinino, Borgo Filadelfia (Circoscrizione 8), con il reel della Circoscrizione 8 incorporato (liberatoria LIB-001 del 27/11/2026); un secondo reel è incorporato su L09 Centro Storico Fiat | parziale |
