# Luoghi

| File | Contenuto |
|---|---|
| `luoghi.geojson` | I luoghi (L01…), schema in [`docs/schema-dati.md`](../docs/schema-dati.md) |
| `dossier/` | Un file per dossier: materiali ordinati per tipo e per punto di vista |
| `luoghi.kml` | Generato: da importare in Google Earth web |
| `percorsi.json` | Percorsi guidati della mappa e della pagina `percorsi.html` (sotto) |
| `fasi.csv` | Linea del tempo della mappa: che cosa era ogni luogo, anno per anno (sotto) |
| `inventario_siti.csv` | 25 siti industriali e riconvertiti (uso, chiusura, nuovo uso, stato 2026, fonti), dal dossier del 27/11/2026: candidati per i prossimi luoghi L13… |
| `build/build.py` | Genera `mappa/index.html` e `luoghi.kml` |
| `build/valida.py` | Controlli automatici sui dati |
| `build/catalogo.py` | Legge le sigle delle fonti da `kb/catalogo/*.csv` (per le fasi) |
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

## Linea del tempo (1/12/2026)

Sulla mappa, «Linea del tempo» apre un cursore dal 1880 a oggi: i punti prendono il colore della fase del luogo in quell'anno e sotto compaiono gli eventi dell'anno, con fonte e luoghi collegati. Link diretto a un anno e a un luogo: `mappa/?anno=1980#L04`.

`fasi.csv` ha una riga per fase:

| Colonna | Cosa scrivere |
|---|---|
| `luogo` | ID del luogo (L01…) |
| `stato` | `attivo`, `dismesso`, `trasformazione`, `riconvertito`, `quartiere` o `archivio` |
| `dal`, `al` | anni; `al` vuoto = ancora oggi (o, se `incerto` è `fine`, fino alla fase dopo) |
| `incerto` | vuoto se le date sono nelle fonti; `inizio`, `fine` o `date` se sono indicative (sulla mappa la fase è tratteggiata) |
| `fonti` | sigle del catalogo separate da spazi (es. `NL04 NL05`) |
| `nota` | una frase per chi legge la scheda |

Regola: un anno entra solo se una fonte della scheda lo sostiene. Dove le fonti non dicono nulla non si inventa una fase: il punto resta grigio («nessuna fase documentata»).

Gli eventi vengono da `kb/testi/linea_del_tempo_1899-2027.csv` (colonna `Luoghi` per collegarli ai punti). Le righe che citano solo Wikipedia restano fuori dalla mappa: `valida.py` le elenca come avvisi.

## Percorsi guidati (1/12/2026)

`percorsi.json` contiene i percorsi mostrati in `percorsi.html`, nella home e sulla mappa (`mappa/?percorso=sud`, `&tappa=3` per una tappa).
Per ogni percorso: `id`, `numero`, `titolo`, `zona`, `intro`, `copertina` (luogo + numero della foto) e `tappe`.
Per ogni tappa:
- `luogo` (ID);
- `foto`: posizione nell'elenco `immagini` del luogo, da 0; `null` = nessuna foto;
- `anno`: l'anno su cui il pulsante 🕰 apre la linea del tempo;
- `guarda` e `domanda`.

Regola: i testi riprendono quello che dicono le schede, così le fonti restano quelle della scheda. Nei percorsi non parlano i personaggi. `valida.py` controlla luoghi, foto e campi obbligatori.
