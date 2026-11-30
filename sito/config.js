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
    { data: "2026-12-01", ora: null, luogo: "Feat House",   indirizzo: "Via Giuseppe Giacosa 15, Torino", prenota: null },
    { data: "2026-12-03", ora: null, luogo: "Centro Einaudi", indirizzo: "Via Ponza 4, Torino",            prenota: null },
    { data: "2026-12-04", ora: null, luogo: "Centro Einaudi", indirizzo: "Via Ponza 4, Torino",            prenota: null },
    { data: "2026-12-09", ora: null, luogo: "Feat House",   indirizzo: "Via Giuseppe Giacosa 15, Torino", prenota: null }
  ],
  postiPerIncontro: 25,

  /* Evento finale: metti null se non c'è o non è ancora confermato. */
  eventoFinale: { data: "2026-12-14", ora: null, luogo: null },

  /* ---- Questionari (Moduli Google creati con l'account UniTo) ----
     Incolla il link "Invia > <>" (incorpora) oppure il link normale del
     modulo: va bene anche https://docs.google.com/forms/d/e/.../viewform
     campoCodice: il numero "entry.123456789" del campo "Codice partecipante",
     preso dal "link precompilato" del modulo. Serve a inserire il codice
     in automatico. Se lo lasci null, il partecipante lo scrive a mano. */
  questionari: {
    iniziale:   { url: null, campoCodice: null },   // 1. «Da dove parti»: chi sei, motivazioni, quiz iniziale
    preferenze: { url: null, campoCodice: null },   // 2. «Come vivi la cultura»
    intermedio: { url: null, campoCodice: null },   // 3. «Com'è andata»: subito dopo la fase individuale
    finale:     { url: null, campoCodice: null }    // 4. «La tua voce»: alla fine dell'incontro
  },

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
