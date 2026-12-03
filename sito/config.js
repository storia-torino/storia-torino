/* ================================================================
   Stor-IA di Torino — IMPOSTAZIONI DEL SITO
   È l'unico file da modificare per aggiornare date, orari e link.
   Su GitHub: apri questo file, clicca la matita, cambia il testo
   tra virgolette, poi "Commit changes". Il sito si aggiorna da solo
   in circa due minuti.
   Regola: dove non c'è ancora un valore lascia null (senza virgolette).
   ================================================================ */
window.STORIA = {

  /* ---- Gli incontri ----
     data: anno-mese-giorno; ora: "18:00" oppure null finché non è decisa.
     prenota: link per iscriversi (es. un Modulo Google) oppure null. */
  incontri: [
    { data: "2026-09-26", ora: "15:00", luogo: "Feat House",     indirizzo: "Via Giuseppe Giacosa 15, Torino", prenota: null },
    { data: "2026-11-17", ora: "18:00", luogo: "Centro Einaudi", indirizzo: "Corso Re Umberto 1, Torino",      prenota: null },
    { data: "2026-12-02", ora: "19:00", luogo: "Feat House",     indirizzo: "Via Giuseppe Giacosa 15, Torino", prenota: null },
    { data: "2026-12-09", ora: "19:00", luogo: "Feat House",     indirizzo: "Via Giuseppe Giacosa 15, Torino", prenota: null }
  ],
  postiPerIncontro: 25,

  /* Evento finale: metti null se non c'è o non è ancora confermato.
     ora: "20:00" quando è decisa; nota: una frase che compare in home.
     premio: il messaggio che chi completa il percorso vede alla fine (è una cena: l'evento finale). */
  eventoFinale: { data: "2026-12-13", ora: null, luogo: "Ramo d'Oro, Galleria Umberto I, Torino",
                  nota: "Una cena per tutti i partecipanti agli incontri, con la restituzione dei risultati.",
                  premio: "cena" },

  /* ---- Questionari (Moduli Google creati con l'account UniTo) ----
     Incolla il link "Invia > <>" (incorpora) oppure il link normale del
     modulo: va bene anche https://docs.google.com/forms/d/e/.../viewform
     campoCodice: il numero "entry.123456789" del campo "Codice partecipante",
     preso dal "link precompilato" del modulo. Serve a inserire il codice
     in automatico. Se lo lasci null, il partecipante lo scrive a mano. */
  questionari: {
    iniziale:   { url: "https://docs.google.com/forms/d/e/1FAIpQLScP2D5mNdOnmLu1AcMkSWVoc2wSWGfrdD-Qi5SppdjXD-EqZg/viewform", campoCodice: "entry.999905926" },   // 1. «Da dove parti»
    preferenze: { url: "https://docs.google.com/forms/d/e/1FAIpQLSdXmSxSQfKGEtWQm6RHpVqBEdho3zLJ6cCBu0BKJSQ7utMxkg/viewform", campoCodice: "entry.2007699529" },   // 2. «Come vivi la cultura»
    intermedio: { url: "https://docs.google.com/forms/d/e/1FAIpQLSfNHl-rFVGEchRYir2MivftsoZ900svYG_BFblQmK2doiXF4Q/viewform", campoCodice: "entry.749692137" },   // 3. «Com'è andata» (mappa e personaggi nello stesso modulo)
    finale:     { url: "https://docs.google.com/forms/d/e/1FAIpQLSe8RYyeCts9co5WK8BU1yIdqkWlsw3BFuOiXaeJZFVxEt1XlA/viewform", campoCodice: "entry.437852019" }    // 4. «La tua voce»
  },

  /* ---- Servizio UniTo (Apps Script) ----
     Indirizzo dell'«app web» che salva codici, risposte e registro nel Drive riservato
     (istruzioni in servizio/README.md). Finisce con /exec.
     Finché è null il sito funziona come prima: codice scritto a mano e Moduli Google incorporati. */
  servizio: "https://script.google.com/macros/s/AKfycbwBRDBS5CKHXdeKB488fkTguFaLWrVTVNVTdF4T10PqTvnzxNFZrkEYN9oJjhCxmI4fVw/exec",


  /* Sessione per provare il percorso dal menu «Partecipa», senza QR: chi preme
     «Prova il percorso» riceve un codice PROVA-…, come in un incontro vero.
     Deve esistere nella scheda Sessioni del Foglio con aperta = sì.
     I codici PROVA-… vanno tolti prima dell'analisi. null = pulsante nascosto. */
  sessioneProva: "PROVA",
  /* ---- Chat con i personaggi ----
     Indirizzo dell'app di Andriy quando sarà online, es. "https://...".
     Finché è null, la pagina mostra i personaggi con "in arrivo". */
  appChat: null,

  /* ---- Informativa privacy dello studio ----
     Link al PDF/pagina dell'informativa approvata (titolare, finalità,
     conservazione, diritti). Finché è null, la pagina Privacy dice che
     l'informativa viene consegnata all'incontro. */
  informativa: null,

  /* ---- Contatti e link ---- */
  email: null,                 // es. "storia@centroeinaudi.it"
  github: "https://github.com/storia-torino/storia-torino",
  proponiFonte: "https://github.com/storia-torino/storia-torino/issues/new?title=Proposta%20di%20fonte&labels=fonte"
};
