# Il sito pubblico

Il sito è online su **https://storia-torino.github.io/storia-torino/** e si ripubblica da solo, in circa due minuti, ogni volta che cambia qualcosa sul ramo `main`.

| Pagina | File | Cosa contiene |
|---|---|---|
| Home | `index.html` | Presentazione, incontri con conto alla rovescia, personaggi, linea del tempo, anteprima della mappa, foto d'archivio, numeri della base di conoscenza, partner |
| Partecipa | `partecipa.html` | Il percorso del partecipante in 6 passi, con il codice pseudonimo |
| Questionari | `questionario.html?tipo=iniziale` · `?tipo=preferenze` · `?tipo=intermedio` · `?tipo=finale` | I quattro Moduli Google incorporati, con il codice già inserito |
| Personaggi | `chat.html` | Riccardo, Giovanni, Fatima e la Guida; i pulsanti si attivano quando c'è l'indirizzo dell'app |
| Mappa | `../mappa/` (generata da `luoghi/build/`) | La mappa dei luoghi |
| Rapporto di ricerca | `report.html`, generata da [`../report/rapporto.md`](../report/rapporto.md) | Il rapporto in sezioni con indice laterale. **Il testo si modifica in `report/rapporto.md`** (Markdown: `##` per i titoli, `|` per le tabelle); la pagina si rigenera da sola |
| Fonti | `fonti.html` | Livelli di verifica, cataloghi, licenze, «proponi una fonte» |
| Privacy | `privacy.html` | Cosa succede ai dati sul sito, nei moduli, nella chat |

## Cosa si cambia, e dove

**Tutto si cambia in un solo file: [`config.js`](config.js).** Su GitHub: apri il file → matita ✏️ → modifica il testo tra virgolette → «Commit changes». Dove un valore non c'è ancora si lascia `null`.

- orari, luoghi e link di iscrizione degli incontri; evento finale;
- i link dei quattro Moduli Google e il numero del campo «Codice partecipante»;
- l'indirizzo dell'app delle chat (quando Andriy la mette online);
- link all'informativa privacy dello studio, email di contatto.

## Come funziona il codice partecipante

Il QR code dell'incontro punta a `…/partecipa.html?codice=S1-07`. Il sito legge il codice, lo toglie dalla barra degli indirizzi e lo tiene solo nella scheda aperta del browser (`sessionStorage`): si cancella alla chiusura. Lo passa poi:

- ai Moduli Google, se in `config.js` c'è `campoCodice` (link precompilato);
- all'app delle chat come `?agente=riccardo&codice=S1-07`.

Nessun nome, email o telefono passa dal sito. Le risposte stanno nei Moduli Google dell'account UniTo, mai in questo repository.

## Come preparare i Moduli Google

1. Crea il modulo dall'account `@edu.unito.it`. Prima domanda: **Codice partecipante**, risposta breve, obbligatoria.
2. Impostazioni → Risposte: **non** raccogliere gli indirizzi email; **non** limitare agli utenti dell'Università (i partecipanti non hanno un account UniTo); **non** limitare a una risposta (chiederebbe l'accesso a Google).
3. Per il quiz iniziale: Impostazioni → «Rendilo un quiz», con le risposte corrette e senza mostrare il punteggio a chi risponde.
4. Link del modulo: «Invia» → icona del link → copia. Va in `url`.
5. Numero del campo codice: ⋮ → «Ottieni link precompilato» → scrivi `PROVA` nel codice → «Ottieni link» → copia. Nel link trovi `entry.123456789=PROVA`: `entry.123456789` va in `campoCodice`.

## Caratteri e loghi

I caratteri (Bricolage Grotesque, Inter, IBM Plex Mono) sono nella cartella `fonts/` con licenza SIL OFL 1.1, così il sito non chiama Google Fonts. I loghi in `img/loghi/` sono marchi dei rispettivi titolari, esclusi dalle licenze aperte (vedi `LICENSE-CONTENUTI.md`).
