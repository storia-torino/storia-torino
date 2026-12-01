# Servizio del sito (Apps Script su account UniTo)

Il sito è statico e non può salvare dati. `Codice.gs` è un piccolo servizio Google Apps Script che, pubblicato come «app web» dall'account **@unito.it**, salva tutto nel Drive riservato (cartella 06.1):

| Cosa | Dove finisce |
|---|---|
| Codici assegnati alle persone, con sessione e condizione | Foglio «06.1 Stor-IA – Registro del sito», scheda **Partecipanti** |
| Risposte ai questionari | Nei quattro **Moduli Google** (quindi nei fogli risposte di sempre) + copia di sicurezza nella scheda **Questionari** (se il Modulo rifiuta un invio, la riga dice «NON ENTRATO NEL MODULO» e le risposte restano lì) |
| Azioni sul sito (pagine, mappa, foto, fonti, chat…) | Scheda **Eventi** |
| Sessioni e loro condizione | Scheda **Sessioni**: la compila lo staff |

Nessun nome, email o indirizzo IP viene salvato. Il codice del servizio non contiene domande né dati: le domande restano nei Moduli e i dati nel Drive.

## Installazione (una volta sola, circa 10 minuti)

1. Vai su [script.google.com](https://script.google.com) con l'account **@unito.it** → «Nuovo progetto». Chiamalo «Stor-IA servizio del sito».
2. Cancella il testo di prova, incolla tutto `Codice.gs` e salva.
3. In alto scegli la funzione **`prepara`** → «Esegui» → autorizza (Moduli, Fogli, Drive). Nel log compare il link al nuovo Foglio in 06.1.
4. Scegli la funzione **`prova`** → «Esegui»: nel log deve comparire, per ogni modulo, il numero di pagine e domande.
5. «Esegui il deployment» → «Nuovo deployment» → tipo **App web**:
   - *Esegui come*: **Me** (l'account UniTo);
   - *Chi ha accesso*: **Chiunque** (serve perché i partecipanti non hanno account).
6. Copia l'indirizzo che finisce con `/exec` e incollalo in `sito/config.js` alla voce `servizio`.

Se il punto 5 non offre «Chiunque», l'amministrazione Google di UniTo blocca le app web pubbliche: va chiesto all'assistenza informatica oppure si pubblica da un altro account istituzionale del progetto.

**Quando cambi il codice** (`Codice.gs`): «Gestisci deployment» → matita → Versione «Nuova versione» → «Esegui il deployment». L'indirizzo `/exec` resta lo stesso.

**Quando cambi un Modulo** non serve fare nulla: entro 5 minuti il sito mostra la versione aggiornata (per averla subito, esegui `svuotaCache`). I Moduli devono restare **aperti alle risposte** e **senza obbligo di accesso**: il servizio li legge e li compila come farebbe il browser di un partecipante (pagina pubblicata del Modulo), perché il servizio ufficiale di Google per i Moduli impiega quasi un minuto per modulo.

**Installato il 1/12/2026** sull'account UniTo di Maria (progetto «Stor-IA servizio del sito», deployment «Servizio del sito v1»). Prova fatta con la sessione PROVA, codice `PROVA-U2CM`: le sue righe nei fogli risposte dei Moduli 2 e 3 e nel registro vanno cancellate prima dell'analisi.

## Il giorno dell'incontro

Nella scheda **Sessioni** del Foglio:

| sessione | data | luogo | condizione | aperta | note |
|---|---|---|---|---|---|
| S03 | 2026-12-09 | Feat House | mappa | sì | |
| S04 | 2026-12-16 | Feat House | avatar | no | |

- **condizione**: `mappa`, `avatar`, `materiali` oppure combinazioni con `+` (es. `mappa+avatar`). Chi è in quella sessione vede solo quelle attività; il resto del menu sparisce.
- **aperta**: `sì` solo durante l'incontro. Con `no` il QR non assegna codici (chi ha già un codice può comunque finire i questionari).
- Il QR di ogni sessione punta a `https://storia-torino.github.io/storia-torino/partecipa.html?sessione=S03`.
- La sessione `PROVA` serve per provare: le sue righe si possono cancellare dalle altre schede prima dell'analisi.

## Formato dei dati (scheda Eventi)

`ricevuto` (ora del server) · `codice` · `sessione` · `quando` (ora sul telefono) · `pagina` · `tipo` · `oggetto` · `dettaglio` (JSON)

| tipo | oggetto | dettaglio |
|---|---|---|
| `ingresso` | sessione | versione del consenso |
| `ripresa` | codice | — (la persona ha reinserito il codice) |
| `pagina` | titolo della pagina | — |
| `esci-pagina` | — | `secondi_aperta`, `secondi_visibile` |
| `questionario-apri` / `questionario-pagina` / `questionario-inviato` | modulo | numero di pagina |
| `passo` | `individuale` | link scelto |
| `lista` | ID luogo | — (clic nell'elenco a sinistra) |
| `luogo` / `luogo-chiuso` | ID luogo | nome / secondi aperto |
| `foto` · `fonte` · `video` | ID luogo | didascalia o titolo, link |
| `dossier` · `dossier-link` | ID luogo | titolo, link |
| `filtro` | `agenti` / `categorie` | valore scelto |
| `tempo` | anno scelto sul cursore della linea del tempo | `play` se è partito lo scorrimento automatico |
| `tempo-evento` | ID luogo | data e testo dell'evento cliccato |
| `percorso` | ID del percorso (es. `sud`) | `azione`: apri, tappa, scheda, anno, fine, esci, apri-da-pagina; `tappa` (numero), `luogo`, `anno` |
| `vista` | — | zoom e centro della mappa (dopo 1,5 s di fermo) |
| `apri-chat` | personaggio | — |
| `bloccato` | `chat` / `mappa` | — (ha provato ad aprire un'attività non del suo gruppo) |
| `cena` | `si` / `no` | — (risposta all'invito alla cena finale; per contare i posti: filtra tipo = cena e tieni l'ultima risposta di ogni codice) |
| `chat-domanda`, `chat-risposta`… | personaggio | dall'app della chat (sotto) |

Il sito spedisce gli eventi a lotti (ogni 15 secondi, ogni 20 eventi e quando la pagina si chiude); se manca la rete restano sul telefono e partono al giro dopo.

## Per l'app della chat (Andriy)

Il sito apre l'app con `?agente=riccardo&codice=S03-K7QX`. Per ogni scambio l'app manda una richiesta allo stesso servizio:

```js
fetch(SERVIZIO, {               // l'indirizzo /exec di config.js
  method: "POST",
  headers: { "Content-Type": "text/plain;charset=utf-8" },   // text/plain: niente richiesta preliminare CORS
  body: JSON.stringify({
    azione: "eventi",
    codice: "S03-K7QX",
    eventi: [
      { t: Date.now(), p: "chat", tipo: "chat-domanda", o: "riccardo", d: { testo: "Com'era il Lingotto?" } },
      { t: Date.now(), p: "chat", tipo: "chat-risposta", o: "riccardo",
        d: { testo: "…", fonti: ["NA04", "L01"], versione_agenti: "v1.0.0", millisecondi: 2300 } }
    ]
  })
});
```

Se invece la chat viene incorporata nel sito in un iframe, basta `parent.postMessage({ storia: "evento", tipo: "chat-domanda", oggetto: "riccardo", dettaglio: {...} }, "*")`: ci pensa il sito a spedirlo (accetta solo messaggi dall'indirizzo di `appChat`).
