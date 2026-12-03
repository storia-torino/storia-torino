# Knowledge base

Sei strati: **A** quadro, **B** territorio, **C** testimonianze, **D** attivazione (mappa, timeline, foto), **E** dati, **F** giovani oggi; più **G** metodo e liberatorie.

| File | Contenuto |
|---|---|
| `catalogo/indice_documenti_kb.csv` | **Indice dei documenti caricati nel Drive (3/12/2026)**: 128 voci T001–T128, con personaggi (Riccardo, Giovanni, Fatima, Guida), periodo, temi, luoghi della mappa, uso, sensibilità, licenza e «perché serve». Senza link Drive: quelli sono nel foglio riservato «02.0 Indice documenti KB per personaggio» |
| `catalogo/catalogo_fonti.csv` | Catalogo principale: 73 voci A01–G11, priorità P1–P3, stato di verifica |
| `catalogo/sitografia_fonti.csv` | Ricerca approfondita del 2/11/2026: siti S01–S20 e fonti R01–R30 |
| `catalogo/nuove_fonti_2026-11-27.csv` | Ricerca approfondita del 27/11/2026: 88 nuove voci NA01–NG07, per strato A–G, con accesso, licenza, agenti e cartella del Drive |
| `testi/dossier_torino_1899-2026_v1.md` | Dossier di ricerca: storia per periodi, dibattiti, mappatura delle fonti, lacune. Etichette V / V-s / DV per ogni dato |
| `testi/linea_del_tempo_1899-2027.csv` | 129 date con fonte, stato di verifica, agenti e luoghi della mappa collegati (colonna Luoghi) |
| `testi/cifre_contese.csv` | 22 cifre con valori diversi secondo la fonte, affiancati, e come usarle |
| `liberatorie.csv` | Registro pubblico delle liberatorie (solo metadati; le prove stanno nel Drive, 02.G) |
| `schema/metadati.schema.json` | I 10 campi di metadati per ogni documento caricato |
| `testi/` | Solo testi scritti dal progetto (schede, glossario, timeline) o con licenza aperta |

## Sovrapposizioni note tra i due cataloghi

- R15 = A15 (Bagnasco); R16 = A04 (Berta, *Mirafiori*): da unificare.
- R14 e B11 indicano probabilmente lo stesso volume fotografico DIST: curatori da verificare in OPAC.
- R12 e A20 (Doria, *Società e storia* n. 165) riportano anni diversi (2017 c. / 2019): da verificare.

## Testi di terzi

Non sono nel repository: restano nella cartella riservata da cui il developer costruisce l'indice. Nel catalogo la colonna «Accesso / licenza» dice se e come possono essere usati.

## Documenti nel Drive e personaggi (3/12/2026)

Ogni documento della cartella riservata «02_Knowledge base» ha un codice **T001…T128** all'inizio del nome e i suoi metadati dentro il file:

- **PDF**: una pagina di copertina «scheda metadati» aggiunta davanti al documento originale (che resta invariato), più le proprietà del PDF;
- **Google Doc** (tesi in testo estratto, catalogo e video di *Mirafiori dopo il Mito*): un'intestazione all'inizio del testo;
- **T001–T007, T126, T127**: la descrizione del file in Drive (T126 e T127 sono copie dei PDF originali, troppo grandi per aggiungere la copertina).

I campi sono quelli di `schema/metadati.schema.json` (versione 2): personaggi, strato, tipo, registro, periodo, temi, luoghi, uso, sensibilità, attendibilità, licenza, fonte, perché serve. Gli agenti filtrano per personaggio con le colonne Riccardo / Giovanni / Fatima / Guida dell'indice.

Nuove cartelle: `02.B1 Tesi di laurea (testo estratto)`, `02.C1 Trascrizioni (video e testimonianze orali)`, `02.C2 Stampa d'epoca e documenti di movimento`.

Le trascrizioni dei video di *Mirafiori dopo il Mito* (Fondazione della Comunità di Mirafiori) sono automatiche (Whisper medium) e non riviste: servono solo all'indicizzazione interna; nel sito resta il link al video.
