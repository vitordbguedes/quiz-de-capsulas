import type { Copy } from "./pt.ts";

export const it: Copy = {
  lang: "it",
  locale: "it-IT",
  meta: {
    title: "Quiz delle Capsule | Vitor Guedes",
    description:
      "Un test da 3 a 8 domande che consiglia capsule di caffè e mostra i conti: motore deterministico, mappa del gusto e valutazione riproducibile.",
  },
  header: {
    sections: {
      label: "In questa pagina",
      test: "Test",
      engine: "Motore",
      evidence: "Prove",
      shelf: "Scaffale",
      sheet: "Scheda",
    },
    by: "Progetto di Vitor Guedes",
    project: "Quiz delle Capsule",
    language: "Lingua",
    code: "Codice",
    skip: "Vai al test",
  },
  quiz: {
    title: "Quale capsula di caffè fa per te?",
    intro:
      "Rispondi da 3 a 8 domande. Il rilievo mostra la probabilità che ognuna delle 25 capsule ti piaccia e cambia a ogni risposta.",
    soFar: "Le tue risposte",
    skipped: "saltata",
    question: (n, max) => `Domanda ${n}, al massimo ${max}`,
    back: "Indietro",
    skip: "Non lo so, salta",
    leaveOut: "Escludi:",
    milk: "latte",
    caffeine: "caffeina",
    seeNow: "Mostra subito il consiglio",
  },
  map: {
    label: (best, chance) =>
      `Mappa del gusto con 25 capsule. Punto più alto: ${best}, con ${chance} di probabilità di piacere.`,
    contenders: "Ancora in gara",
    ofTotal: (n, total) => `${n} su ${total}`,
    leading: "In testa",
    legend: "L'altezza è la probabilità che ti piaccia. Ogni gradino vale 5 punti.",
    turn: "Trascina per girarlo.",
    view: "Vedi la mappa in",
    relief: "Rilievo",
    plan: "Pianta",
    excluded: "esclusa",
    west: "Nero e intenso",
    east: "Con latte e dolce",
    north: "Cacao, frutta secca, decaffeinati",
    south: "Frutta, spezie, freddo",
  },
  result: {
    title: "La tua capsula",
    afterRejection: "Prova adesso",
    chance: "di probabilità che ti piaccia",
    baseline: (chance) => `Una capsula estratta a caso avrebbe ${chance}.`,
    confirmed: "L'hai provata e ti è piaciuta.",
    again: "Ricomincia",
    copy: "Copia il link",
    copied: "Link copiato",
    download: "Scarica la carta del gusto",
    preparing: "Preparazione…",
    more: "Rispondi a un'altra",
    moreText: (points, stopped) =>
      (points
        ? `La probabilità salirebbe in media di ${points} punti.`
        : "Un'altra risposta non cambierebbe la probabilità.") +
      (stopped ? " Per questo il test si è fermato qui." : ""),
    trio: "Assaggiane tre prima di comprare la scatola",
    trioText: (chance) =>
      `${chance} di probabilità che almeno una ti piaccia. La seconda e la terza coprono ciò che la prima lascia fuori, per questo non sono le più simili a lei.`,
    tasted: "Le hai già provate? Dillo e il consiglio si adatta.",
    control: "Capsula di confronto di questo test pilota.",
    liked: "Mi è piaciuta",
    disliked: "Non mi è piaciuta",
    moved: (capsule, chance) => `Annotato. Ora il punto più alto è ${capsule}, con ${chance}.`,
    kept: (capsule) => `Annotato. ${capsule} è confermata.`,
    path: "Il percorso fin qui",
    pathText: (capsule, from) =>
      `Probabilità che ${capsule} ti piaccia dopo ogni risposta. Prima della prima era ${from}. I numeri sono quelli del sentiero sulla mappa.`,
    changes: "Che cosa cambierebbe il consiglio",
    changesText: "Una risposta diversa e tutte le altre uguali:",
    change: (option, capsule) => [option, `darebbe ${capsule}`],
    stable: "Cambiare una sola risposta non cambierebbe il consiglio.",
  },
  card: {
    title: "Carta del gusto",
    scan: "Le hai provate? Apri il codice e racconta quali ti sono piaciute.",
    file: "carta-del-gusto",
  },
  metrics: {
    liked: (random) => `delle persone simulate apprezza la capsula consigliata. A caso sarebbe il ${random}.`,
    questions: "domande in media prima del consiglio. La prima versione ne faceva 7.",
    shelf: (popular) =>
      `del pubblico di un minimarket simulato trova qualcosa che gli piace in 6 capsule complementari. Con le più votate, ${popular}.`,
    link: "Come l'ho misurato",
  },
  problem: {
    title: "A casa, sbagliare caffè costa una scatola intera",
    body: [
      "Al bar, chi sbaglia ordine perde una tazza. Con la macchina in casa, l'errore arriva in una scatola chiusa. Lo scaffale ha decine di gusti e la confezione parla di intensità 9 e note di cacao, parole che aiutano solo chi sa già che cosa gli piace.",
      "Chi non lo sa ricompra la solita scatola o non ne prende nessuna. Questa parte è una mia ipotesi, e l'assaggio descritto in fondo alla pagina serve a metterla alla prova. Per questo ho dato al quiz tre obblighi: chiedere poco, dire quanto è sicuro e mostrare i conti.",
    ],
    research:
      "Che cosa mostra già la ricerca: avere molte opzioni pesa di più quando la persona non ha ancora formato una preferenza.",
    source: "Chernev, Böckenholt e Goodman, 2015",
  },
  decision: {
    model: {
      title: "Dentro il motore",
      text: "Ogni strato è una fase del calcolo, e quello sopra alimenta quello sotto. Scegli una risposta nella tabella per rifare il suo calcolo.",
      questions: ["Domande", "La colonna più alta toglie più dubbio, ed è la domanda fatta."],
      answer: ["Risposta", "Quanto la risposta data si adatta a ognuna delle 25 capsule."],
      doubt: (n) => ["Dubbio", `La probabilità che ogni capsula sia la preferita. Ancora in gara: ${n}.`],
      choice: (leader, chance) => [
        "Consiglio",
        `La probabilità che ogni capsula piaccia. In testa: ${leader}, ${chance}.`,
      ],
      go: (n) => `Rifai il calcolo della risposta ${n}`,
      pause: "Pausa",
      replay: "Rivedi dall'inizio",
    },
    title: "Il motore decide che cosa chiedere, che cosa consigliare e quando fermarsi",
    intro:
      "Qui non risponde un modello linguistico. È statistica, gira nel tuo browser e dà sempre lo stesso risultato per le stesse risposte. Ho scelto così perché chi consiglia un prodotto deve saper spiegare perché.",
    rules: (paths) => [
      {
        title: "Che cosa chiedere",
        text: `Prima di ogni domanda il motore calcola quanto dubbio toglierebbe, in media, e fa quella che ne toglie di più. La sequenza cambia da persona a persona: i percorsi possibili sono ${paths}, tutti verificati.`,
      },
      {
        title: "Che cosa consigliare",
        text: "La capsula con la probabilità più alta di piacere, che non sempre è la favorita più probabile. Tra un gusto che si ama o si detesta e un vicino che piace in quasi tutti gli scenari, sceglie il secondo.",
      },
      {
        title: "Quando fermarsi",
        text: "Quando la migliore domanda rimasta alzerebbe la probabilità di meno di 2 punti. Chiedere ancora stancherebbe la persona senza migliorare il consiglio.",
      },
      {
        title: "Che cosa non si negozia",
        text: "Latte e caffeina sono restrizioni, non gusti. Chi esclude il latte non riceve una capsula con latte, per quanto si adatti a tutto il resto.",
      },
    ],
    log: "Il registro del tuo test",
    sampleLog: "Il registro di un test di esempio",
    sampleNote: "Fai il quiz e questa tabella diventa la tua.",
    step: "N.",
    question: "Domanda e risposta",
    doubt: "Dubbio che toglie",
    gain: "Guadagno atteso",
    leader: "In testa dopo",
    points: (value) => `${value} pt`,
    stopped: (points) =>
      `Si è fermato qui. La migliore domanda rimasta alzerebbe la probabilità di ${points} punti, sotto il limite di 2.`,
    limited: "Si è fermato al limite di 8 domande.",
    early: "Il consiglio è uscito prima che il motore si fermasse.",
    running: "Il test è ancora in corso.",
    link: "La matematica e il codice del motore (in portoghese)",
  },
  evidence: {
    crowd: "Ogni capsula in piedi sono 200 persone a cui è piaciuto ciò che hanno ricevuto.",
    title: "Ho provato il motore su 20 mila persone simulate",
    intro:
      "Non ci sono ancora dati di persone vere. Così ho creato persone che non vanno d'accordo con il motore di proposito: ognuna ha pesi propri, una parte del gusto che nessun attributo spiega e l'8% di risposte date a caso. Piacere vuol dire essere tra le sue 5 capsule preferite, su 25.",
    compare: "A quante persone piace la capsula che ricevono",
    random: "Estraendo una capsula",
    same: "Dando la stessa a tutti",
    quiz: "Con il quiz",
    trio: "Assaggiando le tre consigliate",
    curve: "Tre domande scelte bene valgono sette in ordine fisso",
    curveText:
      "Persone a cui piace la capsula consigliata dopo ogni domanda, e quante domande servono a ogni metodo per arrivare all'80%.",
    adaptive: "Scelte dal motore",
    fixed: "Sempre nello stesso ordine",
    shuffled: "A caso",
    axis: "domande risposte",
    reference: (share) => `${share} delle persone`,
    before: "La versione precedente, misurata allo stesso modo",
    beforeText: (old, now, questions) =>
      `La prima versione di questo quiz faceva a tutti le stesse 7 domande e indovinava ${old}. Con le stesse 12 capsule e le stesse persone, il motore nuovo indovina ${now} con ${questions} domande in media.`,
    promise: "Il numero del risultato promette meno di quanto mantiene",
    promiseText: (shown, observed) =>
      `Tra le persone a cui il quiz ha mostrato circa ${shown}, a ${observed} la capsula è piaciuta. Preferisco sbagliare per difetto: chi compra una scatola per quel numero non deve restarne deluso.`,
    shown: "Probabilità mostrata",
    observed: "Che cosa è successo",
    second: "Ascoltare chi ha assaggiato migliora il consiglio successivo",
    secondText: (listening, ignoring) =>
      `Quando la prima capsula non piace e la persona lo dice, la seconda indovina ${listening}. Senza ascoltarla, sarebbe ${ignoring}.`,
    attention: "Il test dipende dall'attenzione",
    attentionText: (lapse, from, to) =>
      `Con ${lapse} di risposte date senza pensare, la precisione scende da ${from} a ${to}.`,
    reproduce: "Il seme è fisso: npm run evaluate rifà tutti questi numeri.",
    link: "Come funziona la valutazione (in portoghese)",
  },
  shelf: {
    title: "Le stesse risposte riempiono lo scaffale",
    intro:
      "Quando rispondono in tanti, la mappa smette di mostrare il gusto di una persona e mostra quello di un pubblico. Il negozio può allora farsi un'altra domanda: con pochi posti, quali capsule lasciano meno gente senza un'opzione?",
    audience: "Pubblico",
    audiences: { market: "Minimarket", office: "Ufficio", bakery: "Panetteria", restaurant: "Ristorante" },
    slots: "Posti sullo scaffale",
    chosen: "Capsule che si completano",
    popular: "Più votate",
    result: "Persone che trovano qualcosa che piace loro",
    reach: (complementary, popular) =>
      `Per servire 9 persone su 10 di questo pubblico bastano ${complementary} capsule che si completano. Con le più votate ne servirebbero ${popular}.`,
    why: "Le più votate tendono a somigliarsi, e la seconda serve quasi le stesse persone della prima.",
    note: "Pubblici simulati. La proporzione dei profili in ogni negozio è una mia ipotesi. In un'operazione reale verrebbe dalle risposte dei clienti.",
    map: (names) => `Mappa della domanda del pubblico. Capsule scelte: ${names}.`,
  },
  limits: {
    title: "Che cosa questo progetto non dimostra ancora",
    items: (favorite, recommended, distortion, liked) => [
      {
        title: "La simulazione non è gente",
        text: `L'${liked} vale per persone inventate da me. Serve a confrontare versioni del motore, non a promettere risultati in negozio.`,
      },
      {
        title: "I profili sono una mia lettura",
        text: "Le 25 capsule sono generiche e i voti da 0 a 10 di ogni attributo li ho dati io, non un gruppo di assaggiatori. Usare un catalogo reale vuol dire cambiare un file.",
      },
      {
        title: "Il motore tira verso il centro",
        text: `Le capsule estreme compaiono meno di quanto dovrebbero. Il Ristretto è il preferito di ${favorite} delle persone ed è stato consigliato a ${recommended}. In un negozio questa è una distorsione di esposizione e va sorvegliata.`,
      },
      {
        title: "La mappa approssima",
        text: `Mettere 14 attributi su un piano distorce le distanze di circa ${distortion}. Il calcolo li usa tutti e 14. La mappa illustra.`,
      },
      {
        title: "Non serve per le allergie",
        text: "Il decaffeinato conserva tracce di caffeina e una linea di produzione può contenere latte. Il quiz parla di gusto, non di salute.",
      },
    ],
  },
  next: {
    title: "Il prossimo passo è un assaggio alla cieca",
    body: [
      "Ho pensato il quiz per un banco di degustazione dentro il negozio, che ho chiamato O Provador, il camerino. La persona risponde, riceve la carta del gusto con un codice QR e assaggia senza sapere quale tazza è quale.",
      "Ogni partecipante assaggia due capsule: quella consigliata dal motore e la più venduta del negozio. Poi apre il link della carta e racconta quale le è piaciuta.",
    ],
    plan: [
      ["Che cosa misura", "A quante persone piace la capsula consigliata e a quante la più venduta."],
      [
        "Quante persone",
        "Cento. Bastano per vedere una differenza di 20 punti, con l'80% di potenza e il 5% di errore.",
      ],
      ["Quando si va avanti", "Se l'intervallo al 95% della differenza resta tutto sopra lo zero."],
      ["Se non passa", "Ricalibro il motore con le risposte reali prima di riprovare."],
      ["Che cosa seguire dopo", "Riacquisto della capsula entro 30 giorni, scatole restituite e tempo per decidere."],
    ],
    tool: "Lo strumento esiste già. Ogni link conserva risposte e assaggi, senza nome né email, e npm run pilot legge la lista dei link e calcola il risultato.",
    link: "Il protocollo del pilota (in portoghese)",
  },
  sheet: {
    title: "Scheda del progetto",
    rows: [
      ["Stato", "Prototipo pubblico. Nessun negozio lo usa."],
      ["Periodo", "Da agosto a dicembre 2026."],
      ["Ruolo", "Idea, regola di business, profili delle capsule, valutazione e decisione di prodotto."],
      ["Stack", "TypeScript, React, Vite, Three.js e Canvas. Senza server, senza chiavi e senza modelli di IA in uso."],
      ["Dati", "Capsule di fantasia, con profili dati da me. Persone simulate."],
      ["Test", "Regola, simulazione, lingue e schermate, a ogni modifica del codice."],
      [
        "Versioni",
        "Agosto: concept con 7 domande fisse e 1.024 combinazioni. Dicembre: motore nuovo, catalogo generico e valutazione.",
      ],
    ],
    code: "Codice",
    codeText: "Repository su GitHub, con l'architettura e le decisioni.",
  },
  footer: {
    signature:
      "Progetto originale, senza legami con alcun marchio di caffè. Costruito con agenti di IA; la regola di business, la decisione di prodotto e la validazione sono mie.",
    portfolio: "Portfolio",
    copyright: "© 2026 Vitor Guedes. Tutti i diritti riservati.",
    top: "Torna al test",
  },
  capsules: {
    ristretto: ["Ristretto", "Cortissimo e denso. Il più concentrato del catalogo."],
    espresso: ["Espresso", "Corto, forte ed equilibrato. Il riferimento per gli altri."],
    "dark-espresso": ["Espresso Tostatura Scura", "Amaro deciso e finale di cacao."],
    "light-espresso": ["Espresso Tostatura Chiara", "Acidità vivace e note di frutta."],
    lungo: ["Lungo", "Un espresso allungato, con tutto l'amaro."],
    house: ["Caffè Classico", "Il caffè di tutti i giorni, in tazza grande."],
    mild: ["Caffè Delicato", "Leggero e lungo, per una tazza piena."],
    decaf: ["Decaffeinato", "Caffè lungo, senza la caffeina. Va bene a ogni ora."],
    "decaf-espresso": ["Espresso Decaffeinato", "La forza dell'espresso, senza togliere il sonno."],
    barley: ["Orzo", "Cereale tostato, senza caffè. Ricorda la frutta secca."],
    "iced-coffee": ["Caffè Freddo", "Poco amaro, con acidità di frutta."],
    cortado: ["Macchiato", "Espresso con un po' di latte."],
    "flat-white": ["Flat White", "Latte montato in strato sottile. Il caffè resta davanti."],
    cappuccino: ["Cappuccino", "Caffè, latte e molta schiuma."],
    latte: ["Caffelatte", "Più latte che caffè, in tazza grande."],
    "latte-macchiato": ["Latte Macchiato", "Latte con schiuma alta e solo una macchia di caffè."],
    cinnamon: ["Cappuccino alla Cannella", "Schiuma, cannella e un po' di zucchero."],
    mocha: ["Mocha", "Caffè e cioccolato nella stessa tazza."],
    caramel: ["Caramello", "Caffelatte con salsa al caramello."],
    vanilla: ["Vaniglia", "Caffelatte dolce, con la vaniglia davanti."],
    hazelnut: ["Nocciola", "Caffè tostato con nocciola, il meno lattoso dei dolci."],
    pistachio: ["Pistacchio", "Cremoso, con molto pistacchio e poco caffè."],
    "dulce-de-leche": ["Dulce de Leche", "Un dessert in tazza, quasi senza caffè."],
    chai: ["Chai", "Tè nero con latte, cannella e cardamomo. Senza caffè."],
    "hot-chocolate": ["Cioccolata", "Cioccolata cremosa. Senza caffè."],
  },
  questions: {
    milk: [
      "Quanto latte va nella tua tazza?",
      { none: "Niente", drop: "Una goccia", half: "Mezza tazza", mostly: "Più latte che caffè" },
    ],
    order: [
      "Al bar, che cosa ordini?",
      {
        espresso: "Un espresso",
        cortado: "Un macchiato",
        cappuccino: "Un cappuccino",
        "hot-chocolate": "Una cioccolata calda",
      },
    ],
    sugar: [
      "Quanto dev'essere dolce?",
      { none: "Per niente", touch: "Appena un tocco", sweet: "Dolce", dessert: "Dolce come un dessert" },
    ],
    strength: [
      "Quanto dev'essere forte il caffè?",
      { light: "Leggero", medium: "Medio", strong: "Forte", max: "Il più forte che c'è" },
    ],
    bitter: [
      "L'amaro alla fine del sorso…",
      {
        spoils: "Rovina il caffè",
        little: "Va bene, se è poco",
        part: "Fa parte del caffè",
        best: "È la parte migliore",
      },
    ],
    size: ["Quanto è grande il tuo caffè?", { sips: "Due sorsi", cup: "Una tazza", mug: "Una tazza grande" }],
    caffeine: ["E la caffeina?", { need: "Mi serve", less: "Ne basta poca", none: "Preferisco senza" }],
    dessert: [
      "Quale dessert scegli?",
      {
        brownie: "Brownie",
        flan: "Crème caramel",
        "nut-tart": "Torta di noci",
        "ice-cream": "Gelato alla vaniglia",
        none: "Nessuno, solo il caffè",
      },
    ],
    foam: ["Quanta schiuma?", { none: "Niente schiuma", thin: "Uno strato sottile", lots: "Più ce n'è, meglio è" }],
    spice: ["Cannella nella tazza?", { always: "Sempre", sometimes: "Ogni tanto", never: "Mai" }],
    fruit: [
      "Un caffè che ricorda la frutta sembra…",
      { surprise: "Una bella sorpresa", curious: "Curioso", wrong: "Sbagliato" },
    ],
    "hot-day": ["In una giornata calda…", { hot: "Resto sul caffè caldo", iced: "Lo prendo freddo" }],
    letdown: [
      "Quando un caffè delude, era…",
      { weak: "Debole", bitter: "Troppo amaro", "too-sweet": "Troppo dolce", "too-milky": "Con troppo latte" },
    ],
    chocolate: [
      "Quale cioccolato compri?",
      { dark: "70% cacao o più", milk: "Al latte", white: "Bianco", hazelnut: "Alla nocciola" },
    ],
  },
};
