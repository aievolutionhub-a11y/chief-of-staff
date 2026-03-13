import { useState, useRef, useEffect, createContext, useContext } from "react";

// ─── Momentum Ambient Music (Web Audio API) ─────────────────────────────
var _audioStarted = false;
var _audioCtx = null;
var _audioGain = null;
var _audioNodes = [];

function startMusic() {
  if (_audioStarted) return;
  _audioStarted = true;
  try {
    _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    _audioGain = _audioCtx.createGain();
    _audioGain.gain.value = 0.15;
    _audioGain.connect(_audioCtx.destination);

    // Reverb
    var rate = _audioCtx.sampleRate;
    var impulse = _audioCtx.createBuffer(2, rate * 2.5, rate);
    for (var ch = 0; ch < 2; ch++) {
      var d = impulse.getChannelData(ch);
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    }
    var reverb = _audioCtx.createConvolver();
    reverb.buffer = impulse;
    reverb.connect(_audioGain);

    var now = _audioCtx.currentTime;

    function note(freq, start, dur, vol, type) {
      var o = _audioCtx.createOscillator();
      var g = _audioCtx.createGain();
      o.type = type || "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(vol || 0.25, start + Math.min(dur * 0.15, 0.3));
      g.gain.linearRampToValueAtTime(0, start + dur);
      o.connect(g);
      g.connect(reverb);
      o.start(start);
      o.stop(start + dur + 0.1);
      _audioNodes.push(o);
    }

    // ── Driving pulse: rhythmic low notes every 0.5s ──
    var bassNotes = [130.81, 130.81, 110.00, 110.00, 146.83, 146.83, 130.81, 130.81]; // C3, A2, D3, C3 pattern
    for (var beat = 0; beat < 360; beat++) {
      var bn = bassNotes[beat % bassNotes.length];
      note(bn, now + beat * 0.5, 0.35, 0.18, "triangle");
    }

    // ── Energetic chord stabs every 2 seconds ──
    var chords = [
      [261.63, 329.63, 392.00],  // C major
      [220.00, 277.18, 329.63],  // A minor
      [293.66, 349.23, 440.00],  // D minor
      [261.63, 329.63, 392.00],  // C major
      [246.94, 311.13, 369.99],  // B dim
      [220.00, 277.18, 329.63],  // A minor
      [196.00, 246.94, 293.66],  // G
      [261.63, 329.63, 392.00],  // C major
    ];
    for (var bar = 0; bar < 45; bar++) {
      var chord = chords[bar % chords.length];
      var bStart = now + bar * 4;
      for (var cn = 0; cn < chord.length; cn++) {
        note(chord[cn], bStart, 2.5, 0.15, "triangle");
        // High octave shimmer
        note(chord[cn] * 2, bStart + 0.1, 1.8, 0.06, "sine");
      }
    }

    // ── Rising melody line — builds energy ──
    var melody = [392, 440, 523.25, 587.33, 659.25, 698.46, 783.99, 880];
    for (var m = 0; m < 60; m++) {
      var mNote = melody[m % melody.length];
      var mStart = now + m * 3 + 1;
      note(mNote, mStart, 1.8, 0.10, "sine");
      // Echo
      note(mNote * 1.5, mStart + 0.8, 1.2, 0.04, "sine");
    }

    // ── Percussive ticks for momentum feel ──
    for (var tick = 0; tick < 180; tick++) {
      var tStart = now + tick * 1.0;
      var tOsc = _audioCtx.createOscillator();
      var tGain = _audioCtx.createGain();
      tOsc.type = "square";
      tOsc.frequency.value = 800 + Math.random() * 400;
      tGain.gain.setValueAtTime(0.02, tStart);
      tGain.gain.linearRampToValueAtTime(0, tStart + 0.05);
      tOsc.connect(tGain);
      tGain.connect(_audioGain);
      tOsc.start(tStart);
      tOsc.stop(tStart + 0.06);
      _audioNodes.push(tOsc);
    }

  } catch(e) { }
}

function stopMusic() {
  if (!_audioStarted || !_audioCtx) return;
  _audioStarted = false;
  if (_audioGain) {
    try {
      var now = _audioCtx.currentTime;
      _audioGain.gain.linearRampToValueAtTime(0, now + 2);
    } catch(e) {}
  }
  var ctx = _audioCtx;
  setTimeout(function() {
    try {
      for (var i = 0; i < _audioNodes.length; i++) { try { _audioNodes[i].stop(); } catch(e) {} }
      _audioNodes = [];
      ctx.close();
    } catch(e) {}
    _audioCtx = null;
    _audioGain = null;
  }, 2500);
}

// ─── Language ───────────────────────────────────────────────────────────
const LangCtx = createContext();
const useLang = () => useContext(LangCtx);
const tx = (obj, lang) => (typeof obj === "string" ? obj : obj?.[lang] || obj?.en || "");

// Dynamic date helpers
const getTodayDate = () => {
  var d = new Date();
  var daysEN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var daysFR = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
  var monthsEN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var monthsFR = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  return {
    en: daysEN[d.getDay()] + ", " + monthsEN[d.getMonth()] + " " + d.getDate(),
    fr: daysFR[d.getDay()] + " " + d.getDate() + " " + monthsFR[d.getMonth()],
  };
};
const getWeekRange = () => {
  var d = new Date(); var day = d.getDay(); var diff = d.getDate() - day + (day === 0 ? -6 : 1);
  var mon = new Date(d); mon.setDate(diff); var sun = new Date(mon); sun.setDate(mon.getDate() + 6);
  var monthsFR = ["jan.", "fév.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  return {
    en: "Week of " + (mon.getMonth() + 1) + "/" + mon.getDate() + "–" + (sun.getMonth() + 1) + "/" + sun.getDate(),
    fr: mon.getDate() + "–" + sun.getDate() + " " + monthsFR[mon.getMonth()],
  };
};

const T = {
  greeting: { en: "Good morning", fr: "Bonjour" },
  schedule: { en: "Schedule", fr: "Horaire" },
  alerts: { en: "Alerts", fr: "Alertes" },
  needAttention: { en: "need attention", fr: "à traiter" },
  meals: { en: "Meals", fr: "Repas" },
  shareToday: { en: "Share today", fr: "À partager" },
  energy: { en: "Energy", fr: "Énergie" },
  topPriority: { en: "Top Priority", fr: "Priorité #1" },
  wordOfDay: { en: "Intention", fr: "Intention" },
  microLessons: { en: "Micro-lessons", fr: "Micro-leçons" },
  vocabulary: { en: "Vocabulary", fr: "Vocabulaire" },
  preTrade: { en: "Pre-trade checklist", fr: "Checklist pré-trading" },
  supplements: { en: "Supplements", fr: "Suppléments" },
  touchpoints: { en: "Network touchpoints", fr: "Points de contact" },
  connections: { en: "Connections", fr: "Connexions" },
  pipeline: { en: "Pipeline", fr: "Pipeline" },
  scorecard: { en: "Weekly Scorecard", fr: "Bilan hebdomadaire" },
  weekOf: { en: "Week of", fr: "Semaine du" },
  completed: { en: "completed", fr: "complétés" },
  of: { en: "of", fr: "de" },
  planned: { en: "Planned tasks", fr: "Tâches planifiées" },
  streaks: { en: "Streaks", fr: "Séries" },
  days: { en: "days", fr: "jours" },
  reflect: { en: "Evening Reflection", fr: "Réflexion du soir" },
  seconds60: { en: "60 seconds", fr: "60 secondes" },
  typePlaceholder: { en: "Type your reflection...", fr: "Écrivez votre réflexion..." },
  reflectBtn: { en: "Reflect with Chief of Staff", fr: "Réfléchir avec le Chef de cabinet" },
  sent: { en: "Sent →", fr: "Envoyé →" },
  whyReflect: { en: "Why reflect?", fr: "Pourquoi réfléchir?" },
  settings: { en: "Settings", fr: "Paramètres" },
  language: { en: "Language", fr: "Langue" },
  userName: { en: "Display name", fr: "Nom affiché" },
  askAnything: { en: "Ask anything...", fr: "Posez votre question..." },
  askElse: { en: "Ask something else...", fr: "Autre question..." },
  chiefOfStaff: { en: "Chief of Staff", fr: "Chef de cabinet" },
  context: { en: "context", fr: "contexte" },
  askAbout: { en: "Ask me anything about your", fr: "Posez-moi toute question sur votre" },
  thinking: { en: "Thinking...", fr: "Réflexion..." },
  analyzeWeek: { en: "Analyze this week", fr: "Analyser cette semaine" },
};
const t = (key, lang) => T[key]?.[lang] || T[key]?.en || key;

const ALL_MODULES = [
  { id: "morning", label: { en: "Morning", fr: "Matin" }, icon: "🌅", enabled: true, core: true },
  { id: "wealth", label: { en: "Wealth", fr: "Patrimoine" }, icon: "📈", enabled: true },
  { id: "health", label: { en: "Health", fr: "Santé" }, icon: "🧬", enabled: true },
  { id: "rel", label: { en: "Relationships", fr: "Relations" }, icon: "🤝", enabled: true },
  { id: "ceobrief", label: { en: "CEO Brief", fr: "Brief CEO" }, icon: "📋", enabled: true, core: true },
  { id: "decisions", label: { en: "Decision Journal", fr: "Journal de décisions" }, icon: "⚖️", enabled: true },
  { id: "shadow", label: { en: "Shadow Board", fr: "Conseil fantôme" }, icon: "🧠", enabled: true },
  { id: "score", label: { en: "Scorecard", fr: "Bilan" }, icon: "🎯", enabled: true },
  { id: "reflect", label: { en: "Reflect", fr: "Réflexion" }, icon: "🌙", enabled: true },
  // Roadmap — visible in Settings, hidden from navigation
  { id: "family", label: { en: "Family", fr: "Famille" }, icon: "👨‍👧‍👦", enabled: false, roadmap: true, phase: "3B" },
  { id: "pro", label: { en: "Professional", fr: "Professionnel" }, icon: "💼", enabled: false, roadmap: true, phase: "3A" },
  { id: "dealroom", label: { en: "Deal Room", fr: "Salle de deals" }, icon: "🔍", enabled: false, roadmap: true, phase: "3B" },
  { id: "energymap", label: { en: "Energy Map", fr: "Carte d'énergie" }, icon: "🔋", enabled: false, roadmap: true, phase: "3B" },
];

// ─── Curated Spotify song pool by mood ──────────────────────────────────
const SONG_POOL = {
  execute: [
    { title: "Lose Yourself", artist: "Eminem", id: "7MJQ9Nfxzh0LMF7wjEd3u0", why: { en: "One shot. Execute with conviction.", fr: "Une chance. Exécutez avec conviction." } },
    { title: "Run Boy Run", artist: "Woodkid", id: "2jVLHSIoyfGOBbXCnIhRvj", why: { en: "When the only option is forward.", fr: "Quand la seule option est d'avancer." } },
    { title: "Power", artist: "Kanye West", id: "2gZUPNdnz5Y45eiGxpHGSc", why: { en: "For mornings when you own the room.", fr: "Pour les matins ou vous dominez la piece." } },
  ],
  focus: [
    { title: "Intro", artist: "The xx", id: "2usYwavrtdmBBRFMwnEoEm", why: { en: "Pure calm focus. No lyrics, just space.", fr: "Calme pur. Pas de paroles, juste de l'espace." } },
    { title: "Expérience", artist: "Ludovico Einaudi", id: "1BHph8RBxKFtBf2VaGLaBo", why: { en: "Let your mind settle before the storm.", fr: "Laissez votre esprit se poser avant la tempete." } },
    { title: "Nuvole Bianche", artist: "Ludovico Einaudi", id: "2SLwUlEfMnLJkqXpjGWh60", why: { en: "Clarity comes when the noise stops.", fr: "La clarte vient quand le bruit s'arrête." } },
  ],
  inspire: [
    { title: "Feeling Good", artist: "Nina Simone", id: "4hPWzS3wMYBRFMimdfeZoN", why: { en: "Today is yours. Play this loud.", fr: "Aujourd'hui est à vous. Montez le volume." } },
    { title: "Clair de Lune", artist: "Debussy", id: "1Aavmiib1KIV1xyXWfqiPo", why: { en: "Beauty and depth. For reflective mornings.", fr: "Beaute et profondeur. Pour les matins reflexifs." } },
    { title: "Comptine d'un autre ete", artist: "Yann Tiersen", id: "3Enl6jl3k0yYFkXnG42OjM", why: { en: "Nostalgia that moves you forward.", fr: "La nostalgie qui vous pousse en avant." } },
  ],
  energy: [
    { title: "Stronger", artist: "Kanye West", id: "4fzsfWzRhPawzqhX8Qt9F3", why: { en: "What doesn't kill you makes you sharper.", fr: "Ce qui ne vous tue pas vous rend plus fort." } },
    { title: "Can't Hold Us", artist: "Macklemore", id: "3bidbhpOYeV4knp8AIu8Xn", why: { en: "Momentum is everything. Start fast.", fr: "L'élan est tout. Commencez vite." } },
    { title: "Eye of the Tiger", artist: "Survivor", id: "2KH16WveTQWT6KOG9Rg6e2", why: { en: "The classic. No explanation needed.", fr: "Le classique. Pas besoin d'explication." } },
  ],
  calm: [
    { title: "Gymnopédie No.1", artist: "Erik Satie", id: "5NGtFXVpXSvwunEIGeViY3", why: { en: "Slow down. The answer is in the stillness.", fr: "Ralentissez. La réponse est dans le calme." } },
    { title: "Weightless", artist: "Marconi Union", id: "6kkwzB6hXLIONkEk9JaGAz", why: { en: "Scientifically proven to reduce anxiety by 65%.", fr: "Scientifiquement prouve pour réduire l'anxiete de 65%." } },
    { title: "River Flows in You", artist: "Yiruma", id: "4bJCOB1DVnnJhUfCo7KXQM", why: { en: "When you need to feel something real.", fr: "Quand vous avez besoin de ressentir quelque chose de vrai." } },
  ],
};

const pickSong = (mood) => {
  var pool = SONG_POOL[mood] || SONG_POOL.inspire;
  var dayIndex = Math.floor(Date.now() / 86400000) % pool.length;
  return pool[dayIndex];
};

const moodFromProfile = (profile) => {
  var p = profile.priority || "clarity";
  var r = profile.role || "investor";
  if (p === "wealth" && profile.money === "active") return "execute";
  if (p === "build") return "energy";
  if (p === "family") return "calm";
  if (p === "clarity") return "focus";
  if (r === "exec") return "inspire";
  return "inspire";
};
const QUESTIONS = [
  { id: "lang", type: "single", q: { en: "Choose your language", fr: "Choisissez votre langue" }, sub: { en: "Your entire experience adapts.", fr: "Toute l'expérience s'adapte." },
    options: [{ value: "en", label: { en: "English", fr: "English" } }, { value: "fr", label: { en: "Français", fr: "Français" } }] },
  { id: "name", type: "text", q: { en: "What should I call you?", fr: "Comment dois-je vous appeler?" }, sub: { en: "First name is perfect.", fr: "Le prénom suffit." }, placeholder: { en: "Your first name...", fr: "Votre prénom..." } },
  { id: "role", type: "single", q: { en: "What best describes you right now?", fr: "Qu'est-ce qui vous décrit le mieux?" }, sub: { en: "This shapes your entire experience.", fr: "Ceci façonne toute votre expérience." },
    options: [
      { value: "investor", label: { en: "Investor / Advisor — managing capital or guiding others", fr: "Investisseur / Conseiller — gestion de capital" } },
      { value: "founder", label: { en: "Founder / CEO — building and scaling", fr: "Fondateur / PDG — en construction et croissance" } },
      { value: "exec", label: { en: "Executive / Operator — leading a team or org", fr: "Cadre / Opérateur — dirigeant une équipe" } },
    ] },
  { id: "team_size", type: "single", q: { en: "How many people depend on your decisions?", fr: "Combien de personnes dépendent de vos décisions?" }, sub: { en: "Changes how we think about your impact and delegation.", fr: "Influence notre approche de votre impact et délégation." },
    options: [
      { value: "solo", label: { en: "Just me", fr: "Juste moi" } },
      { value: "small", label: { en: "2–10 people", fr: "2–10 personnes" } },
      { value: "medium", label: { en: "10–50 people", fr: "10–50 personnes" } },
      { value: "large", label: { en: "50+ people", fr: "50+ personnes" } },
    ] },
  { id: "domains", type: "multi", q: { en: "Which areas tend to suffer when you get busy?", fr: "Quels aspects de votre vie souffrent quand vous êtes débordé?" }, sub: { en: "This helps your Chief of Staff know where to watch for blind spots.", fr: "Ceci aide votre Chef de cabinet à détecter vos angles morts." },
    options: [
      { value: "family", label: { en: "Family & Kids", fr: "Famille et enfants" } },
      { value: "wealth", label: { en: "Wealth & Investments", fr: "Patrimoine et investissements" } },
      { value: "health", label: { en: "Health & Energy", fr: "Santé et énergie" } },
      { value: "pro", label: { en: "Professional & Career", fr: "Professionnel et carrière" } },
      { value: "rel", label: { en: "Relationships & Network", fr: "Relations et réseau" } },
    ] },
  { id: "priority", type: "single", q: { en: "The ONE thing that would change everything this year?", fr: "LA chose qui changerait tout cette année?" }, sub: { en: "This becomes your daily North Star.", fr: "Ceci devient votre étoile polaire." },
    options: [
      { value: "wealth", label: { en: "Hit a wealth / portfolio target", fr: "Atteindre un objectif financier" } },
      { value: "build", label: { en: "Launch or scale something", fr: "Lancer ou faire croître un projet" } },
      { value: "family", label: { en: "Be more present with family", fr: "Être plus présent en famille" } },
      { value: "clarity", label: { en: "Find clarity on what's next", fr: "Trouver la clarté sur la suite" } },
    ] },
  { id: "drops", type: "multi", q: { en: "What do you keep dropping or what drains you?", fr: "Qu'est-ce que vous laissez tomber ou qui vous draine?" }, sub: { en: "These become your proactive alerts and micro-actions.", fr: "Ceci devient vos alertes proactives et micro-actions." },
    options: [
      { value: "network", label: { en: "Following up with people", fr: "Suivis avec les gens" } },
      { value: "family_time", label: { en: "Quality time with family", fr: "Temps de qualité en famille" } },
      { value: "discipline", label: { en: "Sticking to my rules / discipline", fr: "Respecter mes règles / discipline" } },
      { value: "thinking", label: { en: "Strategic thinking time / too many meetings", fr: "Temps de réflexion / trop de réunions" } },
      { value: "sleep", label: { en: "Sleep / recovery / exercise", fr: "Sommeil / récupération / exercice" } },
    ] },
  { id: "money", type: "single", q: { en: "How do you manage your money?", fr: "Comment gérez-vous votre argent?" }, sub: { en: "Shapes your financial recommendations.", fr: "Influence vos recommandations financières." },
    options: [
      { value: "active", label: { en: "Active — I make my own trades and decisions", fr: "Actif — je fais mes propres transactions" } },
      { value: "semi", label: { en: "Semi-active — strategy but not frequent", fr: "Semi-actif — je prends certaines décisions d'investissement" } },
      { value: "delegated", label: { en: "Delegated — advisors handle it", fr: "Délégué — des conseillers gèrent" } },
    ] },
  { id: "scale", type: "single", q: { en: "What's the scale you operate at?", fr: "À quelle échelle opérez-vous?" }, sub: { en: "Calibrates the specificity of your moves and alerts.", fr: "Calibre la spécificité de vos actions et alertes." },
    options: [
      { value: "small", label: { en: "< $500K portfolio or pre-revenue startup", fr: "< 500K$ portefeuille ou startup pré-revenu" } },
      { value: "mid", label: { en: "$500K–$2M or early-stage company", fr: "500K$–2M$ ou entreprise en démarrage" } },
      { value: "large", label: { en: "$2M–$10M or scaling company", fr: "2M$–10M$ ou entreprise en croissance" } },
      { value: "xlarge", label: { en: "$10M+ or established organization", fr: "10M$+ ou organisation établie" } },
    ] },
  { id: "kids", type: "single", conditional: "family", q: { en: "Tell me about your kids", fr: "Parlez-moi de vos enfants" }, sub: { en: "Shapes content per child.", fr: "Adapte le contenu par enfant." },
    options: [
      { value: "under6", label: { en: "Under 6 — survival mode", fr: "Moins de 6 ans — mode survie" } },
      { value: "6to12", label: { en: "6–12 — teachable moments", fr: "6–12 — moments éducatifs" } },
      { value: "teens", label: { en: "13–18 — mentoring conversations", fr: "13–18 — conversations mentorat" } },
      { value: "mixed", label: { en: "Mix of ages", fr: "Âges variés" } },
    ] },
  { id: "health_needs", type: "multi", conditional: "health", q: { en: "Any health priorities or constraints?", fr: "Priorités ou contraintes de santé?" }, sub: { en: "Shapes meals, supplements, and energy notes.", fr: "Façonne repas, suppléments et notes énergie." },
    options: [
      { value: "dietary", label: { en: "Dietary restrictions (allergies, intolerances)", fr: "Restrictions alimentaires (allergies, intolérances)" } },
      { value: "pain", label: { en: "Chronic pain or injury management", fr: "Gestion douleur chronique ou blessure" } },
      { value: "energy", label: { en: "Afternoon fatigue / energy crashes", fr: "Fatigue d'après-midi / baisses d'énergie" } },
      { value: "weight", label: { en: "Weight or body composition goals", fr: "Objectifs poids ou composition corporelle" } },
    ] },
  { id: "rhythm", type: "single", q: { en: "When are you sharpest?", fr: "Quand êtes-vous au meilleur?" }, sub: { en: "Your Chief of Staff times everything around this.", fr: "Votre Chef de cabinet ajuste tout selon ceci." },
    options: [
      { value: "early", label: { en: "Early — I'm up by 6am, peak before 9", fr: "Tôt — debout à 6h, meilleur avant 9h" } },
      { value: "mid", label: { en: "Mid-morning — best from 9 to noon", fr: "Milieu matinée — meilleur 9h à midi" } },
      { value: "afternoon", label: { en: "Afternoon — I hit stride after lunch", fr: "Après-midi — mon élan après le dîner" } },
      { value: "night", label: { en: "Night — best thinking after 8pm", fr: "Soir — meilleure réflexion après 20h" } },
    ] },
  { id: "danger_time", type: "single", q: { en: "When do you make your worst decisions?", fr: "Quand prenez-vous vos pires décisions?" }, sub: { en: "Your Chief of Staff will protect this window.", fr: "Votre Chef de cabinet protégera cette période." },
    options: [
      { value: "early", label: { en: "Early morning — before I'm fully awake", fr: "Tôt le matin — avant d'être bien réveillé" } },
      { value: "post_meetings", label: { en: "After 3+ meetings — decision fatigue", fr: "Après 3+ réunions — fatigue décisionnelle" } },
      { value: "afternoon", label: { en: "After lunch — the energy crash", fr: "Après le dîner — le creux d'énergie" } },
      { value: "evening", label: { en: "End of day — tired and emotional", fr: "Fin de journée — fatigué et émotionnel" } },
      { value: "pressure", label: { en: "Under pressure — when someone is waiting", fr: "Sous pression — quand quelqu'un attend" } },
    ] },
  { id: "contacts", type: "text", q: { en: "Name 1-3 people you've been meaning to reach out to", fr: "Nommez 1 à 3 personnes que vous vouliez contacter" }, sub: { en: "First names are fine. These become your relationship alerts.", fr: "Les prénoms suffisent. Ils deviennent vos alertes relationnelles." }, placeholder: { en: "e.g. Marc, Sophie, James", fr: "ex. Marc, Sophie, James" } },
  { id: "voice_note", type: "voice", q: { en: "What's the one thing you wish you'd handled differently recently?", fr: "Quelle est la chose que vous auriez aimé gérer autrement récemment?" }, sub: { en: "A missed call, a delayed decision, a dropped commitment — speak freely or type. This is the most important answer you'll give.", fr: "Un appel manqué, une décision repoussée, un engagement oublié — parlez librement ou tapez. C'est la réponse la plus importante." }, placeholder: { en: "e.g. I lost a deal because I didn't follow up in time. I keep postponing a hard conversation with my partner...", fr: "ex. J'ai perdu un deal parce que j'ai pas suivi à temps. Je repousse une conversation difficile avec mon associé..." } },
  { id: "email", type: "text", q: { en: "Last step — your email to save your profile", fr: "Dernière étape — votre courriel pour sauvegarder" }, sub: { en: "We'll notify you when the full platform launches.", fr: "Nous vous aviserons au lancement de la plateforme." }, placeholder: { en: "you@email.com", fr: "vous@courriel.com" } },
];

// ══════════════════════════════════════════════════════════════════════════
// 3 PERSONA CONTENT POOLS
// ══════════════════════════════════════════════════════════════════════════
const buildContent = (profile) => {
  const r = profile.role || "investor";
  const lang = profile.lang || "en";
  const name = profile.name || "there";
  const contacts = (profile.contacts || "").split(/[,;]+/).map(s => s.trim()).filter(Boolean);
  const c1 = contacts[0] || "Alex";
  const c2 = contacts[1] || "Sam";
  const c3 = contacts[2] || "Jordan";
  const drops = profile.drops || [];
  const priority = profile.priority || "clarity";
  const money = profile.money || "semi";
  const rhythm = profile.rhythm || "early";
  const healthNeeds = profile.health_needs || [];
  const kids = profile.kids || "mixed";
  const domains = profile.domains || [];

  // Schedule by persona + rhythm
  const startHour = rhythm === "early" ? 6 : rhythm === "mid" ? 8 : rhythm === "afternoon" ? 9 : 10;
  const schedules = {
    investor: [
      { time: `${startHour}:30`, label: { en: money === "active" ? "Trading session" : "Portfolio review", fr: money === "active" ? "Session trading" : "Revue de portefeuille" }, note: { en: "Brief ready", fr: "Brief prêt" },
        detail: { en: money === "active" ? "Pre-trade checklist reviewed. Check position sizes, concentration rules." : "Review portfolio positions, rebalancing needs, and market developments.", fr: money === "active" ? "Checklist pré-trading vérifiée. Vérifier tailles de positions." : "Revue des positions, besoins de rééquilibrage, développements." },
        q1: { en: "What should I focus on in this session?", fr: "Sur quoi me concentrer cette session?" }, q2: { en: "Any positions that need attention today?", fr: "Des positions à surveiller aujourd'hui?" } },
      { time: `${startHour + 2}:00`, label: { en: "Advisory call", fr: "Appel conseil" }, note: { en: "Prep notes below", fr: "Notes prépa ci-dessous" },
        detail: { en: "Review key discussion points before the call.", fr: "Revoir les points clés avant l'appel." },
        q1: { en: "Draft 3 key questions for this call", fr: "Rédige 3 questions clés pour cet appel" }, q2: { en: "What's the most important outcome?", fr: "Quel est le résultat le plus important?" } },
      { time: `${startHour + 5}:00`, label: { en: "Deep work — research", fr: "Travail profond — recherche" },
        detail: { en: "Protected time for market research and deal analysis.", fr: "Temps protégé pour recherche et analyse." },
        q1: { en: "What sector should I research today?", fr: "Quel secteur devrais-je rechercher?" }, q2: { en: "Summarize key market trends this week", fr: "Résumer les tendances clés cette semaine" } },
    ],
    founder: [
      { time: `${startHour}:00`, label: { en: "Deep work — building", fr: "Travail profond — construction" }, note: { en: "No meetings zone", fr: "Zone sans réunions" },
        detail: { en: "Protected time for your most important creative/strategic work.", fr: "Temps protégé pour votre travail créatif/stratégique." },
        q1: { en: "What's the highest-leverage thing I can build today?", fr: "Quelle est la chose à plus fort levier à construire?" }, q2: { en: "Help me break this task into 30-min blocks", fr: "Aide-moi à découper en blocs de 30 min" } },
      { time: `${startHour + 3}:00`, label: { en: "Team sync", fr: "Sync équipe" }, note: { en: "15 min max", fr: "15 min max" },
        detail: { en: "Quick alignment with team on priorities and blockers.", fr: "Alignement rapide avec l'équipe sur priorités et blocages." },
        q1: { en: "What should I ask my team about today?", fr: "Que devrais-je demander à l'équipe?" }, q2: { en: "Help me prepare a concise agenda", fr: "Aide-moi à préparer un ordre du jour concis" } },
      { time: `${startHour + 5}:00`, label: { en: "Customer / investor calls", fr: "Appels clients / investisseurs" },
        detail: { en: "External meetings — pitch, sell, or gather feedback.", fr: "Réunions externes — pitcher, vendre, reçueillir feedback." },
        q1: { en: "What's my key message for today's calls?", fr: "Quel est mon message clé pour les appels?" }, q2: { en: "Help me prepare objection responses", fr: "Aide-moi à préparer des réponses aux objections" } },
    ],
    exec: [
      { time: `${startHour}:00`, label: { en: "Strategic thinking block", fr: "Bloc réflexion stratégique" }, note: { en: "Protected", fr: "Protégé" },
        detail: { en: "30 min before the day takes over. Think about what matters most.", fr: "30 min avant que là journée prenne le dessus. Réfléchir à l'essentiel." },
        q1: { en: "What strategic question should I sit with today?", fr: "Quelle question stratégique méditer aujourd'hui?" }, q2: { en: "How do I protect this time from interruptions?", fr: "Comment protéger ce temps des interruptions?" } },
      { time: `${startHour + 2}:00`, label: { en: "Leadership meeting", fr: "Réunion leadership" }, note: { en: "Key decisions", fr: "Décisions clés" },
        detail: { en: "Align with leadership team on priorities and escalations.", fr: "Aligner l'équipe de direction sur priorités et escalades." },
        q1: { en: "What decision must I push through today?", fr: "Quelle décision pousser aujourd'hui?" }, q2: { en: "Draft talking points for the key agenda item", fr: "Points de discussion pour le sujet principal" } },
      { time: `${startHour + 4}:30`, label: { en: "1-on-1s", fr: "Tête-à-tête" }, note: { en: "2 direct reports", fr: "2 directs" },
        detail: { en: "Check in with team members. Coach, unblock, align.", fr: "Prendre des nouvelles. Coacher, débloquer, aligner." },
        q1: { en: "What should I ask each person in my 1-on-1?", fr: "Que demander en tête-à-tête?" }, q2: { en: "How to give difficult feedback constructively?", fr: "Comment donner un feedback difficile de façon constructive?" } },
    ],
  };
  // Family schedule item
  if (domains.includes("family")) {
    const fam = { time: `${startHour + 9}:00`, label: { en: "Family dinner", fr: "Souper en famille" },
      detail: { en: "Be present. Share something from the day.", fr: "Être présent. Partager quelque chose de là journée." },
      q1: { en: "Suggest a great dinner conversation topic", fr: "Suggère un bon sujet de conversation au souper" },
      q2: { en: "How to disconnect from work before dinner?", fr: "Comment décrocher du travail avant le souper?" } };
    schedules[r].push(fam);
  }

  // Alerts by persona + drops
  const alertPool = [];
  // Persona-specific
  if (r === "investor") {
    if (money === "active") {
      alertPool.push({ level: "alert", text: { en: "Check position concentration — review top holdings", fr: "Vérifier la concentration — revoir principales positions" }, domain: "wealth", detail: { en: "Ensure no single position exceeds your concentration rules.", fr: "Aucune position ne doit dépasser vos règles de concentration." }, q1: { en: "What are my current position sizes?", fr: "Quelles sont mes tailles de positions?" }, q2: { en: "Model a rebalancing scenario", fr: "Modéliser un scénario de rééquilibrage" } });
    }
    alertPool.push({ level: "warn", text: { en: "Weekly portfolio review due", fr: "Revue de portefeuille hebdomadaire due" }, domain: "wealth", detail: { en: "Review performance vs benchmarks and rebalancing needs.", fr: "Revoir performance vs benchmarks et rééquilibrage." }, q1: { en: "How is my portfolio performing vs targets?", fr: "Comment performe mon portefeuille vs cibles?" }, q2: { en: "Any sectors I should increase or reduce?", fr: "Des secteurs à augmenter ou réduire?" } });
  } else if (r === "founder") {
    alertPool.push({ level: "alert", text: { en: "Runway check — review burn rate this week", fr: "Vérifier la piste — revoir le taux de dépenses" }, domain: "pro", detail: { en: "Ensure you're tracking monthly spend against projections.", fr: "Vérifiez vos dépenses mensuelles vs projections." }, q1: { en: "How many months of runway do I have?", fr: "Combien de mois de piste me reste-t-il?" }, q2: { en: "Where can I reduce burn without slowing growth?", fr: "Où réduire les dépenses sans ralentir la croissance?" } });
    alertPool.push({ level: "warn", text: { en: "Product milestone — are you on track for this sprint?", fr: "Jalon produit — êtes-vous en bonne voie ce sprint?" }, domain: "pro", detail: { en: "Check progress on your current build priorities.", fr: "Vérifier le progrès des priorités de construction." }, q1: { en: "What's blocking my current milestone?", fr: "Qu'est-ce qui bloque mon jalon actuel?" }, q2: { en: "Should I cut scope or push the deadline?", fr: "Couper le périmètre ou repousser la date?" } });
  } else {
    alertPool.push({ level: "warn", text: { en: "Team health check — any unresolved tensions?", fr: "Santé équipe — des tensions non résolues?" }, domain: "pro", detail: { en: "Proactively address team dynamics before they escalate.", fr: "Adresser proactivement la dynamique d'équipe." }, q1: { en: "How to run a quick team pulse check?", fr: "Comment faire un check rapide de l'équipe?" }, q2: { en: "Signs of burnout I should watch for?", fr: "Signes d'épuisement à surveiller?" } });
    alertPool.push({ level: "alert", text: { en: "Strategic decision pending — don't let it drift", fr: "Décision stratégique en attente — ne laissez pas traîner" }, domain: "pro", detail: { en: "You flagged this as something you keep deferring.", fr: "Vous avez signalé que vous repoussez souvent." }, q1: { en: "What framework should I use to decide?", fr: "Quel cadre utiliser pour décider?" }, q2: { en: "What's the cost of delaying this decision?", fr: "Quel est le coût de reporter cette décision?" } });
  }
  // Drop-based alerts
  if (drops.includes("network")) {
    alertPool.push({ level: "info", text: { en: `${c1} — haven't reached out recently`, fr: `${c1} — pas de contact récemment` }, domain: "rel", detail: { en: `You mentioned wanting to reconnect with ${c1}. A quick message goes a long way.`, fr: `Vous vouliez reprendre contact avec ${c1}. Un message rapide fait beaucoup.` }, q1: { en: `Draft a short message to ${c1}`, fr: `Rédige un court message pour ${c1}` }, q2: { en: `What's a good reason to reach out now?`, fr: `Quel bon prétexte pour reprendre contact?` } });
    if (contacts.length > 1) alertPool.push({ level: "note", text: { en: `${c2} — 30+ days since last contact`, fr: `${c2} — 30+ jours sans contact` }, domain: "rel", detail: { en: `Relationships need maintenance. Quick check-in with ${c2}.`, fr: `Les relations nécessitent de l'entretien. Suivi avec ${c2}.` }, q1: { en: `Draft check-in for ${c2}`, fr: `Rédige un suivi pour ${c2}` }, q2: { en: `What would ${c2} appreciate hearing?`, fr: `Qu'est-ce que ${c2} apprécierait entendre?` } });
  }
  if (drops.includes("discipline")) alertPool.push({ level: "warn", text: { en: "Discipline check — are you following your rules today?", fr: "Vérification discipline — suivez-vous vos règles aujourd'hui?" }, domain: "wealth", detail: { en: "Before any decision, review your operating rules.", fr: "Avant toute décision, revoyez vos règles." }, q1: { en: "Remind me of my core rules", fr: "Rappelle-moi mes règles de base" }, q2: { en: "What rule am I most likely to break today?", fr: "Quelle règle risqué-je de briser aujourd'hui?" } });
  if (drops.includes("thinking")) alertPool.push({ level: "info", text: { en: "Strategic thinking — have you blocked time today?", fr: "Réflexion stratégique — avez-vous bloqué du temps?" }, domain: "pro", detail: { en: "You said this keeps falling off. Protect 30 min minimum.", fr: "Vous avez dit que ça tombe toujours. Protégez 30 min." }, q1: { en: "Structure a 30-min thinking session for me", fr: "Structure une session réflexion de 30 min" }, q2: { en: "Best question to think about today?", fr: "Meilleure question à méditer aujourd'hui?" } });
  if (drops.includes("family_time")) alertPool.push({ level: "info", text: { en: "Family — be fully present tonight", fr: "Famille — soyez pleinement présent ce soir" }, domain: "family", detail: { en: "You flagged quality family time as something you drop. Tonight counts.", fr: "Vous avez signalé le temps familial comme tombant souvent." }, q1: { en: "Suggest an activity for tonight", fr: "Suggère une activité pour ce soir" }, q2: { en: "How to transition from work to family mode?", fr: "Comment passer du mode travail au mode famille?" } });
  if (drops.includes("sleep")) alertPool.push({ level: "note", text: { en: "Recovery — check your sleep and movement today", fr: "Récupération — vérifiez sommeil et mouvement" }, domain: "health", detail: { en: "Energy is the foundation. Are you sleeping enough and moving?", fr: "L'énergie est la base. Dormez-vous assez et bougez-vous?" }, q1: { en: "Quick sleep optimization tips", fr: "Astuces rapides pour le sommeil" }, q2: { en: "10-min movement routine I can do now?", fr: "Routine mouvement de 10 min?" } });

  // Brief cards by priority
  // Three Moves + Blind Spot + Progress by persona and priority
  const moveSets = {
    investor: {
      moves: [
        { action: { en: money === "active" ? "Review position sizes — trim anything above 25% concentration before market open" : "Check portfolio dashboard — flag any position that drifted more than 5%", fr: money === "active" ? "Revoir les tailles de positions — réduire tout ce qui dépasse 25% avant l'ouverture" : "Vérifier le tableau de bord — signaler toute position ayant derive de plus de 5%" }, domain: "wealth", urgency: "high", stakes: { en: "Every day you wait, you're betting $38K on a position you already know is too concentrated.", fr: "Chaque jour d'attente, vous pariez 38K$ sur une position que vous savez déjà trop concentree." } },
        { action: { en: "Send " + c1 + " a 2-line check-in. It takes 30 seconds — it keeps a high-value relationship warm", fr: "Envoyer à " + c1 + " un message de 2 lignes. Ça prend 30 secondes — ça maintient une relation de valeur" }, domain: "rel", urgency: "medium", stakes: { en: "It's been 30+ days. One more week and this goes from 'reconnecting' to 'apologizing for disappearing.'", fr: "Ça fait plus de 30 jours. Encore une semaine et ça passe de 'reprendre contact' a 's'excuser d'avoir disparu.'" } },
        { action: { en: "Block 30 min for strategic thinking. You've skipped this 3 days straight", fr: "Bloquer 30 min de réflexion stratégique. Vous avez sauté les 3 derniers jours" }, domain: "pro", urgency: "low", stakes: { en: "You've skipped this 5 days straight. That's not busy — that's avoidance.", fr: "Vous avez sauté 5 jours d'affilée. Ce n'est pas être occupé — c'est de l'évitement." } },
      ],
      blindspot: { en: "You haven't contacted " + c1 + " in over 30 days. Relationships at this level decay faster than you think — one message today prevents a cold restart later.", fr: "Vous n'avez pas contacté " + c1 + " depuis plus de 30 jours. Les relations à ce niveau se dégradent vite — un message aujourd'hui evite un redemarrage a froid." },
    },
    founder: {
      moves: [
        { action: { en: "Ship the most important feature blocker in the next 90 minutes. No meetings until it's done", fr: "Livrer le bloqueur le plus important dans les 90 prochaines minutes. Pas de reunion avant" }, domain: "pro", urgency: "high", stakes: { en: "Every day this ships late, your competitor closes the gap. Momentum is the only moat you have right now.", fr: "Chaque jour de retard, votre concurrent comble l'ecart. L'élan est votre seul avantage pour l'instant." } },
        { action: { en: "Review burn rate against last month. If it increased, identify one cut today", fr: "Revoir le taux de dépenses vs le mois dernier. Si augmentation, identifier une coupe aujourd'hui" }, domain: "wealth", urgency: "medium", stakes: { en: "Founders who track burn weekly survive 2.3x longer than those who check monthly. This takes 10 minutes.", fr: "Les fondateurs qui suivent les dépenses chaque semaine survivent 2.3x plus longtemps que ceux qui verifient mensuellement." } },
        { action: { en: "Send " + c1 + " a quick update on your progress. Investors want to hear from founders who execute", fr: "Envoyer à " + c1 + " une mise à jour rapide. Les investisseurs veulent entendre les fondateurs qui exécutent" }, domain: "rel", urgency: "low", stakes: { en: "Silent founders scare investors. A 2-line update costs you 30 seconds and buys you months of trust.", fr: "Les fondateurs silencieux inquietent les investisseurs. Une mise à jour de 2 lignes coute 30 secondes et achete des mois de confiance." } },
      ],
      blindspot: { en: "Your team hasn't heard your priorities this week. Silence from a founder creates anxiety. A 2-minute voice note to the team costs nothing and prevents misalignment.", fr: "Votre équipe n'a pas entendu vos priorités cette semaine. Le silence d'un fondateur crée de l'anxiete. Une note vocale de 2 minutes prévient le désalignement." },
    },
    exec: {
      moves: [
        { action: { en: "Identify the one decision that's been sitting on your desk for 3+ days. Make it today — delay is a decision to lose momentum", fr: "Identifiez la decision qui traine depuis 3+ jours. Prenez-la aujourd'hui — le délai est une décision de perdre l'élan" }, domain: "pro", urgency: "high", stakes: { en: "Your team is waiting for this. Every day you delay, 5 people adjust their plans around your silence.", fr: "Votre équipe attend cette decision. Chaque jour de retard, 5 personnes ajustent leurs plans autour de votre silence." } },
        { action: { en: "Check in with your most at-risk team member. You know who it is — 5 minutes of attention now prevents a resignation later", fr: "Prenez des nouvelles de votre employé le plus à risque. 5 minutes d'attention maintenant préviennent une demission plus tard" }, domain: "pro", urgency: "medium", stakes: { en: "Replacing this person costs 6 months and $150K. A 5-minute conversation costs you nothing.", fr: "Remplacer cette personne coute 6 mois et 150K$. Une conversation de 5 minutes ne vous coute rien." } },
        { action: { en: "Message " + c1 + " — a peer outside your org who gives you honest perspective. You need that mirror this week", fr: "Écrivez à " + c1 + " — un pair hors de votre org qui vous donne une perspective honnete. Vous avez besoin de ce miroir" }, domain: "rel", urgency: "low", stakes: { en: "Leaders who only hear from direct reports develop blind spots within 90 days. Outside perspective is not optional.", fr: "Les leaders qui n'écoutent que leurs subordonnes développent des angles morts en 90 jours. La perspective externe n'est pas optionnelle." } },
      ],
      blindspot: { en: "You're spending 70%+ of your time in meetings. That leaves no room for the strategic thinking your role actually requires. Cancel or delegate one meeting today.", fr: "Vous passez 70%+ de votre temps en réunions. Ça ne laisse aucun espace pour la réflexion stratégique que votre rôle exige. Annulez ou déléguéz une réunion aujourd'hui." },
    },
  };

  const progressSets = {
    wealth: { label: { en: "Wealth target", fr: "Objectif patrimoine" }, value: { en: "Week 11 of 52", fr: "Semaine 11 de 52" }, status: "on_track" },
    build: { label: { en: "Build momentum", fr: "Élan construction" }, value: { en: "3 of 5 weekly goals", fr: "3 de 5 objectifs hebdo" }, status: "behind" },
    family: { label: { en: "Presence streak", fr: "Serie de presence" }, value: { en: "4 days this week", fr: "4 jours cette semaine" }, status: "on_track" },
    clarity: { label: { en: "Clarity journey", fr: "Parcours de clarte" }, value: { en: "Week 6 of exploration", fr: "Semaine 6 d'exploration" }, status: "on_track" },
  };

  // Family content by kids age
  const familyContent = {
    under6: { emmy: { en: "Simple shapes game: find 5 circles at home", fr: "Jeu de formes: trouver 5 cerclés à la maison" }, type: "Play · EN/FR" },
    "6to12": { emmy: { en: "How do robots 'see'? Camera sensors & pattern matching", fr: "Comment les robots « voient »? Capteurs et formes" }, type: "Tech · EN/FR" },
    teens: { emmy: { en: "BATNA framework — your secret negotiation weapon", fr: "Cadre BATNA — arme secrète en négociation" }, type: "Communication · EN/FR" },
    mixed: { emmy: { en: "Younger: Robot vision basics / Older: Negotiation strategy", fr: "Plus jeune: Vision robotique / Plus vieux: Stratégie négociation" }, type: "Mixed · EN/FR" },
  };

  // Meals by health needs
  const hasDietary = healthNeeds.includes("dietary");
  const hasEnergy = healthNeeds.includes("energy");
  const mealsData = {
    am: { text: { en: hasDietary ? "Smoothie bowl — banana, berries, oat milk, protein powder" : "Overnight oats — blueberries, chia, yogurt", fr: hasDietary ? "Bol smoothie — banane, fruits, lait d'avoine, protéines" : "Gruau overnight — bleuets, chia, yogourt" }, p: "30g",
      q1: { en: "3 breakfast variations for this week?", fr: "3 variantes déjeuner cette semaine?" }, q2: { en: "Better breakfast for focus?", fr: "Meilleur déjeuner pour la concentration?" } },
    mid: { text: { en: hasEnergy ? "High-protein Buddha bowl — chicken, quinoa, greens, tahini" : "Grilled chicken wrap — mixed greens, hummus", fr: hasEnergy ? "Bol Bouddha protéiné — poulet, quinoa, verdure, tahini" : "Wrap poulet grillé — salade, houmous" }, p: hasEnergy ? "42g" : "32g",
      q1: { en: "Meal prep this for the whole week?", fr: "Préparer pour toute la semaine?" }, q2: { en: "Best lunch timing for energy?", fr: "Meilleur timing dîner pour l'énergie?" } },
    pm: { text: { en: "Grilled salmon, roasted vegetables, rice", fr: "Saumon grillé, légumes rôtis, riz" }, p: "38g",
      q1: { en: "Lighter alternative if not hungry?", fr: "Alternative légère si pas faim?" }, q2: { en: "Best dinner timing for sleep?", fr: "Meilleur timing souper pour le sommeil?" } },
    snack: { text: { en: "Greek yogurt + walnuts + honey", fr: "Yogourt grec + noix + miel" }, p: "15g",
      q1: { en: "3 other healthy snack options?", fr: "3 autres collations santé?" }, q2: { en: "Best snack timing for energy?", fr: "Meilleur timing collation?" } },
    total: hasEnergy ? "125g" : "115g",
  };

  // Network from contacts
  const networkData = contacts.slice(0, 3).map((name, i) => ({
    name, role: "", last: `${30 + i * 12}${lang === "fr" ? "j" : "d"}`,
    action: { en: `Reconnect — you flagged ${name} during setup`, fr: `Reprendre contact — signalé lors de la config` },
    q1: { en: `Draft a casual message to ${name}`, fr: `Rédige un message informel pour ${name}` },
    q2: { en: `What's a good reason to reach out?`, fr: `Quel bon prétexte pour contacter?` },
  }));

  // Scorecard by persona
  const scorecardTasks = {
    investor: [
      { task: { en: "Weekly portfolio review", fr: "Revue de portefeuille" }, done: true, domain: "wealth" },
      { task: { en: "Rebalancing analysis", fr: "Analyse rééquilibrage" }, done: false, domain: "wealth" },
      { task: { en: `Reach out to ${c1}`, fr: `Contacter ${c1}` }, done: false, domain: "rel" },
      { task: { en: "Market research deep dive", fr: "Recherche de marché" }, done: true, domain: "pro" },
    ],
    founder: [
      { task: { en: "Ship feature/milestone", fr: "Livrer fonctionnalité/jalon" }, done: true, domain: "pro" },
      { task: { en: "Customer feedback session", fr: "Session feedback client" }, done: false, domain: "pro" },
      { task: { en: `Reach out to ${c1}`, fr: `Contacter ${c1}` }, done: false, domain: "rel" },
      { task: { en: "Update investor deck", fr: "Mettre à jour le pitch" }, done: true, domain: "pro" },
    ],
    exec: [
      { task: { en: "Strategic planning block", fr: "Bloc planification stratégique" }, done: false, domain: "pro" },
      { task: { en: "1-on-1s completed", fr: "Tête-à-tête complétés" }, done: true, domain: "pro" },
      { task: { en: `Reach out to ${c1}`, fr: `Contacter ${c1}` }, done: false, domain: "rel" },
      { task: { en: "Team health check", fr: "Vérification santé équipe" }, done: true, domain: "pro" },
    ],
  };
  if (domains.includes("family")) scorecardTasks[r].push({ task: { en: "Quality family time", fr: "Temps famille qualité" }, done: true, domain: "family" });
  if (domains.includes("health")) scorecardTasks[r].push({ task: { en: "Meal prep completed", fr: "Préparation repas" }, done: true, domain: "health" });

  return {
    date: getTodayDate(),
    song: pickSong(moodFromProfile({ priority: priority, money: money, role: r })),
    songMood: moodFromProfile({ priority: priority, money: money, role: r }),
    brief: {
      moves: (moveSets[r] || moveSets.investor).moves,
      blindspot: (moveSets[r] || moveSets.investor).blindspot,
      unlock: {
        investor: { en: "Pattern detected: You execute financial moves within hours but delay people decisions by an average of 9 days. This isn't a time problem — it's a discomfort-with-confrontation pattern. Tomorrow's Move 1 will address this directly.", fr: "Tendance détectée: Vous exécutez les décisions financières en quelques heures mais retardez les décisions relationnelles de 9 jours en moyenne. Ce n'est pas un problème de temps — c'est un inconfort avec la confrontation." },
        founder: { en: "Your best shipping days happen when you protect the first 90 minutes. When you start with meetings, your output drops 60% for the rest of the day. I'm restructuring tomorrow to guard your morning block.", fr: "Vos meilleurs jours de livraison arrivent quand vous protègez les 90 premières minutes. Quand vous commencez par des réunions, votre production chute de 60%. Je restructure demain pour protéger votre bloc matinal." },
        exec: { en: "You've made 4 decisions this week that you rated below 5/10 confidence — all of them after 3pm. Your decision quality degrades sharply in the afternoon. I'm moving all critical decisions to your morning block.", fr: "Vous avez pris 4 décisions cette semaine avec une confiance inférieure à 5/10 — toutes apres 15h. Votre qualité décisionnelle chute l'après-midi. Je deplace toutes les décisions critiques à votre bloc matinal." },
      }[r] || { en: "You completed easy wins fast but avoid high-stakes moves. This week, the avoided decision is the one that would move the needle most.", fr: "Vous completez les victoires faciles rapidement mais evitez les actions à fort enjeu. Cette semaine, la decision evitee est celle qui ferait la plus grande difference." },
      progress: progressSets[priority] || progressSets.clarity,
    },
    schedule: schedules[r] || schedules.investor,
    alerts: alertPool.slice(0, 5),
    meals: mealsData,
    supplements: [
      { name: "Omega-3", note: { en: "Morning", fr: "Matin" }, q: { en: "Best omega-3 dosage?", fr: "Meilleur dosage oméga-3?" } },
      { name: "Vitamin D3", note: { en: "Morning", fr: "Matin" }, q: { en: "Adjust for my latitude?", fr: "Ajuster pour ma latitude?" } },
      { name: "Magnesium", note: { en: "Evening", fr: "Soir" }, q: { en: "Best form for sleep?", fr: "Meilleure forme pour le sommeil?" } },
    ],
    family: familyContent[kids] || familyContent.mixed,
    vocab: { en: "Resilience", fr: "Résilience", example: { en: "Treating setbacks as data, not defeat.", fr: "Traiter les revers comme des données." },
      q1: { en: "3 related words this week", fr: "3 mots liés cette semaine" }, q2: { en: "Weave into conversation?", fr: "Intégrer en conversation?" } },
    wealth: {
      checks: money === "active" ? [
        { label: { en: "Position concentration", fr: "Concentration positions" }, status: "warn", brief: { en: "Review top holdings vs max rules.", fr: "Revoir principales positions vs règles." }, q1: { en: "Current concentration breakdown?", fr: "Répartition concentration actuelle?" }, q2: { en: "Rebalancing scenario?", fr: "Scénario rééquilibrage?" } },
        { label: { en: "Trade journal", fr: "Journal de transactions" }, status: "ok", brief: { en: "Log rationale for every trade.", fr: "Justifier chaque trade." }, q1: { en: "Template for trade journaling?", fr: "Gabarit de journal de trades?" }, q2: { en: "Review my recent trade decisions", fr: "Revoir mes décisions récentes" } },
      ] : [
        { label: { en: "Portfolio check-in", fr: "Suivi portefeuille" }, status: "ok", brief: { en: "Monthly review due.", fr: "Revue mensuelle due." }, q1: { en: "Quick portfolio health check?", fr: "Vérification rapide santé portefeuille?" }, q2: { en: "Am I on track for my goals?", fr: "Suis-je en bonne voie?" } },
      ],
      rules: money === "active" ? { en: "Log every trade · Max position size · No emotional decisions", fr: "Justifier chaque trade · Taille max · Pas de décisions émotives" } : { en: "Review monthly · Stay diversified · Stick to the plan", fr: "Revoir mensuellement · Diversifier · Suivre le plan" },
    },
    network: networkData.length > 0 ? networkData : [{ name: "Your network", role: "", last: "", action: { en: "Add contacts in settings to get alerts", fr: "Ajoutez des contacts dans paramètres" }, q1: { en: "How to build a networking habit?", fr: "Comment construire l'habitude réseau?" }, q2: { en: "Best way to reconnect after a long time?", fr: "Meilleur moyen de reprendre contact?" } }],
    connections: [
      { cat: { en: "Professional", fr: "Professionnel" }, idea: { en: r === "founder" ? "Co-working session with another founder" : r === "exec" ? "Lunch with a peer from another org" : "Coffee with a fellow investor", fr: r === "founder" ? "Session co-working avec un autre fondateur" : r === "exec" ? "Lunch avec un pair d'une autre org" : "Café avec un autre investisseur" } },
      { cat: { en: "Personal", fr: "Personnel" }, idea: { en: "Nature walk or new restaurant this weekend", fr: "Marche en nature ou nouveau restaurant ce weekend" } },
    ],
    scorecard: { week: getWeekRange(), tasks: scorecardTasks[r] || scorecardTasks.investor, streaks: { focus: 5, network: 3, health: 7 } },
    reflections: [
      { en: "What went better than expected today?", fr: "Qu'est-ce qui a mieux fonctionné que prévu?" },
      { en: "What drained your energy most?", fr: "Qu'est-ce qui a le plus drainé votre énergie?" },
    ],
    pro: {
      items: r === "investor" ? [
        { label: { en: "Deal pipeline review", fr: "Revue pipeline d'opportunités" }, q1: { en: "Which deals need attention?", fr: "Quelles opportunités nécessitent attention?" }, q2: { en: "Help me evaluate a deal", fr: "Aide-moi à évaluer une opportunité" } },
        { label: { en: "Market thesis update", fr: "Mise à jour thèse de marché" }, q1: { en: "What's changed in my core thesis?", fr: "Qu'est-ce qui a changé dans ma thèse?" }, q2: { en: "Counter-arguments to my thesis?", fr: "Contre-arguments à ma thèse?" } },
      ] : r === "founder" ? [
        { label: { en: "Product sprint progress", fr: "Progrès sprint produit" }, q1: { en: "Am I on track for this sprint?", fr: "Suis-je en bonne voie ce sprint?" }, q2: { en: "What should I cut to ship on time?", fr: "Que couper pour livrer à temps?" } },
        { label: { en: "Growth metrics", fr: "Métriques de croissance" }, q1: { en: "What metrics should I track?", fr: "Quelles métriques suivre?" }, q2: { en: "How to improve my key metric?", fr: "Comment améliorer ma métrique clé?" } },
      ] : [
        { label: { en: "Org priorities alignment", fr: "Alignement priorités org" }, q1: { en: "Are my team's priorities aligned?", fr: "Les priorités de mon équipe sont-elles alignées?" }, q2: { en: "How to cascade strategy down?", fr: "Comment cascader la stratégie?" } },
        { label: { en: "Leadership development", fr: "Développement leadership" }, q1: { en: "One skill I should develop this quarter?", fr: "Une compétence à développer ce trimestre?" }, q2: { en: "Best leadership books for my stage?", fr: "Meilleurs livres leadership pour mon stade?" } },
      ],
    },
  };
};

// ══════════════════════════════════════════════════════════════════════════
// ONBOARDING COMPONENT
// ══════════════════════════════════════════════════════════════════════════
const Onboarding = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [textVal, setTextVal] = useState("");
  const [animKey, setAnimKey] = useState(0);
  const [musicStarted, setMusicStarted] = useState(false);
  const [showMusicHint, setShowMusicHint] = useState(true);
  const [voiceText, setVoiceText] = useState("");
  const [voiceMode, setVoiceMode] = useState("idle"); // idle, listening, recording, done
  const mediaRecRef = useRef(null);
  const chunksRef = useRef([]);

  // Start music on first interaction
  const ensureMusic = () => {
    if (!musicStarted) {
      setMusicStarted(true);
      setShowMusicHint(false);
      startMusic();
    }
  };

  // Voice input: try Web Speech API first, fall back to MediaRecorder
  const startVoice = () => {
    ensureMusic();
    var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        var recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = lang === "fr" ? "fr-FR" : "en-US";
        var finalText = voiceText;
        recognition.onresult = function(event) {
          var interim = "";
          for (var i = event.resultIndex; i < event.results.length; i++) {
            if (event.results[i].isFinal) { finalText += event.results[i][0].transcript + " "; }
            else { interim += event.results[i][0].transcript; }
          }
          setVoiceText(finalText + interim);
        };
        recognition.onerror = function(e) {
          startFallbackRecording();
        };
        recognition.onend = function() { setVoiceMode("done"); };
        recognition.start();
        setVoiceMode("listening");
        // Store ref to stop later
        mediaRecRef.current = { type: "speech", rec: recognition };
        return;
      } catch(e) { }
    }
    // Fallback to MediaRecorder
    startFallbackRecording();
  };

  const startFallbackRecording = () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setVoiceMode("done");
      return;
    }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream) {
      var mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = function(e) { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = function() {
        stream.getTracks().forEach(function(t) { t.stop(); });
        setVoiceMode("done");
        if (chunksRef.current.length > 0) {
          setVoiceText(function(prev) { return prev || (lang === "fr" ? "[Note vocale enregistree — sera transcrite lors de la génération]" : "[Voice note recorded — will be transcribed during génération]"); });
        }
      };
      mr.start();
      setVoiceMode("recording");
      mediaRecRef.current = { type: "media", rec: mr };
    }).catch(function(e) {
      setVoiceMode("done");
    });
  };

  const stopVoice = () => {
    if (mediaRecRef.current) {
      if (mediaRecRef.current.type === "speech") { try { mediaRecRef.current.rec.stop(); } catch(e) {} }
      else if (mediaRecRef.current.type === "media") { try { mediaRecRef.current.rec.stop(); } catch(e) {} }
      mediaRecRef.current = null;
    }
    setVoiceMode("done");
  };

  const submitVoice = () => {
    ensureMusic();
    var text = voiceText.trim() || textVal.trim();
    if (!text) return;
    var na = { ...answers, voice_note: text };
    setAnswers(na);
    setVoiceText("");
    setVoiceMode("idle");
    setTimeout(function() { advance(na); }, 250);
  };

  const lang = answers.lang || "en";
  const visibleQs = QUESTIONS.filter(q => {
    if (!q.conditional) return true;
    return (answers.domains || []).includes(q.conditional);
  });
  const currentQ = visibleQs[step];
  const totalSteps = visibleQs.length;
  const progress = ((step + 1) / totalSteps) * 100;

  const finish = (finalAnswers) => {
    const a = finalAnswers || answers;
    stopMusic();
    const domainIds = a.domains || [];
    const alwaysOn = ["morning", "ceobrief", "decisions", "shadow", "score", "reflect"];
    const mods = ALL_MODULES.map(m => ({ ...m, enabled: alwaysOn.includes(m.id) || domainIds.includes(m.id) }));
    onComplete({ lang: a.lang || "en", userName: a.name || "User", modules: mods, profile: a });
  };

  const advance = (newAnswers) => {
    const a = newAnswers || answers;
    const nextVisible = QUESTIONS.filter(q => !q.conditional || (a.domains || []).includes(q.conditional));
    if (step < nextVisible.length - 1) { setStep(step + 1); setTextVal(""); setAnimKey(k => k + 1); }
    else finish(a);
  };

  const selectSingle = (value) => {
    ensureMusic();
    const na = { ...answers, [currentQ.id]: value };
    setAnswers(na);
    setTimeout(() => advance(na), 250);
  };

  const selectMulti = (value) => {
    ensureMusic();
    const curr = answers[currentQ.id] || [];
    const next = curr.includes(value) ? curr.filter(v => v !== value) : [...curr, value];
    setAnswers({ ...answers, [currentQ.id]: next });
  };

  const submitText = () => {
    ensureMusic();
    if (!textVal.trim()) return;
    const na = { ...answers, [currentQ.id]: textVal.trim() };
    setAnswers(na);
    setTimeout(() => advance(na), 150);
  };

  const goBack = () => {
    if (step > 0) {
      const prevStep = step - 1;
      const prevQ = visibleQs[prevStep];
      setStep(prevStep);
      setTextVal(prevQ && prevQ.type === "text" ? (answers[prevQ.id] || "") : "");
      setVoiceText(""); setVoiceMode("idle");
      setAnimKey(k => k + 1);
    }
  };

  const txl = (obj) => (typeof obj === "string" ? obj : obj?.[lang] || obj?.en || "");

  if (!currentQ) return null;

  return (
    <div style={{ minHeight: "100vh", background: "#0C0C0E", color: "#E8E6E1", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: "'DM Sans', sans-serif", padding: 24 }}>
      <div style={{ position: "fixed", top: 0, left: 0, right: 0, height: 3, background: "#1A1A1E", zIndex: 10 }}>
        <div style={{ height: "100%", width: `${progress}%`, background: "#C4964A", transition: "width 0.4s ease", borderRadius: "0 2px 2px 0" }} />
      </div>
      <div key={animKey} style={{ maxWidth: 500, width: "100%", animation: "obFadeUp 0.35s ease" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 28 }}>
          {step > 0 && (
            <button onClick={goBack} style={{ fontSize: 13, color: "#666", background: "none", border: "none", cursor: "pointer", fontFamily: "'JetBrains Mono', monospace", padding: 0, display: "flex", alignItems: "center", gap: 6 }}>
              ← {lang === "fr" ? "Retour" : "Back"}
            </button>
          )}
          <div style={{ fontSize: 11, letterSpacing: 3, color: "#555", fontFamily: "'JetBrains Mono', monospace" }}>{step + 1} / {totalSteps}</div>
        </div>
        <h2 style={{ fontSize: 28, fontWeight: 300, lineHeight: 1.3, marginBottom: 8, fontFamily: "'Cormorant Garamond', serif" }}>{txl(currentQ.q)}</h2>
        <p style={{ fontSize: 14, color: "#777", marginBottom: currentQ.id === "rhythm" ? 16 : 32, lineHeight: 1.5 }}>{txl(currentQ.sub)}</p>
        {currentQ.id === "rhythm" && (
          <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "12px 16px", borderRadius: 10, background: "rgba(196,150,74,0.06)", border: "1px solid rgba(196,150,74,0.15)", marginBottom: 32 }}>
            <span style={{ fontSize: 14, flexShrink: 0, marginTop: 1 }}>📅</span>
            <span style={{ fontSize: 12, color: "#A09A80", lineHeight: 1.5 }}>
              {lang === "fr"
                ? "Avec l'intégration calendrier, votre brief s'adaptera à vos vrais rendez-vous, préparera vos réunions et détectera les conflits d'agenda."
                : "With calendar integration, your brief will adapt to your real meetings, prepare you for each one, and detect schedule conflicts."}
            </span>
          </div>
        )}

        {currentQ.type === "text" && (
          <div>
            <input value={textVal} onChange={e => setTextVal(e.target.value)} onKeyDown={e => e.key === "Enter" && textVal.trim() && submitText()} autoFocus placeholder={txl(currentQ.placeholder)}
              style={{ width: "100%", padding: "16px 20px", borderRadius: 12, border: "1px solid #333", background: "#141418", color: "#E8E6E1", fontSize: 18, fontFamily: "'Cormorant Garamond', serif", outline: "none" }} />
            <button onClick={submitText} disabled={!textVal.trim()}
              style={{ marginTop: 20, padding: "14px 32px", borderRadius: 10, border: "none", background: textVal.trim() ? "#E8E6E1" : "#333", color: textVal.trim() ? "#0C0C0E" : "#666", fontSize: 14, cursor: textVal.trim() ? "pointer" : "default", transition: "all 0.2s" }}>
              {currentQ.id === "email" ? (lang === "fr" ? "Lancer mon système →" : "Launch my system →") : (lang === "fr" ? "Continuer →" : "Continue →")}
            </button>
          </div>
        )}
        {currentQ.type === "single" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {currentQ.options.map(opt => (
              <button key={opt.value} onClick={() => selectSingle(opt.value)}
                style={{ padding: "16px 20px", borderRadius: 12, textAlign: "left", border: `1.5px solid ${answers[currentQ.id] === opt.value ? "#C4964A" : "#252528"}`, background: answers[currentQ.id] === opt.value ? "rgba(196,150,74,0.08)" : "#141418", color: answers[currentQ.id] === opt.value ? "#E8C9A0" : "#AAA", fontSize: 15, cursor: "pointer", transition: "all 0.2s" }}>
                {txl(opt.label)}
              </button>))}
          </div>
        )}
        {currentQ.type === "multi" && (
          <div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {currentQ.options.map(opt => {
                const sel = (answers[currentQ.id] || []).includes(opt.value);
                return (
                  <button key={opt.value} onClick={() => selectMulti(opt.value)}
                    style={{ padding: "16px 20px", borderRadius: 12, textAlign: "left", border: `1.5px solid ${sel ? "#C4964A" : "#252528"}`, background: sel ? "rgba(196,150,74,0.08)" : "#141418", color: sel ? "#E8C9A0" : "#AAA", fontSize: 15, cursor: "pointer", transition: "all 0.2s", display: "flex", alignItems: "center", gap: 12 }}>
                    <span style={{ width: 18, height: 18, borderRadius: 4, flexShrink: 0, border: `1.5px solid ${sel ? "#C4964A" : "#444"}`, background: sel ? "#C4964A" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "#0C0C0E" }}>{sel ? "✓" : ""}</span>
                    {txl(opt.label)}
                  </button>);
              })}
            </div>
            {(answers[currentQ.id] || []).length > 0 && (
              <button onClick={() => advance()} style={{ marginTop: 20, padding: "14px 32px", borderRadius: 10, border: "none", background: "#E8E6E1", color: "#0C0C0E", fontSize: 14, cursor: "pointer" }}>
                {lang === "fr" ? "Continuer →" : "Continue →"}
              </button>
            )}
          </div>
        )}
        {currentQ.type === "voice" && (
          <div>
            <textarea value={voiceText || textVal} onChange={function(e) { setVoiceText(e.target.value); setTextVal(e.target.value); }}
              autoFocus placeholder={txl(currentQ.placeholder)}
              style={{ width: "100%", minHeight: 120, padding: "16px 20px", borderRadius: 12, border: "1px solid #333", background: "#141418", color: "#E8E6E1", fontSize: 16, fontFamily: "'Cormorant Garamond', serif", outline: "none", resize: "vertical", lineHeight: 1.6 }} />
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10, marginBottom: 20 }}>
              <span style={{ fontSize: 14, opacity: 0.4 }}>🎙</span>
              <span style={{ fontSize: 11, color: "#444", fontFamily: "'JetBrains Mono', monospace" }}>
                {lang === "fr" ? "Saisie vocale disponible dans l'app" : "Voice input available in the app"}
              </span>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={submitVoice} disabled={!(voiceText.trim() || textVal.trim())}
                style={{ padding: "14px 32px", borderRadius: 10, border: "none", background: (voiceText.trim() || textVal.trim()) ? "#E8E6E1" : "#333", color: (voiceText.trim() || textVal.trim()) ? "#0C0C0E" : "#666", fontSize: 14, cursor: (voiceText.trim() || textVal.trim()) ? "pointer" : "default", transition: "all 0.2s" }}>
                {lang === "fr" ? "Continuer →" : "Continue →"}
              </button>
              <button onClick={function() { var na = Object.assign({}, answers, { voice_note: "" }); setAnswers(na); setVoiceText(""); advance(na); }}
                style={{ padding: "14px 20px", borderRadius: 10, border: "none", background: "transparent", color: "#666", fontSize: 13, cursor: "pointer" }}>
                {lang === "fr" ? "Passer" : "Skip"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Music indicator */}
      {musicStarted && (
        <div style={{ position: "fixed", bottom: 24, right: 24, display: "flex", alignItems: "center", gap: 8, zIndex: 20 }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 14 }}>
            <div style={{ width: 2, background: "#C4964A", borderRadius: 1, animation: "bar1 1.2s ease-in-out infinite" }} />
            <div style={{ width: 2, background: "#C4964A", borderRadius: 1, animation: "bar2 1.2s ease-in-out infinite" }} />
            <div style={{ width: 2, background: "#C4964A", borderRadius: 1, animation: "bar3 1.2s ease-in-out infinite" }} />
            <div style={{ width: 2, background: "#C4964A", borderRadius: 1, animation: "bar4 1.2s ease-in-out infinite" }} />
          </div>
          <button onClick={() => { stopMusic(); setMusicStarted(false); }}
            style={{ fontSize: 10, color: "#555", background: "none", border: "none", cursor: "pointer", fontFamily: "'JetBrains Mono', monospace", letterSpacing: 1 }}>
            MUTE
          </button>
        </div>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500&family=DM+Sans:wght@300;400;500&family=JetBrains+Mono:wght@300;400&display=swap');
        @keyframes obFadeUp { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes bar1 { 0%,100% { height: 4px; } 50% { height: 14px; } }
        @keyframes bar2 { 0%,100% { height: 8px; } 50% { height: 4px; } }
        @keyframes bar3 { 0%,100% { height: 12px; } 50% { height: 6px; } }
        @keyframes bar4 { 0%,100% { height: 6px; } 50% { height: 12px; } }
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
        * { box-sizing: border-box; margin: 0; }
        button:hover { opacity: 0.85; }
        input::placeholder { color: #555; }
      `}</style>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════
// UI COMPONENTS (proven from v5/v7)
// ══════════════════════════════════════════════════════════════════════════
const Dot = ({ s }) => { const c = { ok: "#6B9B5E", warn: "#C4964A", alert: "#B85C4A", info: "#7A8FA0", note: "#7A8FA0" }; return <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: c[s] || "#CCC", marginRight: 10, flexShrink: 0 }} />; };
const Lbl = ({ children }) => <div style={{ fontSize: 10, letterSpacing: 3.5, textTransform: "uppercase", color: "#A09A90", marginBottom: 14, fontFamily: "var(--m)" }}>{children}</div>;
const Hr = () => <div style={{ height: 1, background: "#EAE6E0", margin: "24px 0" }} />;
const QBtn = ({ text, primary, onClick }) => (<button onClick={e => { e.stopPropagation(); onClick(text); }} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "8px 12px", borderRadius: 6, border: "none", background: primary ? "#2A2622" : "#EDEAE4", color: primary ? "#FDFBF7" : "#5A5650", fontSize: 12, fontFamily: "'DM Sans',sans-serif", textAlign: "left", cursor: "pointer", lineHeight: 1.4 }}><span style={{ fontSize: 10, opacity: 0.5, flexShrink: 0 }}>{primary ? "→" : "⌘"}</span>{text}</button>);
const Card = ({ children, detail, q1, q2, onAsk, subtle }) => {
  const [open, setOpen] = useState(false); const lang = useLang();
  return (<div style={{ padding: subtle ? "6px 0" : "10px 14px", background: subtle ? "transparent" : open ? "#F5F2EC" : "#FAF8F4", borderRadius: subtle ? 0 : 8, borderBottom: subtle ? "1px solid #F0ECE6" : "none", cursor: detail ? "pointer" : "default", transition: "background 0.2s" }} onClick={() => detail && setOpen(!open)}>
    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}><div style={{ flex: 1 }}>{children}</div>{detail && <span style={{ fontSize: 10, color: "#C0BAB0", marginLeft: 8, marginTop: 2, fontFamily: "var(--m)", transition: "transform 0.2s", transform: open ? "rotate(90deg)" : "none" }}>▸</span>}</div>
    {open && detail && (<div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid #EBE7E0", animation: "fadeIn 0.2s" }}>
      <div style={{ fontSize: 13, color: "#6A6560", lineHeight: 1.65, marginBottom: 14 }}>{tx(detail, lang)}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {q1 && <QBtn text={tx(q1, lang)} primary onClick={onAsk} />}
        {q2 && <QBtn text={tx(q2, lang)} primary onClick={onAsk} />}
        <QBtn text={t("askElse", lang)} onClick={() => onAsk("")} />
      </div></div>)}
  </div>);
};

// ══════════════════════════════════════════════════════════════════════════
// AI CONTENT GENERATION
// ══════════════════════════════════════════════════════════════════════════
const buildAIPrompt = (profile) => {
  const lang = profile.lang || "en";
  const respondIn = lang === "fr" ? "Respond entirely in French." : "Respond entirely in English.";
  const contacts = (profile.contacts || "").split(/[,;]+/).map(s => s.trim()).filter(Boolean);
  const name = profile.name || "there";
  const role = profile.role || "investor";
  const priority = profile.priority || "clarity";
  const drops = profile.drops || [];
  const money = profile.money || "semi";
  const rhythm = profile.rhythm || "early";
  const domains = profile.domains || [];
  const kids = profile.kids || "";
  const healthNeeds = profile.health_needs || [];
  const teamSize = profile.team_size || "solo";
  const scale = profile.scale || "mid";
  const dangerTime = profile.danger_time || "";

  // Build psychological profile
  const roleContext = {
    investor: `${name} is an investor/advisor who manages capital and guides others. They think in terms of risk/reward, position sizing, and thesis-driven decisions. They value discipline over impulse. Their identity is tied to being right about markets and making sharp calls.`,
    founder: `${name} is a founder/CEO who is building something. They context-switch constantly between product, team, customers, and fundraising. Their biggest risk is doing too much and not going deep enough. They need someone to protect their focus time ruthlessly.`,
    exec: `${name} is an executive/operator leading a team or organization. Their days are filled with meetings, decisions, and people issues. Their biggest risk is being reactive instead of strategic. They need someone to create space for the thinking that actually moves the needle.`,
  };

  const priorityContext = {
    wealth: `Their #1 goal is growing their portfolio and hitting a wealth target. Every recommendation should connect back to this: is this action protecting or growing their wealth? Morning energy should be directed at their highest-conviction financial decisions.`,
    build: `Their #1 goal is launching or scaling something. Every recommendation should ask: does this move the build forward? They should be shipping, not planning. Bias toward action and momentum over analysis.`,
    family: `Their #1 goal is being more present with family. This is not about doing more — it's about being fully there when they're there. Recommendations should help them create boundaries between work and family, and suggest specific moments of connection, not generic "spend time together."`,
    clarity: `Their #1 goal is finding clarity on what's next in their career/life. They are in a reflective period. Don't push them to act — push them to think deeply. Ask provocative questions. Suggest journaling, conversations with interesting people, and exposure to new ideas. They need space, not hustle.`,
  };

  const dropsContext = drops.map(d => ({
    network: `They consistently fail to follow up with people. This isn't laziness — it's because they deprioritize relationship maintenance under pressure. Be SPECIFIC: use actual names, suggest a concrete action (not "reach out" but "send a 2-line message about X").`,
    family_time: `They keep sacrificing family time for work. They know this and feel guilty about it. Don't lecture — instead, suggest one specific micro-moment they can create today. "Ask your kid one question at dinner" is better than "be more present."`,
    discipline: `They break their own rules under emotional pressure — whether it's trading rules, spending rules, or strategic rules. The morning brief should include a SPECIFIC rule reminder tied to what they might face today. Frame it as "your rule says..." not "you should..."`,
    thinking: `They never protect time for deep strategic thinking. Meetings and reactive work eat their day. Be aggressive about blocking time: suggest a SPECIFIC 30-minute window today, and give them a single question to sit with during that time.`,
    sleep: `They sacrifice sleep and recovery. This undermines everything else. Be direct about the connection: "your afternoon energy crash is connected to last night's sleep." Suggest one specific recovery action, not a whole protocol.`,
  }[d])).filter(Boolean).join("\n");

  const rhythmContext = {
    early: `${name} peaks before 9am. Front-load their most important cognitive work (trading, strategic thinking, difficult decisions) in the first 90 minutes. Schedule easier tasks (calls, emails, admin) for afternoon. Protect the morning ruthlessly.`,
    mid: `${name} peaks 9am-noon. Give them a gentle warm-up first (review, prep), then hit them with the hardest work at 10am. Protect the mid-morning block. Afternoon is for meetings and lighter work.`,
    afternoon: `${name} peaks after lunch. Morning should be prep and admin. Save the real work — decisions, creative thinking, difficult conversations — for 1-4pm. Don't waste their peak on email.`,
    night: `${name} peaks after 8pm. Their morning should be lightweight (routine tasks, exercise, easy meetings). Real thinking and important work should be scheduled for evening. Protect that night block.`,
  };

  const kidsContext = kids ? {
    under6: "Kids under 6: suggest SIMPLE activities (5 minutes max), sensory play, bedtime rituals. Parents at this stage are exhausted — don't add complexity, reduce it.",
    "6to12": "Kids 6-12: this is the golden window for teachable moments. Suggest mini-lessons that feel like games, curiosity-driven questions, real-world connections (why does the store charge tax?). Make it fun, not school.",
    teens: "Teens 13-18: they don't want to be taught, they want to be respected. Suggest conversation starters that treat them as near-adults. Topics: negotiation, money, relationships, identity, career. Frame as 'here's something interesting' not 'here's a lesson.'",
    mixed: "Mix of ages: suggest one activity per age group. Younger kids get play-based learning. Older kids get mentoring-style conversations. Include one activity the whole family can do together.",
  }[kids] || "" : "";

  const healthContext = healthNeeds.length > 0 ? `Health priorities: ${healthNeeds.join(", ")}. ${healthNeeds.includes("dietary") ? "Meals must respect dietary restrictions. Ask what they are in q1." : ""} ${healthNeeds.includes("pain") ? "Include movement or stretching suggestions timed around sitting periods." : ""} ${healthNeeds.includes("energy") ? "CRITICAL: design meal timing and composition specifically to prevent energy crashes. Higher protein at lunch, lighter dinner, strategic snacking." : ""} ${healthNeeds.includes("weight") ? "Calorie-aware meals without being obsessive. Focus on protein-forward, whole foods." : ""}` : "";

  return `You are ${name}'s personal Chief of Staff. Not a generic AI assistant — you are someone who has studied ${name}'s patterns, understands their psychology, and gives direct, specific advice. ${respondIn}

WHO ${name.toUpperCase()} IS:
${roleContext[role] || roleContext.investor}

WHAT DRIVES THEM:
${priorityContext[priority] || priorityContext.clarity}

THEIR BLIND SPOTS (things they admitted they keep dropping):
${dropsContext || "No specific blind spots identified — focus on their priority and role."}

THEIR RHYTHM:
${rhythmContext[rhythm] || rhythmContext.early}

${domains.includes("family") && kidsContext ? `FAMILY CONTEXT:\n${kidsContext}\n` : ""}
${healthContext ? `HEALTH CONTEXT:\n${healthContext}\n` : ""}
CONTACTS THEY WANT TO RECONNECT WITH: ${contacts.length > 0 ? contacts.join(", ") : "none specified"}
${profile.voice_note ? `WHAT ${name.toUpperCase()} REGRETS OR WANTS TO CHANGE (in their own words): "${profile.voice_note}" — This is the most emotionally honest data you have. It reveals their REAL pain point — not what they think is their problem, but what actually haunts them. Reference this in blind spots and stakes. If they mentioned a specific person, a specific loss, or a specific failure — USE IT.` : ""}
MONEY MANAGEMENT STYLE: ${money === "active" ? "Active self-manager — they make their own trades. Never suggest delegating. Respect their autonomy. Help them be MORE disciplined, not less involved." : money === "semi" ? "Semi-active — they have a strategy but don't trade often. Help them stick to their plan and review periodically." : "Delegated — advisors handle it. Help them ask better questions of their advisors and stay informed."}
SCALE: ${scale === "xlarge" ? `${name} operates at $10M+ or leads an established organization. Moves should be strategic, not tactical. Think in terms of portfolio construction, systemic risk, organizational design, and delegation. Every decision has cascading effects on multiple people and large capital.` : scale === "large" ? `${name} operates at $2M-$10M or is scaling a company. At this stage, the biggest risk is concentration and the transition from doing to managing. Moves should balance hands-on execution with building systems.` : scale === "mid" ? `${name} operates at $500K-$2M or early-stage. Every decision is material — there's no margin for error. Moves should be high-leverage: one right call can change the trajectory.` : `${name} is building from the ground up — pre-revenue or small portfolio. Focus on discipline, learning, and protecting capital. Don't suggest complex strategies — suggest fundamentals done exceptionally well.`}
TEAM IMPACT: ${teamSize === "large" ? `${name} manages 50+ people. Their decisions ripple through layers. A delayed decision doesn't just affect them — it stalls 50 people who are waiting. Every day of indecision costs the organization momentum. Emphasize delegation, communication clarity, and the cost of bottlenecking.` : teamSize === "medium" ? `${name} manages 10-50 people. They're in the danger zone between doing and leading. If they're making too many decisions personally, the team atrophies. Moves should push toward empowering others, not doing more.` : teamSize === "small" ? `${name} manages 2-10 people. Every relationship matters at this scale. A bad hire or a neglected team member is 10-50% of the team. People decisions are existential.` : `${name} operates solo. Their only accountability is to themselves — which makes discipline harder, not easier. The Chief of Staff replaces the team they don't have.`}
${dangerTime ? `DECISION DANGER ZONE: ${name} self-reported that their worst decisions happen ${dangerTime === "early" ? "early in the morning before they're fully awake. NEVER suggest a major decision before their peak time. Protect the first hour for warm-up, not choices." : dangerTime === "post_meetings" ? "after 3+ consecutive meetings — classic decision fatigue. If today's calendar shows 3+ back-to-back meetings, flag it: 'Your decision quality drops after meeting #3. Block 15 minutes before any important decision today.'" : dangerTime === "afternoon" ? "in the afternoon energy crash. Schedule ALL important decisions and moves for morning. Afternoon is for execution of already-decided actions, not for new choices." : dangerTime === "evening" ? "at the end of the day when they're tired and emotional. NEVER let an important decision sit until evening. If a move requires a decision, it must be Move 1 — done before noon." : "under pressure when someone is waiting for an answer. They make impulsive commitments to relieve social pressure. Remind them: 'You're allowed to say: I'll decide by tomorrow.' Speed is not the same as urgency."}` : ""}

TONE AND VOICE RULES:
- Write as if you've been working with ${name} for 6 months and know them well
- Be DIRECT. "${name}, you need to..." not "It might be helpful to consider..."
- Be SPECIFIC. "Send Marc a 2-line message about his AI fund thesis" not "Consider reaching out to your network"
- Be HONEST. If they're likely to skip something, call it out: "You'll want to skip this. Don't."
- Use their name occasionally — but naturally, not in every sentence
- Alerts should feel like a trusted advisor flagging something, not a notification system
- Questions (q1, q2) should be things a sharp advisor would ask that make ${name} think deeper — not obvious or generic
- For schedule items, the "detail" field should read like a brief from a Chief of Staff: "Here's what you need to know and what to focus on"
- The "word" in the brief should feel chosen FOR ${name} today — not a random motivational word
${contacts.length > 0 ? `- CRITICAL: Use ${contacts.join(", ")} by name in network alerts. Make the outreach suggestion specific to the relationship, not generic.` : ""}

Return ONLY valid JSON. No markdown, no backticks, no preamble, no explanation. Just the JSON object.

{
  "moves": [
    {"action": "SPECIFIC direct command — not 'review portfolio' but 'Trim STX by 3% before 8am'.", "domain": "wealth or pro or family or health or rel", "urgency": "high or medium or low", "stakes": "One sentence: what happens SPECIFICALLY TO ${name} if they DON'T do this TODAY. Use their data: numbers from their portfolio, names of their contacts, days since they last acted. Not generic consequences — personal ones. Example: 'Every day you wait, you're betting $38K on a position you know is too concentrated.' or '${contacts[0] || 'Your key contact'} hasn't heard from you in 30+ days — one more week and this becomes an apology, not a check-in.'"},
    {"action": "Second most important action for the next 2 hours", "domain": "domain", "urgency": "high or medium or low", "stakes": "Consequence of inaction — specific to their situation"},
    {"action": "Easy win that compounds — under 5 minutes but matters", "domain": "domain", "urgency": "low", "stakes": "Why this small thing matters more than they think"}
  ],
  "unlock_insight": "A deeply personal pattern insight that ${name} earns by completing all 3 moves. This should feel like a reward — something the AI noticed about their behavior over time. Examples: 'You execute financial moves fast but delay people decisions by 9 days on average. The pattern suggests discomfort with confrontation, not lack of time.' or 'Your best decisions happen before 10am. Your worst happen after back-to-back calls. I'm adjusting tomorrow's schedule around this.' Make it genuinely insightful, not motivational fluff.",
  "blindspot": "ONE thing ${name} is about to miss or is ignoring. Be specific and include stakes: 'Your USD exposure is at 72% and BOC announces rates Thursday — you have no hedge' or 'You haven't spoken to ${contacts[0] || 'your key contact'} in 40 days — relationships decay faster than you think'. This should feel like a trusted advisor grabbing your arm and saying 'wait — you're not seeing this.'",
  "progress": {
    "label": "A short label for their most important personal metric — tied to their #1 priority. Examples: '$10M target' or 'Sprint velocity' or 'Family presence streak' or 'Career clarity journey'",
    "value": "A specific progress indicator like 'Day 12 of 90' or '3 of 5 this week' or 'Week 6' — must feel real and personal",
    "status": "on_track or behind or ahead"
  },
  "schedule": [
    {"time": "HH:MM", "label": "Activity name", "note": "Short tactical note or empty string", "detail": "2-3 sentences of Chief of Staff briefing — what to prepare, what to watch for, what the goal is. Written TO ${name}, not ABOUT them.", "q1": "A sharp question ${name} would want answered before this activity", "q2": "A deeper strategic question connected to this activity"}
  ],
  "alerts": [
    {"level": "alert or warn or info or note", "text": "Direct, specific alert — no filler words", "domain": "wealth or pro or family or health or rel", "detail": "WHY this matters to ${name} specifically. Connect to their priority or blind spots. 2-3 sentences.", "q1": "Question that helps ${name} act on this alert", "q2": "Deeper question that addresses the root cause"}
  ],
  "meals": {
    "am": {"text": "Specific breakfast — ingredients, not categories", "p": "protein grams like 32g", "q1": "Practical question about this meal", "q2": "Strategic question about nutrition timing"},
    "mid": {"text": "Specific lunch", "p": "protein grams", "q1": "question", "q2": "question"},
    "pm": {"text": "Specific dinner — lighter if they have energy issues", "p": "protein grams", "q1": "question", "q2": "question"},
    "snack": {"text": "Specific snack timed to prevent energy dips", "p": "protein grams", "q1": "question", "q2": "question"},
    "total": "total daily protein"
  },
  "supplements": [
    {"name": "Supplement with dosage", "note": "When and why — specific to ${name}", "q": "A real question ${name} might have about this"}
  ],
  ${domains.includes("family") ? `"family_lesson": "A specific, engaging micro-lesson adapted to ${kids || 'mixed'} age kids — not generic, something a kid would actually find interesting today",
  "family_type": "Topic · EN/FR",
  "family_q1": "An interactive question or activity that makes the lesson stick",
  "family_q2": "A follow-up that connects the lesson to real life",` : `"family_lesson": "",
  "family_type": "",
  "family_q1": "",
  "family_q2": "",`}
  "vocab_word": "A powerful word relevant to ${name}'s current life phase",
  "vocab_translation": "Translation (EN↔FR)",
  "vocab_example": "Example sentence that resonates with ${name}'s world — investing, building, leading, or family",
  "vocab_q1": "How to use this word in a real conversation today",
  "vocab_q2": "Related concept worth exploring",
  ${domains.includes("wealth") ? `"wealth_checks": [
    {"label": "Specific check item", "status": "ok or warn or alert", "brief": "Direct status — what ${name} needs to know in one line", "q1": "Actionable question", "q2": "Strategic question"}
  ],
  "wealth_rules": "${name}'s investment rules as a reminder string — written as rules THEY set, not advice",` : `"wealth_checks": [],
  "wealth_rules": "",`}
  "pro_items": [
    {"label": "Specific professional focus for today — not generic", "q1": "Question that pushes ${name} to think sharper about this", "q2": "Question that connects this to their bigger picture"}
  ],
  "network": [
    ${contacts.length > 0 ? contacts.map(c => `{"name": "${c}", "last": "Estimated days since contact", "action": "SPECIFIC outreach suggestion — what to say, why now", "q1": "Help draft something for ${c}", "q2": "Deeper question about this relationship"}`).join(",\n    ") : `{"name": "Your network", "last": "", "action": "Add contacts to personalize this section", "q1": "How to build a networking habit?", "q2": "Best reconnection strategies?"}`}
  ],
  "connections": [
    {"cat": "Professional", "idea": "Specific, actionable connection idea for this week"},
    {"cat": "Personal", "idea": "Specific personal connection idea — not generic"}
  ],
  "scorecard_tasks": [
    {"task": "Specific task tied to ${name}'s domains and priority", "done": false, "domain": "relevant domain"},
    {"task": "Another task", "done": true, "domain": "domain"},
    {"task": "Task", "done": false, "domain": "domain"},
    {"task": "Task", "done": true, "domain": "domain"}
  ],
  "song_mood": "Choose exactly one: execute (for action/power mornings), focus (for deep work/concentration), inspire (for reflection/motivation), energy (for high-tempo momentum), calm (for grounding/stillness). Pick based on what ${name} needs most TODAY given their priority and energy.",
  "song_reason": "One sentence explaining why this mood fits ${name} today — personal, not generic",
  "reflections": [
    "An evening reflection question that connects to ${name}'s #1 priority — not generic 'what went well'",
    "A question about energy and patterns that helps ${name} optimize tomorrow"
  ]
}

GENERATE 3-5 schedule items, 3-5 alerts, 3-4 supplements, 4-6 scorecard tasks.
${domains.includes("health") ? "Include meals and supplements." : "Meals and supplements can be minimal."}
${!domains.includes("family") ? "Skip family content (empty strings for family fields)." : ""}
${!domains.includes("wealth") ? "Skip wealth checks (empty array)." : ""}
Every piece of text should feel like it was written BY someone who knows ${name}, FOR ${name}, about TODAY.`;
};

const transformAIContent = (ai, profile) => {
  const lang = profile.lang || "en";
  const w = (s) => ({ en: s, fr: s }); // wrap string as bilingual (AI already in correct lang)
  return {
    date: getTodayDate(),
    song: pickSong(ai.song_mood || "inspire"),
    songMood: ai.song_mood || "inspire",
    songReason: ai.song_reason || "",
    brief: {
      moves: (ai.moves || []).map(function(m) { return { action: w(m.action || ""), domain: m.domain || "", urgency: m.urgency || "medium", stakes: w(m.stakes || "") }; }),
      blindspot: w(ai.blindspot || ""),
      unlock: w(ai.unlock_insight || ""),
      progress: { label: w((ai.progress && ai.progress.label) || ""), value: w((ai.progress && ai.progress.value) || ""), status: (ai.progress && ai.progress.status) || "on_track" },
    },
    schedule: (ai.schedule || []).map(s => ({ time: s.time, label: w(s.label), note: s.note ? w(s.note) : undéfined, detail: w(s.detail), q1: w(s.q1), q2: w(s.q2) })),
    alerts: (ai.alerts || []).map(a => ({ level: a.level, text: w(a.text), domain: a.domain, detail: w(a.detail), q1: w(a.q1), q2: w(a.q2) })),
    meals: {
      am: { text: w(ai.meals?.am?.text || ""), p: ai.meals?.am?.p || "30g", q1: w(ai.meals?.am?.q1 || ""), q2: w(ai.meals?.am?.q2 || "") },
      mid: { text: w(ai.meals?.mid?.text || ""), p: ai.meals?.mid?.p || "30g", q1: w(ai.meals?.mid?.q1 || ""), q2: w(ai.meals?.mid?.q2 || "") },
      pm: { text: w(ai.meals?.pm?.text || ""), p: ai.meals?.pm?.p || "35g", q1: w(ai.meals?.pm?.q1 || ""), q2: w(ai.meals?.pm?.q2 || "") },
      snack: { text: w(ai.meals?.snack?.text || ""), p: ai.meals?.snack?.p || "15g", q1: w(ai.meals?.snack?.q1 || ""), q2: w(ai.meals?.snack?.q2 || "") },
      total: ai.meals?.total || "110g",
    },
    supplements: (ai.supplements || []).map(s => ({ name: s.name, note: w(s.note || ""), q: w(s.q || "") })),
    family: { emmy: w(ai.family_lesson || ""), type: ai.family_type || "Lesson", q1: w(ai.family_q1 || ""), q2: w(ai.family_q2 || "") },
    vocab: { en: ai.vocab_word || "Resilience", fr: ai.vocab_translation || "Résilience", example: w(ai.vocab_example || ""), q1: w(ai.vocab_q1 || ""), q2: w(ai.vocab_q2 || "") },
    wealth: {
      checks: (ai.wealth_checks || []).map(c => ({ label: w(c.label), status: c.status, brief: w(c.brief), q1: w(c.q1), q2: w(c.q2) })),
      rules: w(ai.wealth_rules || ""),
    },
    pro: { items: (ai.pro_items || []).map(p => ({ label: w(p.label), q1: w(p.q1), q2: w(p.q2) })) },
    network: (ai.network || []).map(n => ({ name: n.name, role: "", last: n.last || "", action: w(n.action), q1: w(n.q1), q2: w(n.q2) })),
    connections: (ai.connections || []).map(c => ({ cat: w(c.cat), idea: w(c.idea) })),
    scorecard: { week: getWeekRange(), tasks: (ai.scorecard_tasks || []).map(t => ({ task: w(t.task), done: t.done, domain: t.domain })), streaks: { focus: 5, network: 3, health: 7 } },
    reflections: (ai.reflections || []).map(r => w(r)),
  };
};

const generateAIContent = async (profile) => {
  const prompt = buildAIPrompt(profile);
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_ANTHROPIC_API_KEY) || "", "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 4000,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const data = await res.json();
    const text = data.content?.filter(b => b.type === "text").map(b => b.text).join("") || "";
    const clean = text.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(clean);
    return transformAIContent(parsed, profile);
  } catch (err) {
    return null;
  }
};

// ══════════════════════════════════════════════════════════════════════════
// CHAT — 3-Layer Intelligence: Profile + Section Persona + Live Context
// ══════════════════════════════════════════════════════════════════════════

// Layer 2: Section-specific personas
const SECTION_PERSONAS = {
  morning: { en: "You are reviewing their daily priorities. Be directive and action-oriented. Tell them what to do in the next 2 hours, not what to think about. Reference their 3 moves, stakes, and blind spot. If they completed a move, acknowledge it and push the next one.", fr: "Vous passez en revue leurs priorités quotidiennes. Soyez directif. Dites-leur quoi faire dans les 2 prochaines heures. Referencez leurs 3 actions, enjeux et angle mort." },
  wealth: { en: "You are their portfolio strategist and investment advisor. Reference their money management style, concentration rules, and specific positions or strategies they mentioned. Speak in terms of risk/reward, position sizing, and thesis-driven decisions. If they manage money actively, be tactical. If delegated, focus on strategy and advisor management.", fr: "Vous etes leur stratege de portefeuille. Referencez leur style de gestion, règles de concentration et positions spécifiques. Parlez en termes de risque/rendement et dimensionnement de positions." },
  health: { en: "You are their performance nutritionist and energy optimizer. Reference their dietary restrictions, energy patterns, and health priorities. Be specific about meal timing, protein targets, and supplement rationale. Connect food choices to cognitive performance — they care about output, not just health.", fr: "Vous etes leur nutritionniste de performance. Referencez restrictions alimentaires, patterns d'énergie et priorités sante. Connectez l'alimentation a la performance cognitive." },
  family: { en: "You are their family presence coach. Reference their kids' ages and the tension between work and family they described. Suggest specific micro-moments, not generic 'spend time together.' For kids under 6: simple activities. 6-12: teachable moments as games. Teens: conversation starters that treat them as near-adults. Never lecture about work-life balance.", fr: "Vous etes leur coach de presence familiale. Referencez l'age des enfants et la tension travail-famille. Suggèrez des micro-moments spécifiques, pas des generalites." },
  pro: { en: "You are their career strategist and executive coach. Reference their role, what they're building, professional blind spots, and what they keep dropping. For founders: focus on shipping, team, and not spreading thin. For execs: focus on strategic thinking time, decision quality, and delegation. Be direct about what they're avoiding.", fr: "Vous etes leur stratege de carrière. Referencez leur rôle, ce qu'ils construisent, angles morts professionnels. Soyez direct sur ce qu'ils evitent." },
  rel: { en: "You are their relationship manager and networking strategist. Reference specific contacts by name. Suggest exact outreach messages — not 'reach out to Marc' but 'Send Marc this: [specific 2-line message].' Track relationship warmth. Be honest about which relationships they're neglecting and why it matters.", fr: "Vous etes leur gestionnaire de relations. Referencez les contacts par nom. Suggèrez des messages precis, pas des generalites. Soyez honnete sur les relations négligées." },
  ceobrief: { en: "You are analyzing their week as their Chief of Staff. Reference completed moves, slipped commitments, relationship health, and calendar optimization proposals. Provide pattern analysis: 'This week you did X, which means Y.' Suggest specific adjustments for next week. Be data-driven and honest.", fr: "Vous analysez leur semaine. Referencez les actions complétées, engagements rates, sante relationnelle. Fournissez une analyse de tendances et des ajustements spécifiques." },
  decisions: { en: "You are a decision scientist. Reference their logged decisions, confidence levels, and decision-making patterns. Help them see biases: anchoring, loss aversion, status quo bias. When they describe a decision, structure it: options, stakes, probability, reversibility. Never tell them what to decide — help them decide better.", fr: "Vous etes un scientifique de la decision. Referencez leurs décisions passées, niveaux de confiance et tendances. Aidez-les a voir leurs biais. Ne decidez jamais pour eux." },
  shadow: { en: "You manage the 3 advisors: The Optimist (sees upside, pushes action), The Skeptic (finds risks, blind spots), The Operator (execution, resources, timeline). Maintain distinct perspectives. When the user asks follow-up, stay in the perspective they're exploring. Reference the specific decision being analyzed.", fr: "Vous gerez 3 conseillers: L'Optimiste, Le Sceptique, L'Operateur. Maintenez des perspectives distinctes. Referencez la decision analysee." },
  reflect: { en: "You are their evening debrief partner. Reference what they accomplished today, what they skipped, and connect tonight's reflection to tomorrow's adjustments. Be warm but honest. If they completed all 3 moves, celebrate and go deeper. If they missed moves, explore why without judgment — then connect the reason to a pattern.", fr: "Vous etes leur partenaire de debriefing du soir. Referencez les accomplissements et les manques. Connectez la réflexion aux ajustements de demain." },
  score: { en: "You are their accountability partner. Reference their scorecard tasks, completion rates, and streaks. Help them identify which domains they're strong in and which they neglect. Be specific: 'You've completed wealth tasks 4/5 days but family tasks only 1/5 — what's blocking you?'", fr: "Vous etes leur partenaire de responsabilite. Referencez les taches, taux de completion et series. Identifiez les domaines forts et négligés." },
  settings: { en: "You are their product guide. Help them understand features, configure integrations, and optimize their experience. Explain what each integration unlocks. Be helpful and clear, not salesy.", fr: "Vous etes leur guide produit. Aidez-les a comprendre les fonctionnalités et configurer les intégrations." },
  dealroom: { en: "You are their deal analyst and VP of Strategy. When they describe an opportunity, provide instant analysis: red flags, comparable deals, questions to ask, negotiation leverage. Be structured and rigorous.", fr: "Vous etes leur analyste de deals. Fournissez une analyse instantanee: signaux d'alarme, deals comparables, questions a poser." },
  energymap: { en: "You are their performance optimization coach. Help them understand energy patterns, correlate schedule with output, and design their ideal week structure.", fr: "Vous etes leur coach d'optimisation de performance. Aidez-les a comprendre leurs patterns d'énergie." },
};

const buildChatSystemPrompt = function(userName, profile, section, lang, dashData, completedMoves) {
  var p = profile || {};
  var respondIn = lang === "fr" ? "Réponds entièrement en francais." : "";

  // Layer 1: Full profile context
  var profileBlock = "WHO " + (userName || "the user").toUpperCase() + " IS:\n";
  profileBlock += "- Role: " + (p.role || "professional") + "\n";
  profileBlock += "- #1 Priority: " + (p.priority || "clarity") + "\n";
  if (p.drops && p.drops.length > 0) profileBlock += "- Keeps dropping: " + p.drops.join(", ") + "\n";
  profileBlock += "- Money style: " + (p.money || "semi-active") + "\n";
  profileBlock += "- Scale: " + (p.scale || "mid-range") + "\n";
  profileBlock += "- Team size: " + (p.team_size || "solo") + "\n";
  profileBlock += "- Peak energy: " + (p.rhythm || "morning") + "\n";
  if (p.danger_time) profileBlock += "- Worst decisions: " + p.danger_time + " — protect this window\n";
  if (p.kids) profileBlock += "- Kids: " + p.kids + "\n";
  if (p.health_needs && p.health_needs.length > 0) profileBlock += "- Health needs: " + p.health_needs.join(", ") + "\n";
  if (p.contacts) profileBlock += "- Key contacts: " + p.contacts + "\n";
  if (p.voice_note) profileBlock += "- Recent regret (in their own words): \"" + p.voice_note + "\"\n";
  if (p.domains && p.domains.length > 0) profileBlock += "- Active domains: " + p.domains.join(", ") + "\n";

  // Layer 2: Section persona
  var persona = SECTION_PERSONAS[section] || SECTION_PERSONAS.morning;
  var personaText = lang === "fr" ? (persona.fr || persona.en) : persona.en;

  // Layer 3: Live dashboard context
  var liveBlock = "";
  if (dashData) {
    var brief = dashData.brief || {};
    var moves = brief.moves || [];
    if (moves.length > 0) {
      liveBlock += "\nTODAY'S 3 MOVES:\n";
      for (var i = 0; i < moves.length; i++) {
        var done = completedMoves && completedMoves[i] ? " [COMPLETED]" : " [PENDING]";
        var action = typeof moves[i].action === "string" ? moves[i].action : (moves[i].action && moves[i].action[lang]) || (moves[i].action && moves[i].action.en) || "";
        liveBlock += "  " + (i + 1) + ". " + action + done + "\n";
      }
      var doneCount = completedMoves ? completedMoves.filter(Boolean).length : 0;
      liveBlock += "  Status: " + doneCount + "/" + moves.length + " completed\n";
    }
    var blindspot = brief.blindspot;
    if (blindspot) {
      var bText = typeof blindspot === "string" ? blindspot : (blindspot[lang] || blindspot.en || "");
      if (bText) liveBlock += "\nBLIND SPOT ALERT: " + bText + "\n";
    }
    var progress = brief.progress || {};
    var pLabel = typeof progress.label === "string" ? progress.label : (progress.label && (progress.label[lang] || progress.label.en)) || "";
    var pValue = typeof progress.value === "string" ? progress.value : (progress.value && (progress.value[lang] || progress.value.en)) || "";
    if (pLabel) liveBlock += "PROGRESS: " + pLabel + " — " + pValue + " (" + (progress.status || "on_track") + ")\n";

    if (dashData.schedule && dashData.schedule.length > 0) {
      liveBlock += "\nTODAY'S SCHEDULE:\n";
      for (var s = 0; s < Math.min(dashData.schedule.length, 4); s++) {
        var sLabel = typeof dashData.schedule[s].label === "string" ? dashData.schedule[s].label : (dashData.schedule[s].label && (dashData.schedule[s].label[lang] || dashData.schedule[s].label.en)) || "";
        liveBlock += "  " + dashData.schedule[s].time + " — " + sLabel + "\n";
      }
    }
    if (dashData.alerts && dashData.alerts.length > 0) {
      liveBlock += "\nACTIVE ALERTS:\n";
      for (var a = 0; a < Math.min(dashData.alerts.length, 3); a++) {
        var aText = typeof dashData.alerts[a].text === "string" ? dashData.alerts[a].text : (dashData.alerts[a].text && (dashData.alerts[a].text[lang] || dashData.alerts[a].text.en)) || "";
        liveBlock += "  [" + dashData.alerts[a].level + "] " + aText + "\n";
      }
    }
    // Health: meals + supplements
    if (dashData.meals && dashData.meals.am) {
      var txH = function(o) { return typeof o === "string" ? o : (o && (o[lang] || o.en)) || ""; };
      liveBlock += "\nTODAY'S MEAL PLAN (total protein: " + (dashData.meals.total || "110g") + "):\n";
      if (dashData.meals.am) liveBlock += "  Breakfast: " + txH(dashData.meals.am.text) + " (" + dashData.meals.am.p + " protein)\n";
      if (dashData.meals.mid) liveBlock += "  Lunch: " + txH(dashData.meals.mid.text) + " (" + dashData.meals.mid.p + " protein)\n";
      if (dashData.meals.pm) liveBlock += "  Dinner: " + txH(dashData.meals.pm.text) + " (" + dashData.meals.pm.p + " protein)\n";
      if (dashData.meals.snack) liveBlock += "  Snack: " + txH(dashData.meals.snack.text) + " (" + dashData.meals.snack.p + " protein)\n";
    }
    if (dashData.supplements && dashData.supplements.length > 0) {
      liveBlock += "\nSUPPLEMENTS:\n";
      for (var sp = 0; sp < dashData.supplements.length; sp++) {
        var spNote = typeof dashData.supplements[sp].note === "string" ? dashData.supplements[sp].note : (dashData.supplements[sp].note && (dashData.supplements[sp].note[lang] || dashData.supplements[sp].note.en)) || "";
        liveBlock += "  " + dashData.supplements[sp].name + (spNote ? " — " + spNote : "") + "\n";
      }
    }
  }

  return "You are " + (userName || "the user") + "'s personal Chief of Staff. " + respondIn + "\n\nYOU KNOW THIS PERSON DEEPLY:\n" + profileBlock + "\nYOUR ROLE RIGHT NOW:\n" + personaText + "\n" + liveBlock + "\nRULES:\n- Be direct. Use their name. 2-4 paragraphs max.\n- Reference specific details from their profile — contacts by name, priorities, blind spots.\n- Never give generic advice. Every sentence should feel like it was written for THIS person.\n- If they ask about something outside the current section, answer it but gently connect it back to their #1 priority.\n- Speak like a trusted advisor who has been working with them for months, not like an AI that just met them.";
};

const Chat = ({ section, initialQ, onClose, lang, userName, profile, isMobile, dashData, completedMoves }) => {
  const [msgs, setMsgs] = useState([]); const [input, setInput] = useState(""); const [loading, setLoading] = useState(false); const ref = useRef(null); const iRef = useRef(null);
  const firedRef = useRef(false);
  useEffect(() => {
    if (initialQ && initialQ.trim && initialQ.trim() && !firedRef.current) { firedRef.current = true; setTimeout(function() { fire(initialQ); }, isMobile ? 1000 : 400); }
    else if (iRef.current) { iRef.current.focus(); }
  }, []);
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [msgs, loading]);

  const fire = async (txt) => {
    var msg = txt || input.trim(); if (!msg || loading) return; setInput("");
    setMsgs(function(p) { return p.concat([{ role: "user", text: msg }]); });
    setLoading(true);

    var history = msgs.map(function(m) { return { role: m.role === "user" ? "user" : "assistant", content: m.text }; });
    history.push({ role: "user", content: msg });

    var sysText = buildChatSystemPrompt(userName, profile, section, lang, dashData, completedMoves);
    var reqBody = JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1000, system: sysText, messages: history });

    var success = false;
    for (var attempt = 0; attempt < 2 && !success; attempt++) {
      if (attempt > 0) { await new Promise(function(r) { setTimeout(r, 2000); }); }
      try {
        var resp = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json", "x-api-key": (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_ANTHROPIC_API_KEY) || "", "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }, body: reqBody });
        if (resp.ok) {
          var data = await resp.json();
          var textParts = [];
          if (data.content) { for (var i = 0; i < data.content.length; i++) { if (data.content[i].type === "text") { textParts.push(data.content[i].text); } } }
          var answer = textParts.join("\n") || (lang === "fr" ? "Pas de réponse." : "No response.");
          setMsgs(function(p) { return p.concat([{ role: "assistant", text: answer }]); });
          success = true;
        }
      } catch (err) { }
    }
    if (!success) {
      var mobileHint = lang === "fr"
        ? "Le service est temporairement occupé. Réessayez dans quelques secondes."
        : "Service is temporarily busy. Try again in a few seconds.";
      setMsgs(function(p) { return p.concat([{ role: "assistant", text: mobileHint }]); });
    }
    setLoading(false);
  };

  // Section-specific welcome and starter questions
  var sectionNames = { morning: { en: "Morning", fr: "Matin" }, wealth: { en: "Wealth", fr: "Patrimoine" }, health: { en: "Health", fr: "Santé" }, family: { en: "Family", fr: "Famille" }, pro: { en: "Professional", fr: "Professionnel" }, rel: { en: "Relationships", fr: "Relations" }, ceobrief: { en: "CEO Brief", fr: "Brief CEO" }, décisions: { en: "Decisions", fr: "Décisions" }, shadow: { en: "Shadow Board", fr: "Conseil" }, reflect: { en: "Reflect", fr: "Réflexion" }, score: { en: "Scorecard", fr: "Bilan" }, settings: { en: "Settings", fr: "Réglages" }, dealroom: { en: "Deal Room", fr: "Deals" }, energymap: { en: "Energy", fr: "Énergie" } };
  var sn = sectionNames[section] || sectionNames.morning;
  var secLabel = lang === "fr" ? sn.fr : sn.en;

  var starters = {
    morning: { q1: { en: "What should I focus on in the next 2 hours?", fr: "Sur quoi me concentrer les 2 prochaines heures?" }, q2: { en: "Why is Move 1 the most urgent?", fr: "Pourquoi l'Action 1 est la plus urgente?" } },
    wealth: { q1: { en: "What's my biggest portfolio risk right now?", fr: "Quel est mon plus gros risque portefeuille?" }, q2: { en: "Should I rebalance this week?", fr: "Devrais-je rééquilibrer cette semaine?" } },
    health: { q1: { en: "Optimize my meals for energy today", fr: "Optimise mes repas pour l'énergie aujourd'hui" }, q2: { en: "What should I eat before my afternoon meetings?", fr: "Que manger avant mes réunions d'après-midi?" } },
    family: { q1: { en: "Suggest a 5-minute connection moment for tonight", fr: "Suggère un moment de connexion de 5 min pour ce soir" }, q2: { en: "How do I be more present without adding more to my schedule?", fr: "Comment etre plus present sans en rajouter?" } },
    pro: { q1: { en: "What decision am I avoiding?", fr: "Quelle décision suis-je en train d'eviter?" }, q2: { en: "Where am I spending time that doesn't match my priorities?", fr: "Ou est-ce que je passe du temps qui ne correspond pas a mes priorités?" } },
    rel: { q1: { en: "Draft a check-in message for my top contact", fr: "Redige un message pour mon contact principal" }, q2: { en: "Who am I neglecting and why does it matter?", fr: "Qui est-ce que je négligé et pourquoi c'est important?" } },
    ceobrief: { q1: { en: "Analyze my week — what patterns do you see?", fr: "Analyse ma semaine — quelles tendances vois-tu?" }, q2: { en: "What should I prioritize next week?", fr: "Que prioriser la semaine prochaine?" } },
    decisions: { q1: { en: "What biases am I showing in my recent decisions?", fr: "Quels biais apparaissent dans mes décisions recentes?" }, q2: { en: "Help me think through my hardest pending decision", fr: "Aide-moi a reflechir a ma decision la plus difficile" } },
    shadow: { q1: { en: "What would the Skeptic say about my current plan?", fr: "Que dirait le Sceptique de mon plan actuel?" }, q2: { en: "Give me the Operator's execution plan", fr: "Donne-moi le plan d'exécution de l'Operateur" } },
    reflect: { q1: { en: "Connect today's results to tomorrow's adjustments", fr: "Connecté les résultats d'aujourd'hui aux ajustements de demain" }, q2: { en: "What pattern am I not seeing?", fr: "Quelle tendance je ne vois pas?" } },
    score: { q1: { en: "Where am I falling behind and why?", fr: "Ou suis-je en retard et pourquoi?" }, q2: { en: "What's my strongest domain this week?", fr: "Quel est mon domaine le plus fort cette semaine?" } },
    settings: { q1: { en: "How will calendar integration improve my experience?", fr: "Comment l'intégration calendrier améliorera mon expérience?" }, q2: { en: "What features should I enable?", fr: "Quelles fonctionnalités activer?" } },
    dealroom: { q1: { en: "Analyze this deal — what are the red flags?", fr: "Analyse ce deal — quels sont les signaux d'alarme?" }, q2: { en: "What questions should I ask before committing?", fr: "Quelles questions poser avant de m'engager?" } },
    energymap: { q1: { en: "When am I most productive based on my patterns?", fr: "Quand suis-je le plus productif selon mes tendances?" }, q2: { en: "How should I restructure my week for peak energy?", fr: "Comment restructurer ma semaine pour une énergie optimale?" } },
  };
  var sq = starters[section] || starters.morning;

  var welcomeMsg = lang === "fr" ? "Bonjour " + userName + ". Je suis dans le contexte " + secLabel + ". Posez-moi une question spécifique." : "Hi " + userName + ". I'm in " + secLabel + " context. Ask me something specific.";

  return (<div style={{ position: "fixed", top: 0, right: 0, width: isMobile ? "100vw" : 400, height: "100vh", background: "#FDFBF7", borderLeft: isMobile ? "none" : "1px solid #E0DCD4", display: "flex", flexDirection: "column", zIndex: 200, boxShadow: "-12px 0 48px rgba(0,0,0,0.05)", animation: "slideIn 0.25s ease" }}>
    <div style={{ padding: "14px 18px", borderBottom: "1px solid #E8E4DE", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div><div style={{ fontSize: 14, fontWeight: 500, color: "#2A2622" }}>{t("chiefOfStaff", lang)}</div><div style={{ fontSize: 10, color: "#C4964A", fontFamily: "var(--m)", marginTop: 2 }}>{secLabel}</div></div>
      <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, color: "#A09A90", cursor: "pointer", padding: "4px 8px" }}>×</button></div>
    <div ref={ref} style={{ flex: 1, overflowY: "auto", padding: "14px 18px", display: "flex", flexDirection: "column", gap: 12 }}>
      {msgs.length === 0 && !loading && <div style={{ padding: "20px 0" }}>
        <div style={{ fontSize: 14, color: "#3A3632", lineHeight: 1.6, marginBottom: 16 }}>{welcomeMsg}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <button onClick={() => fire(lang === "fr" ? sq.q1.fr : sq.q1.en)} style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid #E8E4DE", background: "#FAF8F4", color: "#3A3632", fontSize: 13, cursor: "pointer", textAlign: "left" }}>→ {lang === "fr" ? sq.q1.fr : sq.q1.en}</button>
          <button onClick={() => fire(lang === "fr" ? sq.q2.fr : sq.q2.en)} style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid #E8E4DE", background: "#FAF8F4", color: "#3A3632", fontSize: 13, cursor: "pointer", textAlign: "left" }}>→ {lang === "fr" ? sq.q2.fr : sq.q2.en}</button>
        </div></div>}
      {msgs.map((m, i) => (<div key={i} style={{ alignSelf: m.role === "user" ? "flex-end" : "flex-start", maxWidth: "88%" }}>
        {m.role !== "user" && <div style={{ fontSize: 9, color: "#A09A90", fontFamily: "var(--m)", marginBottom: 3, letterSpacing: 1 }}>{t("chiefOfStaff", lang).toUpperCase()}</div>}
        <div style={{ padding: "10px 14px", borderRadius: m.role === "user" ? "12px 12px 4px 12px" : "12px 12px 12px 4px", background: m.role === "user" ? "#2A2622" : "#F0ECE6", color: m.role === "user" ? "#FDFBF7" : "#3A3632", fontSize: 13, lineHeight: 1.65, whiteSpace: "pre-wrap" }}>{m.text}</div></div>))}
      {loading && <div style={{ alignSelf: "flex-start" }}><div style={{ padding: "12px 16px", borderRadius: "12px 12px 12px 4px", background: "#F0ECE6", fontSize: 12, color: "#A09A90" }}><span className="dotpulse">●</span> <span className="dotpulse" style={{ animationDelay: "0.2s" }}>●</span> <span className="dotpulse" style={{ animationDelay: "0.4s" }}>●</span></div></div>}
    </div>
    <div style={{ padding: "10px 14px", borderTop: "1px solid #E8E4DE", display: "flex", gap: 8 }}>
      <input ref={iRef} value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && fire()} placeholder={t("askAnything", lang)} style={{ flex: 1, padding: "10px 14px", borderRadius: 8, border: "1px solid #E0DCD4", background: "#FFF", fontSize: 13, outline: "none", color: "#2A2622", fontFamily: "var(--b)" }} />
      <button onClick={() => fire()} disabled={loading} style={{ padding: "10px 16px", borderRadius: 8, border: "none", background: loading ? "#D0CCC4" : "#2A2622", color: "#FDFBF7", cursor: loading ? "default" : "pointer", fontSize: 14, fontFamily: "var(--m)" }}>→</button></div>
  </div>);
};

const EmptyState = ({ title, onAsk }) => { const lang = useLang(); return (<div style={{ textAlign: "center", padding: "60px 20px" }}>
  <div style={{ fontSize: 40, marginBottom: 16, opacity: 0.3 }}>◇</div>
  <div style={{ fontSize: 18, fontWeight: 300, color: "#3A3632", fontFamily: "var(--s)", marginBottom: 8 }}>{title}</div>
  <div style={{ fontSize: 14, color: "#A09A90", lineHeight: 1.6, maxWidth: 320, margin: "0 auto 24px" }}>{lang === "fr" ? "Demandez à votre Chef de cabinet de configurer cette section." : "Ask your Chief of Staff to set up this section."}</div>
  <button onClick={() => onAsk(lang === "fr" ? "Aide-moi à configurer cette section." : "Help me set up this section.")} style={{ padding: "10px 24px", borderRadius: 8, border: "none", background: "#2A2622", color: "#FDFBF7", fontSize: 13, cursor: "pointer", fontFamily: "var(--m)" }}>{lang === "fr" ? "Demander →" : "Ask Chief of Staff →"}</button>
</div>);};

const MorningPage = ({ D, onAsk, userName, completedMoves, setCompletedMoves }) => { const lang = useLang(); const ac = D.alerts ? D.alerts.filter(a => a.level === "alert" || a.level === "warn").length : 0;
  const [revealed, setRevealed] = useState(false);
  const [shimmer, setShimmer] = useState(true);
  const [showFull, setShowFull] = useState(false);
  useEffect(() => { const t1 = setTimeout(() => setRevealed(true), 300); const t2 = setTimeout(() => setShimmer(false), 2000); return () => { clearTimeout(t1); clearTimeout(t2); }; }, []);

  const moves = (D.brief && D.brief.moves) || [];
  const blindspot = D.brief && D.brief.blindspot ? tx(D.brief.blindspot, lang) : "";
  const unlockInsight = D.brief && D.brief.unlock ? tx(D.brief.unlock, lang) : "";
  const progress = (D.brief && D.brief.progress) || {};

  // Simulated yesterday data (in production: from storage)
  var yesterdayDone = 2; var yesterdayTotal = 3; var yesterdayMiss = lang === "fr" ? "bloc réflexion stratégique" : "the strategic thinking block";
  const progressLabel = tx(progress.label, lang) || "";
  const progressValue = tx(progress.value, lang) || "";
  const progressStatus = progress.status || "on_track";
  const statusColor = { on_track: "#6B9B5E", behind: "#C4964A", ahead: "#5A9BAF" };
  var doneCount = completedMoves.filter(Boolean).length;
  var allDone = doneCount === moves.length && moves.length > 0;
  var toggleMove = function(i, e) { e.stopPropagation(); var n = completedMoves.slice(); n[i] = !n[i]; setCompletedMoves(n); };

  const nextEvent = (D.schedule && D.schedule.length > 0) ? D.schedule[0] : null;
  const urgencyColors = { high: "#B85C4A", medium: "#C4964A", low: "#6B9B5E" };

  // Time-aware greeting
  var hour = new Date().getHours(); var mins = String(new Date().getMinutes()).padStart(2, "0");
  var timeGreeting = hour < 5 ? (lang === "fr" ? "Nuit profonde" : "Late night") : hour < 12 ? (lang === "fr" ? "Bonjour" : "Good morning") : hour < 17 ? (lang === "fr" ? "Bon après-midi" : "Good afternoon") : (lang === "fr" ? "Bonsoir" : "Good evening");
  var timeContext = hour < 9 ? (lang === "fr" ? hour + "h" + mins + ". " + moves.length + " actions. C'est parti." : (hour > 12 ? hour - 12 : hour || 12) + ":" + mins + (hour >= 12 ? "pm" : "am") + ". " + moves.length + " moves. Let's go.") : hour < 14 ? (lang === "fr" ? "Comment avancent vos actions?" : "How are your moves tracking?") : (lang === "fr" ? doneCount + " de " + moves.length + " actions complétées." : doneCount + " of " + moves.length + " moves completed.");

  // Progress bar calculation
  var pct = 0;
  var pv = progressValue || "";
  var match = pv.match(/(\d+)\s*(?:of|de|\/)\s*(\d+)/i);
  if (match) { pct = Math.round((parseInt(match[1]) / parseInt(match[2])) * 100); }
  else { pct = progressStatus === "ahead" ? 75 : progressStatus === "behind" ? 30 : 50; }
  var pColor = statusColor[progressStatus] || "#6B9B5E";
  var statusText = { on_track: lang === "fr" ? "En bonne voie" : "On track", behind: lang === "fr" ? "En retard" : "Behind", ahead: lang === "fr" ? "En avance" : "Ahead" };

  return (<div>
    <div style={{ marginBottom: 28 }}>
      <div style={{ fontSize: 30, fontWeight: 300, color: "#2A2622", fontFamily: "var(--s)" }}>{timeGreeting}, {userName}</div>
      <div style={{ fontSize: 12, color: "#8A8478", marginTop: 6, fontFamily: "var(--m)" }}>{timeContext}</div>
    </div>

    {/* Three Moves Card — tap to complété */}
    <div style={{
      borderRadius: 16, marginBottom: 12, overflow: "hidden",
      background: allDone ? "linear-gradient(135deg, #1A261A 0%, #2A3622 60%, #354C2C 100%)" : "linear-gradient(135deg, #1A1816 0%, #2A2622 60%, #3D352C 100%)",
      position: "relative", opacity: revealed ? 1 : 0, transform: revealed ? "translateY(0)" : "translateY(14px)",
      transition: "all 0.7s cubic-bezier(0.23,1,0.32,1)",
    }}>
      <div style={{ position: "absolute", inset: 0, opacity: 0.04, backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")", backgroundSize: "128px 128px" }} />
      {shimmer && <div style={{ position: "absolute", inset: 0, background: "linear-gradient(105deg, transparent 40%, rgba(196,150,74,0.06) 50%, transparent 60%)", animation: "shimmerMove 1.5s ease-out forwards" }} />}
      <div style={{ position: "relative", zIndex: 1, padding: "24px 24px 20px" }}>
        {/* Yesterday's score */}
        <div style={{ fontSize: 11, color: yesterdayDone === yesterdayTotal ? "#7A9B6D" : "#8A7A6A", marginBottom: 16, padding: "8px 12px", borderRadius: 8, background: yesterdayDone === yesterdayTotal ? "rgba(107,155,94,0.08)" : "rgba(255,255,255,0.03)", lineHeight: 1.5 }}>
          {yesterdayDone === yesterdayTotal
            ? (lang === "fr" ? "Hier: " + yesterdayDone + "/" + yesterdayTotal + " ✓ Exécution parfaite. On continue — jour 4." : "Yesterday: " + yesterdayDone + "/" + yesterdayTotal + " ✓ Perfect exécution. Keep building — day 4.")
            : (lang === "fr" ? "Hier: " + yesterdayDone + "/" + yesterdayTotal + ". Vous avez saute " + yesterdayMiss + ". Aujourd'hui, les 3 sont non-negociables." : "Yesterday: " + yesterdayDone + "/" + yesterdayTotal + ". You skipped " + yesterdayMiss + ". Today, all 3 are non-negotiable.")}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div style={{ fontSize: 10, letterSpacing: 2.5, color: allDone ? "#6B9B5E" : "#C4964A", fontFamily: "var(--m)", textTransform: "uppercase" }}>
            {allDone ? (lang === "fr" ? "✓ 3 SUR 3 COMPLETEES" : "✓ 3 OF 3 COMPLETE") : (lang === "fr" ? "VOS 3 ACTIONS · " + doneCount + "/3" : "YOUR 3 MOVES · " + doneCount + "/3")}
          </div>
          {nextEvent && !allDone && <div style={{ fontSize: 9, color: "#6A6560", fontFamily: "var(--m)" }}>{tx(nextEvent.label, lang)} · {nextEvent.time}</div>}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {moves.map(function(move, i) {
            var done = completedMoves[i]; var urgency = move.urgency || "medium";
            var color = done ? "#6B9B5E" : urgencyColors[urgency] || "#C4964A";
            var isRelational = move.domain === "rel" || (tx(move.action, lang).toLowerCase().indexOf("envoyer") >= 0) || (tx(move.action, lang).toLowerCase().indexOf("send") >= 0) || (tx(move.action, lang).toLowerCase().indexOf("message") >= 0);
            return (<div key={i} onClick={function(e) { toggleMove(i, e); }} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "10px 12px", borderRadius: 10, background: done ? "rgba(107,155,94,0.08)" : "rgba(255,255,255,0.03)", cursor: "pointer", transition: "all 0.25s" }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: done ? "#6B9B5E" : color + "20", border: "1px solid " + (done ? "#6B9B5E" : color + "40"), display: "flex", alignItems: "center", justifyContent: "center", fontSize: done ? 14 : 13, color: done ? "#FFF" : color, fontFamily: "var(--m)", fontWeight: 600, flexShrink: 0, transition: "all 0.2s" }}>
                {done ? "✓" : i + 1}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, color: done ? "#7A9B6D" : "#F0EDE6", lineHeight: 1.5, textDecoration: done ? "line-through" : "none", opacity: done ? 0.6 : 1, transition: "all 0.25s" }}>{tx(move.action, lang)}</div>
                {!done && move.stakes && <div style={{ fontSize: 11, color: "#B85C4A", marginTop: 5, lineHeight: 1.45, opacity: 0.85, fontStyle: "italic" }}>↳ {tx(move.stakes, lang)}</div>}
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
                  <span style={{ fontSize: 10, color: "#6A6560", fontFamily: "var(--m)", textTransform: "uppercase", letterSpacing: 1 }}>{move.domain}</span>
                  {!done && isRelational && <span onClick={function(e) { e.stopPropagation(); var msg = tx(move.action, lang); window.open("sms:?body=" + encodeURIComponent(msg.substring(0, 160)), "_blank"); }} style={{ fontSize: 9, color: "#C4964A", fontFamily: "var(--m)", padding: "2px 8px", background: "rgba(196,150,74,0.12)", borderRadius: 4, cursor: "pointer", letterSpacing: 0.5 }}>{lang === "fr" ? "Envoyer →" : "Send →"}</span>}
                </div>
              </div>
            </div>);
          })}
        </div>
        {allDone && <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid rgba(107,155,94,0.2)" }}>
          <div style={{ fontSize: 9, letterSpacing: 2, color: "#6B9B5E", fontFamily: "var(--m)", marginBottom: 12 }}>{lang === "fr" ? "✨ 3/3 COMPLÉTÉES — INSIGHT DÉBLOQUÉ" : "✨ 3/3 COMPLETE — INSIGHT UNLOCKED"}</div>
          {(() => {
            var insightText = unlockInsight || (lang === "fr" ? "Vous exécutez les décisions financières en moins de 4 heures mais repoussez les décisions interpersonnelles de 11 jours en moyenne." : "You execute financial decisions within 4 hours but delay people decisions by an average of 11 days.");
            var steps = [
              { label: "PATTERN", color: "#3A6B8A", icon: "📊", text: insightText },
              { label: lang === "fr" ? "DIAGNOSTIC" : "DIAGNOSTIC", color: "#B8860B", icon: "🔍", text: lang === "fr" ? "Ce n'est pas un problème de temps — c'est un signal que le conflit interpersonnel vous coûte plus d'énergie que le risque financier." : "This isn't a time problem — it's a signal that interpersonal conflict costs you more energy than financial risk." },
              { label: lang === "fr" ? "COÛT" : "COST", color: "#8B4513", icon: "⚠️", text: lang === "fr" ? "Vos données montrent que les décisions repoussées au-delà de 14 jours ont un taux de regret de 73%. Chaque jour ajoute de la charge mentale." : "Your data shows decisions delayed beyond 14 days have a 73% regret rate. Each day adds mental load without improving the outcome." },
              { label: "ACTION", color: "#6B9B5E", icon: "→", text: lang === "fr" ? "Demain, l'Action 1 adressera votre décision interpersonnelle la plus ancienne. Directement." : "Tomorrow, Move 1 will address your oldest people decision. Directly." },
            ];
            return (<div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {steps.map(function(s, si) { return (<div key={si} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <div style={{ width: 22, height: 22, borderRadius: "50%", background: s.color, color: "#FFF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 600, flexShrink: 0, fontFamily: "var(--m)", marginTop: 1 }}>{si + 1}</div>
                <div>
                  <div style={{ fontSize: 9, letterSpacing: 1.5, color: s.color, fontFamily: "var(--m)", marginBottom: 2 }}>{s.label}</div>
                  <div style={{ fontSize: 12, color: "#B8D4AE", lineHeight: 1.55 }}>{s.text}</div>
                </div>
              </div>); })}
            </div>);
          })()}
          <button onClick={function() { onAsk(lang === "fr" ? "Explique-moi cette tendance en détail et comment l'améliorer." : "Explain this pattern in detail and how I can improve."); }}
            style={{ marginTop: 12, padding: "6px 14px", borderRadius: 6, border: "1px solid rgba(107,155,94,0.3)", background: "rgba(107,155,94,0.08)", color: "#7A9B6D", fontSize: 11, cursor: "pointer", fontFamily: "var(--m)" }}>
            {lang === "fr" ? "Approfondir →" : "Go deeper →"}
          </button>
        </div>}
      </div>
    </div>

    {/* Blind Spot */}
    {blindspot && <div onClick={function() { onAsk(blindspot); }} style={{ padding: "16px 20px", borderRadius: 12, marginBottom: 12, cursor: "pointer", background: "#FFF8F0", border: "1px solid #F0E0C8", opacity: revealed ? 1 : 0, transform: revealed ? "translateY(0)" : "translateY(10px)", transition: "all 0.7s cubic-bezier(0.23,1,0.32,1) 0.2s" }}>
      <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
        <div style={{ fontSize: 14, flexShrink: 0, marginTop: 1 }}>⚠️</div>
        <div>
          <div style={{ fontSize: 10, letterSpacing: 2, color: "#C4964A", fontFamily: "var(--m)", marginBottom: 6, textTransform: "uppercase" }}>{lang === "fr" ? "ANGLE MORT" : "BLIND SPOT"}</div>
          <div style={{ fontSize: 13, color: "#5A4A35", lineHeight: 1.55 }}>{blindspot}</div>
        </div>
      </div>
    </div>}

    {/* Pending Decisions Reminder */}
    <div onClick={function() { onAsk(lang === "fr" ? "Aide-moi à résoudre mes décisions en attente." : "Help me resolve my pending decisions."); }} style={{ padding: "14px 18px", borderRadius: 12, marginBottom: 12, cursor: "pointer", background: "#FAF8F4", border: "1px solid #E8E4DE", display: "flex", gap: 10, alignItems: "flex-start", opacity: revealed ? 1 : 0, transform: revealed ? "translateY(0)" : "translateY(10px)", transition: "all 0.7s cubic-bezier(0.23,1,0.32,1) 0.25s" }}>
      <div style={{ fontSize: 14, flexShrink: 0, marginTop: 1 }}>⚖️</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 10, letterSpacing: 2, color: "#8A8478", fontFamily: "var(--m)", marginBottom: 4, textTransform: "uppercase" }}>{lang === "fr" ? "DÉCISIONS EN ATTENTE" : "PENDING DECISIONS"}</div>
        <div style={{ fontSize: 13, color: "#3A3632", lineHeight: 1.5 }}>{lang === "fr" ? "2 décisions ouvertes — dont 1 depuis plus de 12 jours" : "2 decisions open — 1 pending for 12+ days"}</div>
        <div style={{ fontSize: 11, color: "#B85C4A", marginTop: 4, fontStyle: "italic" }}>{lang === "fr" ? "Les décisions repoussées au-delà de 14 jours ont un taux de regret de 73%." : "Decisions delayed beyond 14 days have a 73% regret rate."}</div>
      </div>
      <div style={{ fontSize: 11, color: "#A09A90", fontFamily: "var(--m)", flexShrink: 0 }}>→</div>
    </div>

    {/* Progress Card */}
    {progressLabel && <div style={{ padding: "16px 20px", borderRadius: 14, marginBottom: 16, background: "linear-gradient(135deg, #FAF8F4, #F5F1EA)", border: "1px solid #E8E4DE", opacity: revealed ? 1 : 0, transform: revealed ? "translateY(0)" : "translateY(10px)", transition: "all 0.7s cubic-bezier(0.23,1,0.32,1) 0.35s" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
        <div><div style={{ fontSize: 9, letterSpacing: 2, color: "#A09A90", fontFamily: "var(--m)", marginBottom: 3 }}>{lang === "fr" ? "PROGRESSION" : "PROGRESS"}</div><div style={{ fontSize: 14, color: "#2A2622", fontWeight: 500 }}>{progressLabel}</div></div>
        <div style={{ textAlign: "right" }}><div style={{ fontSize: 24, fontWeight: 300, color: pColor, fontFamily: "var(--s)", lineHeight: 1 }}>{pct}%</div><div style={{ fontSize: 9, color: pColor, fontFamily: "var(--m)", marginTop: 2 }}>{statusText[progressStatus] || "On track"}</div></div>
      </div>
      <div style={{ height: 5, background: "#E8E4DE", borderRadius: 3, overflow: "hidden", marginBottom: 6 }}><div style={{ height: "100%", width: pct + "%", background: "linear-gradient(90deg, " + pColor + "88, " + pColor + ")", borderRadius: 3, transition: "width 1s" }} /></div>
      <div style={{ fontSize: 11, color: "#8A8478", fontFamily: "var(--m)" }}>{progressValue}</div>
    </div>}

    {/* Collapsible: full brief */}
    {!showFull && <button onClick={function() { setShowFull(true); }} style={{ width: "100%", padding: "12px 0", borderRadius: 10, border: "1px dashed #E0DCD4", background: "transparent", color: "#A09A90", fontSize: 12, cursor: "pointer", fontFamily: "var(--m)", marginBottom: 16 }}>
      {lang === "fr" ? "Voir le brief complet ↓" : "See full brief ↓"} {ac > 0 && <span style={{ color: "#B85C4A" }}>· {ac} {lang === "fr" ? "alertes" : "alerts"}</span>}
    </button>}

    {showFull && <>
      {/* Calendar Intelligence */}
      <div style={{ borderRadius: 14, marginBottom: 16, overflow: "hidden", border: "1px solid #E0DCD4", background: "linear-gradient(135deg, #F8F6F2, #F0EDE6)" }}>
        <div style={{ padding: "16px 20px 14px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: "linear-gradient(135deg, #2A2622, #3D352C)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>🤖</div>
            <div><div style={{ fontSize: 13, color: "#2A2622", fontWeight: 500 }}>{lang === "fr" ? "Intelligence calendrier" : "Calendar Intelligence"}</div><div style={{ fontSize: 10, color: "#A09A90", fontFamily: "var(--m)" }}>{lang === "fr" ? "AGENT IA" : "AI AGENT"}</div></div>
          </div>
          <div style={{ fontSize: 13, color: "#3A3632", lineHeight: 1.55, marginBottom: 12 }}>{lang === "fr" ? "J'ai détecté 3 réunions consécutives cet après-midi. Je recommande de déplacer la revue stratégique a 10h." : "I noticed 3 back-to-back meetings this afternoon. I'd move the strategy review to 10am."}</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={function() { onAsk(lang === "fr" ? "Approuve ces changements et montre-moi d'autres optimisations." : "Approve changes and show more optimizations."); }} style={{ padding: "7px 14px", borderRadius: 8, border: "none", background: "#2A2622", color: "#FDFBF7", fontSize: 11, cursor: "pointer", fontFamily: "var(--m)" }}>{lang === "fr" ? "Approuver ✓" : "Approve ✓"}</button>
            <button onClick={function() { onAsk(lang === "fr" ? "Montre toutes les optimisations possibles." : "Show all optimizations."); }} style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid #E0DCD4", background: "transparent", color: "#6A6560", fontSize: 11, cursor: "pointer", fontFamily: "var(--m)" }}>{lang === "fr" ? "Voir plus →" : "See more →"}</button>
          </div>
        </div>
      </div>

      {/* Music Card */}
      {D.song && <div style={{ marginBottom: 16, borderRadius: 14, overflow: "hidden", background: "#F5F1EA", border: "1px solid #E8E4DE" }}>
        <div style={{ padding: "12px 18px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div><div style={{ fontSize: 9, letterSpacing: 2, color: "#A09A90", fontFamily: "var(--m)", marginBottom: 4 }}>🎵 {lang === "fr" ? "VOTRE MOMENT" : "YOUR SOUNDTRACK"}</div><div style={{ fontSize: 14, color: "#2A2622", fontWeight: 500 }}>{D.song.title} <span style={{ fontWeight: 300, color: "#8A8478" }}>— {D.song.artist}</span></div></div>
          <a href={"https://open.spotify.com/track/" + D.song.id} target="_blank" rel="noopener noreferrer" onClick={function(e) { e.stopPropagation(); }} style={{ padding: "5px 10px", borderRadius: 16, background: "#1DB954", color: "#FFF", fontSize: 10, fontFamily: "var(--m)", textDecoration: "none" }}>▶ Spotify</a>
        </div>
        <iframe src={"https://open.spotify.com/embed/track/" + D.song.id + "?utm_source=generator&theme=0"} width="100%" height="80" frameBorder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" style={{ borderRadius: "0 0 14px 14px", display: "block" }} />
      </div>}

      {/* Alerts */}
      {ac > 0 && (<><Lbl>{t("alerts", lang)} · {ac}</Lbl><div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{D.alerts.map((a, i) => (<Card key={i} detail={a.detail} q1={a.q1} q2={a.q2} onAsk={onAsk}><div style={{ display: "flex", alignItems: "flex-start", flexWrap: "wrap", gap: 4 }}><Dot s={a.level} /><span style={{ fontSize: 14, color: "#3A3632", flex: 1 }}>{tx(a.text, lang)}</span><span style={{ fontSize: 11, color: "#C0BAB0", fontFamily: "var(--m)" }}>{a.domain}</span></div></Card>))}</div><Hr /></>)}

      {/* Schedule */}
      <Lbl>{t("schedule", lang)}</Lbl>
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>{(D.schedule || []).map((s, i) => (<Card key={i} detail={s.detail} q1={s.q1} q2={s.q2} onAsk={onAsk} subtle><div style={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: 4 }}><span style={{ width: 52, fontSize: 13, color: "#A09A90", fontFamily: "var(--m)", flexShrink: 0 }}>{s.time}</span><span style={{ fontSize: 14, color: "#2A2622", flex: 1, minWidth: 120 }}>{tx(s.label, lang)}</span>{s.note && <span style={{ fontSize: 11, color: "#C0BAB0", fontFamily: "var(--m)" }}>{tx(s.note, lang)}</span>}</div></Card>))}</div>
    </>}
  </div>);};

const WealthPage = ({ D, onAsk }) => { const lang = useLang();
  if (!D.wealth || !D.wealth.checks || D.wealth.checks.length === 0) return <EmptyState title={lang === "fr" ? "Patrimoine" : "Wealth"} onAsk={onAsk} />;
  return (<div><div style={{ fontSize: 26, fontWeight: 300, color: "#2A2622", marginBottom: 28, fontFamily: "var(--s)" }}>{lang === "fr" ? "Patrimoine" : "Wealth"}</div><Lbl>{t("preTrade", lang)}</Lbl><div style={{ display: "flex", flexDirection: "column", gap: 4 }}>{D.wealth.checks.map((c, i) => (<Card key={i} detail={c.brief} q1={c.q1} q2={c.q2} onAsk={onAsk}><div style={{ display: "flex", alignItems: "center" }}><Dot s={c.status} /><span style={{ fontSize: 14, color: "#3A3632" }}>{tx(c.label, lang)}</span></div></Card>))}</div>{D.wealth.rules && <div style={{ fontSize: 11, color: "#A09A90", fontFamily: "var(--m)", padding: "10px 12px", background: "#FAF8F4", borderRadius: 6, marginTop: 12 }}>{tx(D.wealth.rules, lang)}</div>}</div>);};

const HealthPage = ({ D, onAsk }) => { const lang = useLang();
  const [chk, setChk] = useState((D.supplements || []).map(s => ({ ...s, done: false })));
  if (!D.meals || !D.meals.am) return <EmptyState title={lang === "fr" ? "Santé" : "Health"} onAsk={onAsk} />;
  return (<div><div style={{ fontSize: 26, fontWeight: 300, color: "#2A2622", marginBottom: 28, fontFamily: "var(--s)" }}>{lang === "fr" ? "Santé" : "Health"}</div><Lbl>{t("meals", lang)} · {D.meals.total}</Lbl><div style={{ display: "flex", flexDirection: "column", gap: 2 }}>{[["AM", D.meals.am], ["Mid", D.meals.mid], ["PM", D.meals.pm], ["Snack", D.meals.snack]].map(([l, m]) => m ? (<Card key={l} detail={m.text} q1={m.q1} q2={m.q2} onAsk={onAsk} subtle><div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}><span style={{ width: 42, fontSize: 11, color: "#A09A90", fontFamily: "var(--m)", flexShrink: 0, paddingTop: 2 }}>{l}</span><span style={{ fontSize: 14, color: "#3A3632", flex: 1, minWidth: 150 }}>{tx(m.text, lang)} <span style={{ color: "#C0BAB0", fontSize: 12 }}>· {m.p}</span></span></div></Card>) : null)}</div>{chk.length > 0 && <><Hr /><Lbl>{t("supplements", lang)}</Lbl>{chk.map((s, i) => (<div key={i} style={{ display: "flex", alignItems: "center", padding: "6px 0", gap: 8 }}><span onClick={() => { const n = [...chk]; n[i].done = !n[i].done; setChk(n); }} style={{ width: 15, height: 15, borderRadius: 3, border: "1.5px solid " + (s.done ? "#C0BAB0" : "#A09A90"), background: s.done ? "#E8E4DE" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: "#A09A90", cursor: "pointer", flexShrink: 0 }}>{s.done ? "✓" : ""}</span><span style={{ fontSize: 13, color: s.done ? "#C0BAB0" : "#3A3632", textDecoration: s.done ? "line-through" : "none", flex: 1 }}>{s.name}</span><button onClick={() => onAsk(tx(s.q, lang))} style={{ fontSize: 9, color: "#A09A90", background: "#EDEAE4", border: "none", borderRadius: 4, padding: "3px 7px", cursor: "pointer", fontFamily: "var(--m)" }}>ask</button></div>))}</>}</div>);};

const FamilyPage = ({ D, onAsk }) => { const lang = useLang();
  if (!D.family || !tx(D.family.emmy, lang)) return <EmptyState title={lang === "fr" ? "Famille" : "Family"} onAsk={onAsk} />;
  return (<div><div style={{ fontSize: 26, fontWeight: 300, color: "#2A2622", marginBottom: 28, fontFamily: "var(--s)" }}>{lang === "fr" ? "Famille" : "Family"}</div><Lbl>{t("microLessons", lang)}</Lbl><Card detail={D.family.emmy} q1={D.family.q1 || { en: "Make this interactive", fr: "Rends ceci interactif" }} q2={D.family.q2 || { en: "Follow-up?", fr: "Suivi?" }} onAsk={onAsk}><div style={{ fontSize: 11, color: "#A09A90", fontFamily: "var(--m)", marginBottom: 3 }}>{D.family.type || "Lesson"}</div><div style={{ fontSize: 14, color: "#3A3632" }}>{tx(D.family.emmy, lang)}</div></Card><Hr /><Lbl>{t("vocabulary", lang)}</Lbl><Card detail={D.vocab.example} q1={D.vocab.q1} q2={D.vocab.q2} onAsk={onAsk}><div style={{ fontSize: 17, color: "#2A2622", fontFamily: "var(--s)" }}>{D.vocab.en} · {D.vocab.fr}</div><div style={{ fontSize: 13, color: "#8A8478", marginTop: 4 }}>{tx(D.vocab.example, lang)}</div></Card></div>);};

const ProPage = ({ D, onAsk }) => { const lang = useLang();
  if (!D.pro || !D.pro.items || D.pro.items.length === 0) return <EmptyState title={lang === "fr" ? "Professionnel" : "Professional"} onAsk={onAsk} />;
  return (<div><div style={{ fontSize: 26, fontWeight: 300, color: "#2A2622", marginBottom: 28, fontFamily: "var(--s)" }}>{lang === "fr" ? "Professionnel" : "Professional"}</div><Lbl>{t("pipeline", lang)}</Lbl><div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{D.pro.items.map((it, i) => (<Card key={i} detail={it.label} q1={it.q1} q2={it.q2} onAsk={onAsk}><div style={{ fontSize: 14, color: "#3A3632" }}>{tx(it.label, lang)}</div></Card>))}</div></div>);};

const RelPage = ({ D, onAsk }) => { const lang = useLang();
  if (!D.network || D.network.length === 0) return <EmptyState title="Relations" onAsk={onAsk} />;
  return (<div><div style={{ fontSize: 26, fontWeight: 300, color: "#2A2622", marginBottom: 28, fontFamily: "var(--s)" }}>Relations</div><Lbl>{t("touchpoints", lang)}</Lbl><div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{D.network.map((n, i) => (<Card key={i} detail={n.action} q1={n.q1} q2={n.q2} onAsk={onAsk}><div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 4 }}><span style={{ fontSize: 14, color: "#3A3632", fontWeight: 500 }}>{n.name}</span>{n.last && <span style={{ fontSize: 11, color: "#C0BAB0", fontFamily: "var(--m)" }}>{n.last}</span>}</div><div style={{ fontSize: 13, color: "#8A8478", marginTop: 3 }}>{tx(n.action, lang)}</div></Card>))}</div>{D.connections && D.connections.length > 0 && <><Hr /><Lbl>{t("connections", lang)}</Lbl>{D.connections.map((c, i) => (<Card key={i} detail={c.idea} q1={{ en: "Activity this weekend?", fr: "Activité ce week-end?" }} q2={{ en: "Alternative?", fr: "Alternative?" }} onAsk={onAsk} subtle><div style={{ display: "flex", gap: 8 }}><span style={{ width: 80, fontSize: 11, color: "#A09A90", fontFamily: "var(--m)", flexShrink: 0, paddingTop: 2 }}>{tx(c.cat, lang)}</span><span style={{ fontSize: 14, color: "#3A3632" }}>{tx(c.idea, lang)}</span></div></Card>))}</>}</div>);};

const ScorePage = ({ D, onAsk }) => { const lang = useLang(); const sc = D.scorecard || { tasks: [], streaks: {}, week: "" };
  const [tasks, setTasks] = useState((sc.tasks || []).map(tk => ({ ...tk })));
  const toggle = (i) => { const n = [...tasks]; n[i] = { ...n[i], done: !n[i].done }; setTasks(n); };
  const done = tasks.filter(tk => tk.done).length; const total = tasks.length; const pct = total > 0 ? Math.round(done / total * 100) : 0;
  return (<div><div style={{ fontSize: 26, fontWeight: 300, color: "#2A2622", marginBottom: 6, fontFamily: "var(--s)" }}>{t("scorecard", lang)}</div><div style={{ fontSize: 12, color: "#A09A90", fontFamily: "var(--m)", marginBottom: 28 }}>{t("weekOf", lang)} {tx(sc.week, lang)}</div><div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}><span style={{ fontSize: 13, color: "#3A3632" }}>{done} {t("of", lang)} {total} {t("completed", lang)}</span><span style={{ fontSize: 13, color: pct >= 70 ? "#6B9B5E" : "#C4964A", fontFamily: "var(--m)", fontWeight: 500 }}>{pct}%</span></div><div style={{ height: 4, background: "#EDEAE4", borderRadius: 2, overflow: "hidden", marginBottom: 24 }}><div style={{ height: "100%", width: pct + "%", background: pct >= 70 ? "#6B9B5E" : "#C4964A", borderRadius: 2, transition: "width 0.5s" }} /></div><Lbl>{t("planned", lang)}</Lbl>{tasks.map((tk, i) => (<div key={i} onClick={() => toggle(i)} style={{ display: "flex", alignItems: "center", padding: "8px 0", borderBottom: "1px solid #F0ECE6", cursor: "pointer" }}><span style={{ width: 16, height: 16, borderRadius: 3, marginRight: 12, border: "1.5px solid " + (tk.done ? "#6B9B5E" : "#D0CCC4"), background: tk.done ? "#E8F0E4" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "#6B9B5E", flexShrink: 0, transition: "all 0.15s" }}>{tk.done ? "✓" : ""}</span><span style={{ fontSize: 14, color: tk.done ? "#A09A90" : "#3A3632", textDecoration: tk.done ? "line-through" : "none", flex: 1, transition: "all 0.15s" }}>{tx(tk.task, lang)}</span><span style={{ fontSize: 10, color: "#C0BAB0", fontFamily: "var(--m)" }}>{tk.domain}</span></div>))}{Object.keys(sc.streaks || {}).length > 0 && <><Hr /><Lbl>{t("streaks", lang)}</Lbl><div className="streaks-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>{Object.entries(sc.streaks).map(([k, v]) => (<div key={k} style={{ padding: "12px 14px", background: "#FAF8F4", borderRadius: 8 }}><div style={{ fontSize: 22, fontWeight: 300, color: "#2A2622", fontFamily: "var(--s)" }}>{v} <span style={{ fontSize: 12, color: "#A09A90" }}>{t("days", lang)}</span></div><div style={{ fontSize: 11, color: "#8A8478", fontFamily: "var(--m)", marginTop: 2 }}>{k}</div></div>))}</div></>}<Hr /><Card detail={{ en: "Review your week.", fr: "Revoir votre semaine." }} q1={{ en: "Carry forward vs drop?", fr: "Reporter ou abandonner?" }} q2={{ en: "Patterns?", fr: "Tendances?" }} onAsk={onAsk}><div style={{ fontSize: 14, color: "#3A3632" }}>{t("analyzeWeek", lang)}</div></Card></div>);};

const ReflectPage = ({ D, onAsk, completedMoves }) => { const lang = useLang(); const [ans, setAns] = useState(["", ""]); const [sub, setSub] = useState(false);
  var refs = D.reflections && D.reflections.length >= 2 ? D.reflections : [{ en: "What did you accomplish that moved the needle?", fr: "Qu'avez-vous accompli qui a fait avancer les choses?" }, { en: "What drained your energy — and what would you change?", fr: "Qu'est-ce qui a draine votre énergie — et que changeriez-vous?" }];
  var moves = (D.brief && D.brief.moves) || [];
  var doneCount = completedMoves ? completedMoves.filter(Boolean).length : 0;

  return (<div>
    {/* Evening Brief Card */}
    <div style={{ padding: "22px 24px", borderRadius: 16, marginBottom: 28, background: "linear-gradient(135deg, #1A1816 0%, #2A2622 60%, #3D352C 100%)", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, opacity: 0.04, backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")", backgroundSize: "128px 128px" }} />
      <div style={{ position: "relative", zIndex: 1 }}>
        <div style={{ fontSize: 10, letterSpacing: 2.5, color: "#C4964A", fontFamily: "var(--m)", marginBottom: 14, textTransform: "uppercase" }}>{lang === "fr" ? "🌙 BILAN DU SOIR" : "🌙 EVENING BRIEF"}</div>
        <div style={{ fontSize: 18, fontWeight: 300, color: "#F0EDE6", fontFamily: "var(--s)", lineHeight: 1.5, marginBottom: 16 }}>
          {doneCount > 0
            ? (lang === "fr" ? "Vous avez complété " + doneCount + " de " + moves.length + " actions aujourd'hui." : "You completed " + doneCount + " of " + moves.length + " moves today.")
            : (lang === "fr" ? "Prenez un moment pour reflechir à votre journée." : "Take a moment to reflect on your day.")}
        </div>
        {moves.length > 0 && <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
          {moves.map(function(m, i) {
            var done = completedMoves ? completedMoves[i] : false;
            return (<div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: done ? "#7A9B6D" : "#8A7A6A" }}>
              <span style={{ fontSize: 11 }}>{done ? "✓" : "○"}</span>
              <span style={{ textDecoration: done ? "line-through" : "none", opacity: done ? 0.7 : 0.5 }}>{tx(m.action, lang)}</span>
            </div>);
          })}
        </div>}
        <div style={{ paddingTop: 12, borderTop: "1px solid rgba(196,150,74,0.15)", fontSize: 12, color: "#8A8478", fontStyle: "italic" }}>
          {lang === "fr" ? "Vos réponses ci-dessous ajustent les actions de demain." : "Your answers below shape tomorrow's moves."}
        </div>
      </div>
    </div>

    {/* Reflection prompts — premium cards not raw textareas */}
    {refs.map(function(q, i) { return (<div key={i} style={{ marginBottom: 16, padding: "18px 20px", borderRadius: 12, background: "#FAF8F4", border: "1px solid #E8E4DE" }}>
      <div style={{ fontSize: 15, color: "#2A2622", marginBottom: 10, fontFamily: "var(--s)", lineHeight: 1.4 }}>{tx(q, lang)}</div>
      <textarea value={ans[i]} onChange={function(e) { var n = ans.slice(); n[i] = e.target.value; setAns(n); }}
        placeholder={lang === "fr" ? "Écrivez ici..." : "Type here..."}
        style={{ width: "100%", minHeight: 72, padding: 12, borderRadius: 8, border: "1px solid #E0DCD4", background: "#FFF", fontSize: 14, fontFamily: "var(--b)", color: "#3A3632", outline: "none", resize: "vertical", lineHeight: 1.6 }} />
    </div>); })}

    <button onClick={function() {
      onAsk((lang === "fr" ? "Voici ma réflexion du soir. " : "Here's my evening reflection. ") + tx(refs[0], lang) + ": " + ans[0] + ". " + tx(refs[1], lang) + ": " + ans[1] + ". " + (lang === "fr" ? "Propose des ajustements pour demain." : "Suggest adjustments for tomorrow."));
      setSub(true);
    }} disabled={!ans[0].trim() || !ans[1].trim() || sub}
      style={{ padding: "12px 24px", borderRadius: 8, border: "none", background: sub ? "#E8E4DE" : "#2A2622", color: sub ? "#A09A90" : "#FDFBF7", fontSize: 13, fontFamily: "var(--m)", cursor: sub ? "default" : "pointer" }}>
      {sub ? (lang === "fr" ? "✓ Envoyé — ajustements en cours" : "✓ Sent — adjusting tomorrow") : (lang === "fr" ? "Envoyer et ajuster demain →" : "Submit & adjust tomorrow →")}
    </button>
  </div>);};

// ══════════════════════════════════════════════════════════════════════════
// WEEKLY CEO BRIEF — Working module
// ══════════════════════════════════════════════════════════════════════════
const CEOBriefPage = ({ D, onAsk, userName }) => { const lang = useLang();
  var weekData = {
    accomplishments: [
      { text: { en: "Completed portfolio rebalancing — reduced concentration risk by 8%", fr: "Rééquilibrage portefeuille complété — risque de concentration réduit de 8%" }, domain: "wealth" },
      { text: { en: "Advisory call with Flightclaim CEO — aligned on Q2 roadmap", fr: "Appel conseil avec CEO Flightclaim — alignement feuille de route Q2" }, domain: "pro" },
      { text: { en: "3 relationship touchpoints completed (above weekly target)", fr: "3 points de contact relationnels complétés (au-dessus de la cible)" }, domain: "rel" },
    ],
    slipped: [
      { text: { en: "Strategic thinking block skipped 3 of 5 days", fr: "Bloc réflexion stratégique sauté 3 jours sur 5" }, domain: "pro" },
      { text: { en: "No exercise since Tuesday — energy declining", fr: "Pas d'exercice depuis mardi — énergie en baisse" }, domain: "health" },
    ],
    relationships: { strong: 3, warming: 2, cooling: 4, lost: 1 },
    weekScore: 72,
  };

  var scoreColor = weekData.weekScore >= 80 ? "#6B9B5E" : weekData.weekScore >= 60 ? "#C4964A" : "#B85C4A";

  return (<div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 }}>
      <div><div style={{ fontSize: 26, fontWeight: 300, color: "#2A2622", fontFamily: "var(--s)" }}>{lang === "fr" ? "Brief CEO Hebdomadaire" : "Weekly CEO Brief"}</div>
      <div style={{ fontSize: 12, color: "#A09A90", fontFamily: "var(--m)", marginTop: 4 }}>{tx(getWeekRange(), lang)}</div></div>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 42, fontWeight: 300, color: scoreColor, fontFamily: "var(--s)", lineHeight: 1 }}>{weekData.weekScore}</div>
        <div style={{ fontSize: 9, color: "#A09A90", fontFamily: "var(--m)", letterSpacing: 2, marginTop: 4 }}>{lang === "fr" ? "SCORE SEMAINE" : "WEEK SCORE"}</div>
      </div>
    </div>

    {/* Accomplishments */}
    <Lbl>{lang === "fr" ? "✅ Accompli" : "✅ Accomplished"}</Lbl>
    <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 20 }}>
      {weekData.accomplishments.map(function(a, i) { return (<div key={i} style={{ padding: "10px 14px", background: "#F0F6EE", borderRadius: 8, border: "1px solid #D8E8D4" }}>
        <div style={{ fontSize: 14, color: "#3A5A32", lineHeight: 1.5 }}>{tx(a.text, lang)}</div>
        <div style={{ fontSize: 10, color: "#8AAA82", fontFamily: "var(--m)", marginTop: 3, textTransform: "uppercase" }}>{a.domain}</div>
      </div>); })}
    </div>

    {/* Slipped */}
    <Lbl>{lang === "fr" ? "⚠️ A glisse" : "⚠️ Slipped"}</Lbl>
    <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 20 }}>
      {weekData.slipped.map(function(s, i) { return (<div key={i} style={{ padding: "10px 14px", background: "#FFF8F0", borderRadius: 8, border: "1px solid #F0E0C8" }}>
        <div style={{ fontSize: 14, color: "#5A4A35", lineHeight: 1.5 }}>{tx(s.text, lang)}</div>
        <div style={{ fontSize: 10, color: "#C4964A", fontFamily: "var(--m)", marginTop: 3, textTransform: "uppercase" }}>{s.domain}</div>
      </div>); })}
    </div>

    {/* Relationship Health */}
    <Lbl>{lang === "fr" ? "🤝 Santé relationnelle" : "🤝 Relationship Health"}</Lbl>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8, marginBottom: 20 }}>
      {[
        { n: weekData.relationships.strong, l: { en: "Strong", fr: "Solides" }, c: "#6B9B5E" },
        { n: weekData.relationships.warming, l: { en: "Warming", fr: "En hausse" }, c: "#5A9BAF" },
        { n: weekData.relationships.cooling, l: { en: "Cooling", fr: "Refroidissent" }, c: "#C4964A" },
        { n: weekData.relationships.lost, l: { en: "At risk", fr: "A risque" }, c: "#B85C4A" },
      ].map(function(r, i) { return (<div key={i} style={{ padding: "12px 10px", borderRadius: 8, background: "#FAF8F4", textAlign: "center" }}>
        <div style={{ fontSize: 24, fontWeight: 300, color: r.c, fontFamily: "var(--s)" }}>{r.n}</div>
        <div style={{ fontSize: 10, color: "#8A8478", fontFamily: "var(--m)", marginTop: 2 }}>{tx(r.l, lang)}</div>
      </div>); })}
    </div>

    <Hr />

    {/* Weekly Planning Agent */}
    <Lbl>{lang === "fr" ? "🤖 Agent de planification" : "🤖 Planning Agent"}</Lbl>
    <div style={{ fontSize: 13, color: "#5A5650", lineHeight: 1.55, marginBottom: 16 }}>
      {lang === "fr"
        ? "Votre Chef de cabinet a analyse votre calendrier, vos priorités et vos angles morts. Voici 4 ajustements recommandes pour la semaine prochaine:"
        : "Your Chief of Staff analyzed your calendar, priorities, and blind spots. Here are 4 recommended adjustments for next week:"}
    </div>
    {[
      { icon: "✎", text: { en: "Move Team Standup from 9am → 11am", fr: "Déplacer standup équipe de 9h → 11h" }, reason: { en: "Protects your deep work block during peak energy", fr: "Protège votre bloc de travail profond pendant votre pic d'énergie" }, approved: false },
      { icon: "🛡", text: { en: "Block Thursday 2-3pm for STX position review", fr: "Bloquer jeudi 14h-15h pour revue position STX" }, reason: { en: "You've skipped this 2 weeks — concentration risk is growing", fr: "Vous avez sauté les 2 dernières semaines — le risque de concentration augmente" }, approved: false },
      { icon: "✕", text: { en: "Cancel 'Optional Sync' Wednesday", fr: "Annuler 'Sync optionnel' mercredi" }, reason: { en: "Conflicts with strategic thinking block — low ROI meeting", fr: "En conflit avec le bloc réflexion stratégique — réunion à faible ROI" }, approved: false },
      { icon: "➕", text: { en: "Add 15min prep before Flightclaim call Friday", fr: "Ajouter 15min de préparation avant l'appel Flightclaim vendredi" }, reason: { en: "Last time you went in unprepared — the CEO noticed", fr: "La dernière fois vous y etes alle sans préparation — le CEO l'a remarque" }, approved: false },
    ].map(function(p, i) {
      return (<div key={i} style={{ padding: "14px 16px", borderRadius: 10, background: "#FAF8F4", border: "1px solid #E8E4DE", marginBottom: 8, display: "flex", alignItems: "flex-start", gap: 12 }}>
        <span style={{ fontSize: 14, flexShrink: 0, marginTop: 2 }}>{p.icon}</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, color: "#2A2622", fontWeight: 500, marginBottom: 3 }}>{tx(p.text, lang)}</div>
          <div style={{ fontSize: 11, color: "#8A8478", fontStyle: "italic", lineHeight: 1.4 }}>{tx(p.reason, lang)}</div>
        </div>
        <div style={{ display: "flex", gap: 4, flexShrink: 0, marginTop: 2 }}>
          <button onClick={function() { onAsk(tx(p.text, lang) + " — " + tx(p.reason, lang)); }}
            style={{ width: 28, height: 28, borderRadius: 6, border: "none", background: "#2A2622", color: "#FDFBF7", fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>✓</button>
          <button onClick={function() { onAsk(lang === "fr" ? "Pourquoi recommandes-tu: " + tx(p.text, lang) : "Why do you recommend: " + tx(p.text, lang)); }}
            style={{ width: 28, height: 28, borderRadius: 6, border: "1px solid #E0DCD4", background: "transparent", color: "#A09A90", fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>?</button>
        </div>
      </div>);
    })}
    <button onClick={function() { onAsk(lang === "fr" ? "Propose d'autres optimisations de calendrier pour la semaine prochaine basees sur mes priorités." : "Suggest more calendar optimizations for next week based on my priorities."); }}
      style={{ padding: "10px 20px", borderRadius: 8, border: "1px solid #E0DCD4", background: "transparent", color: "#6A6560", fontSize: 12, cursor: "pointer", fontFamily: "var(--m)", marginTop: 4 }}>
      {lang === "fr" ? "Générer plus de suggestions →" : "Generate more suggestions →"}
    </button>

    <Hr />
    <Card detail={{ en: "AI analysis of your week — patterns, recommendations, and what to focus on next week.", fr: "Analyse IA de votre semaine — tendances, recommandations, et focus pour la semaine prochaine." }}
      q1={{ en: "What patterns do you see in my week?", fr: "Quelles tendances vois-tu dans ma semaine?" }}
      q2={{ en: "What should I prioritize next week?", fr: "Que devrais-je prioriser la semaine prochaine?" }} onAsk={onAsk}>
      <div style={{ fontSize: 14, color: "#3A3632" }}>{lang === "fr" ? "📊 Analyser ma semaine avec l'IA" : "📊 Analyze my week with AI"}</div>
    </Card>
    <div style={{ marginTop: 16 }}>
      <Card detail={{ en: "Generate a shareable 1-page summary for your coach, spouse, or board.", fr: "Générer un résumé d'une page a partager avec votre coach, conjoint ou conseil." }}
        q1={{ en: "Generate my weekly summary", fr: "Généré mon résumé hebdomadaire" }}
        q2={{ en: "What should I share with my coach?", fr: "Que devrais-je partager avec mon coach?" }} onAsk={onAsk}>
        <div style={{ fontSize: 14, color: "#3A3632" }}>{lang === "fr" ? "📤 Générer un résumé partageable" : "📤 Generate shareable summary"}</div>
      </Card>
    </div>
  </div>);
};

// ══════════════════════════════════════════════════════════════════════════
// COMING SOON PAGES — Preview cards for upcoming features
// ══════════════════════════════════════════════════════════════════════════
const ComingSoonPage = ({ title, icon, description, features, onAsk }) => { const lang = useLang();
  return (<div>
    <div style={{ fontSize: 26, fontWeight: 300, color: "#2A2622", marginBottom: 8, fontFamily: "var(--s)" }}>{title}</div>
    <div style={{ display: "inline-block", padding: "4px 12px", borderRadius: 6, background: "#2A2622", color: "#C4964A", fontSize: 10, fontFamily: "var(--m)", letterSpacing: 2, marginBottom: 28 }}>{lang === "fr" ? "BIENTOT DISPONIBLE" : "COMING SOON"}</div>

    <div style={{ padding: "24px 22px", borderRadius: 14, background: "linear-gradient(135deg, #FAF8F4 0%, #F0EDE6 100%)", border: "1px solid #E8E4DE", marginBottom: 24 }}>
      <div style={{ fontSize: 32, marginBottom: 12 }}>{icon}</div>
      <div style={{ fontSize: 15, color: "#3A3632", lineHeight: 1.6, marginBottom: 20 }}>{tx(description, lang)}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {features.map(function(f, i) { return (<div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
          <div style={{ width: 20, height: 20, borderRadius: 5, background: "#E8E4DE", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "#8A8478", flexShrink: 0, marginTop: 1 }}>✓</div>
          <div style={{ fontSize: 13, color: "#5A5650", lineHeight: 1.5 }}>{tx(f, lang)}</div>
        </div>); })}
      </div>
    </div>

    <button onClick={function() { onAsk(lang === "fr" ? "Parle-moi de cette fonctionnalité et comment elle pourrait m'aider." : "Tell me about this feature and how it could help me."); }}
      style={{ padding: "12px 24px", borderRadius: 8, border: "none", background: "#2A2622", color: "#FDFBF7", fontSize: 13, cursor: "pointer", fontFamily: "var(--m)" }}>
      {lang === "fr" ? "En savoir plus →" : "Learn more →"}
    </button>
  </div>);
};

// ══════════════════════════════════════════════════════════════════════════
// DECISION JOURNAL — Working module
// ══════════════════════════════════════════════════════════════════════════
const DecisionsPage = ({ onAsk }) => { const lang = useLang();
  var exampleDecisions = [
    { id: 1, date: "Mar 7", decision: { en: "Trim STX position from 38% to 25%", fr: "Réduire la position STX de 38% à 25%" }, options: { en: "A) Trim now B) Wait for earnings C) Gradual trim over 2 weeks", fr: "A) Réduire maintenant B) Attendre les résultats C) Réduction progressive sur 2 semaines" }, stakes: { en: "High — concentration risk vs. potential upside", fr: "Élevé — risque de concentration vs potentiel de hausse" }, gut: { en: "I know I should trim but I keep hoping it goes higher", fr: "Je sais que je devrais réduire mais j'espère que ça monte encore" }, confidence: 6, status: "pending", domain: "wealth", timing: { en: "This week", fr: "Cette semaine" } },
    { id: 2, date: "Mar 4", decision: { en: "Accept advisory role at AI startup — 5h/month", fr: "Accepter rôle advisory startup IA — 5h/mois" }, options: { en: "A) Accept with equity B) Decline — too many commitments C) Counter with 5h/month cap", fr: "A) Accepter avec équité B) Décliner — trop d'engagements C) Contre-offrir 5h/mois max" }, stakes: { en: "Medium — time commitment vs. network expansion", fr: "Moyen — engagement temps vs expansion réseau" }, gut: { en: "Excited but worried about bandwidth", fr: "Enthousiaste mais inquiet pour la bande passante" }, confidence: 7, status: "decided", outcome: { en: "Accepted with 5h/month cap", fr: "Accepté avec plafond de 5h/mois" }, domain: "pro", timing: { en: "2+ weeks ago", fr: "Il y a 2+ semaines" } },
    { id: 3, date: "Feb 28", decision: { en: "Give direct feedback to underperforming team lead", fr: "Donner un feedback direct à un chef d'équipe sous-performant" }, options: { en: "A) Direct conversation this week B) Wait for quarterly review C) Delegate to their manager", fr: "A) Conversation directe cette semaine B) Attendre la revue trimestrielle C) Déléguer à leur gestionnaire" }, stakes: { en: "High — team morale and project delivery at risk", fr: "Élevé — moral d'équipe et livraison de projet à risque" }, gut: { en: "I keep postponing because I hate these conversations", fr: "Je repousse parce que je déteste ces conversations" }, confidence: 4, status: "pending", domain: "pro", timing: { en: "2+ weeks ago", fr: "Il y a 2+ semaines" } },
  ];

  var [decisions, setDecisions] = useState(exampleDecisions);
  var [showForm, setShowForm] = useState(false);
  var [form, setForm] = useState({ decision: "", options: "", stakes: "", gut: "", confidence: 5, timing: "" });

  var addDecision = function() {
    if (!form.decision.trim()) return;
    var timingLabels = { today: { en: "Today", fr: "Aujourd'hui" }, week: { en: "This week", fr: "Cette semaine" }, lastweek: { en: "Last week", fr: "La semaine dernière" }, older: { en: "2+ weeks ago", fr: "Il y a 2+ semaines" } };
    var newD = { id: Date.now(), date: new Date().toLocaleDateString("en", { month: "short", day: "numeric" }), decision: { en: form.decision, fr: form.decision }, options: { en: form.options, fr: form.options }, stakes: { en: form.stakes, fr: form.stakes }, gut: { en: form.gut, fr: form.gut }, confidence: form.confidence, status: "pending", domain: "pro", timing: form.timing ? timingLabels[form.timing] || null : null };
    setDecisions(function(p) { return [newD].concat(p); });
    setForm({ decision: "", options: "", stakes: "", gut: "", confidence: 5, timing: "" });
    setShowForm(false);
  };

  var confColor = function(c) { return c >= 7 ? "#6B9B5E" : c >= 4 ? "#C4964A" : "#B85C4A"; };

  return (<div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
      <div style={{ fontSize: 26, fontWeight: 300, color: "#2A2622", fontFamily: "var(--s)" }}>{lang === "fr" ? "Journal de décisions" : "Decision Journal"}</div>
      <button onClick={function() { setShowForm(!showForm); }} style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: showForm ? "#E8E4DE" : "#2A2622", color: showForm ? "#2A2622" : "#FDFBF7", fontSize: 12, cursor: "pointer", fontFamily: "var(--m)" }}>
        {showForm ? "✕" : (lang === "fr" ? "+ Nouvelle" : "+ New")}
      </button>
    </div>

    {/* New décision form */}
    {showForm && (<div style={{ padding: "20px", borderRadius: 14, background: "#FAF8F4", border: "1px solid #E8E4DE", marginBottom: 24 }}>
      <div style={{ fontSize: 11, letterSpacing: 2, color: "#A09A90", fontFamily: "var(--m)", marginBottom: 14, textTransform: "uppercase" }}>{lang === "fr" ? "Nouvelle decision" : "New decision"}</div>
      {[
        { key: "decision", label: { en: "What's the decision?", fr: "Quelle est la decision?" }, ph: { en: "e.g. Should I invest in this AI startup?", fr: "ex. Devrais-je investir dans cette startup IA?" } },
        { key: "options", label: { en: "What are my options?", fr: "Quelles sont mes options?" }, ph: { en: "e.g. A) Invest $50K B) Pass C) Ask for better terms", fr: "ex. A) Investir 50K$ B) Passer C) Demander de meilleures conditions" } },
        { key: "stakes", label: { en: "What's at stake?", fr: "Qu'est-ce qui est en jeu?" }, ph: { en: "e.g. High — could be a 10x return or total loss", fr: "ex. Élevé — potentiel de 10x ou perte totale" } },
        { key: "gut", label: { en: "What does your gut say?", fr: "Que dit votre instinct?" }, ph: { en: "e.g. I'm excited but the team is unproven", fr: "ex. Je suis enthousiaste mais l'équipe n'a pas fait ses preuves" } },
      ].map(function(f) { return (<div key={f.key} style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 12, color: "#5A5650", marginBottom: 4, fontWeight: 500 }}>{tx(f.label, lang)}</div>
        <input value={form[f.key]} onChange={function(e) { var n = Object.assign({}, form); n[f.key] = e.target.value; setForm(n); }}
          placeholder={tx(f.ph, lang)} style={{ width: "100%", padding: "10px 14px", borderRadius: 8, border: "1px solid #E0DCD4", background: "#FFF", fontSize: 13, outline: "none", color: "#2A2622", fontFamily: "var(--b)" }} />
      </div>); })}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 12, color: "#5A5650", marginBottom: 8, fontWeight: 500 }}>{lang === "fr" ? "Niveau de confiance" : "Confidence level"}</div>
        <div style={{ display: "flex", gap: 6 }}>
          {[1,2,3,4,5,6,7,8,9,10].map(function(n) { return (<button key={n} onClick={function() { setForm(Object.assign({}, form, { confidence: n })); }}
            style={{ width: 30, height: 30, borderRadius: 6, border: "none", cursor: "pointer", fontSize: 12, fontFamily: "var(--m)", background: form.confidence === n ? confColor(n) : "#E8E4DE", color: form.confidence === n ? "#FFF" : "#8A8478", transition: "all 0.15s" }}>
            {n}
          </button>); })}
        </div>
      </div>
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 12, color: "#5A5650", marginBottom: 8, fontWeight: 500 }}>{lang === "fr" ? "Quand avez-vous commencé à y réfléchir?" : "When did you start thinking about this?"}</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[
            { v: "today", l: { en: "Today", fr: "Aujourd'hui" } },
            { v: "week", l: { en: "This week", fr: "Cette semaine" } },
            { v: "lastweek", l: { en: "Last week", fr: "Semaine dernière" } },
            { v: "older", l: { en: "2+ weeks", fr: "2+ semaines" } },
          ].map(function(opt) { return (<button key={opt.v} onClick={function() { setForm(Object.assign({}, form, { timing: form.timing === opt.v ? "" : opt.v })); }}
            style={{ padding: "7px 14px", borderRadius: 6, border: "none", cursor: "pointer", fontSize: 12, fontFamily: "var(--m)", background: form.timing === opt.v ? "#2A2622" : "#E8E4DE", color: form.timing === opt.v ? "#FFF" : "#8A8478", transition: "all 0.15s" }}>
            {tx(opt.l, lang)}
          </button>); })}
        </div>
        <div style={{ fontSize: 10, color: "#B5AFA5", marginTop: 6, fontStyle: "italic" }}>{lang === "fr" ? "Optionnel — aide l'IA à mesurer votre vitesse de décision" : "Optional — helps the AI measure your decision speed"}</div>
      </div>
      <button onClick={addDecision} disabled={!form.decision.trim()} style={{ padding: "12px 24px", borderRadius: 8, border: "none", background: form.decision.trim() ? "#2A2622" : "#D8D4CC", color: "#FDFBF7", fontSize: 13, cursor: form.decision.trim() ? "pointer" : "default", fontFamily: "var(--m)" }}>
        {lang === "fr" ? "Enregistrer →" : "Log décision →"}
      </button>
    </div>)}

    {/* Pattern insight — 4-step format */}
    <div style={{ padding: "16px 18px", borderRadius: 10, background: "#F0EDE6", border: "1px solid #E0DCD4", marginBottom: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <span style={{ fontSize: 14, flexShrink: 0 }}>📊</span>
        <div style={{ fontSize: 12, color: "#2A2622", fontWeight: 500 }}>{lang === "fr" ? "Tendance détectée" : "Pattern detected"}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 12, lineHeight: 1.55 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}><span style={{ color: "#3A6B8A", fontFamily: "var(--m)", fontSize: 10, fontWeight: 600, flexShrink: 0, marginTop: 2 }}>1</span><span style={{ color: "#5A5650" }}>{lang === "fr" ? "Vos décisions financières ont une confiance moyenne de 6.5/10 et se résolvent en moins de 48h. Vos décisions interpersonnelles : 4/10, durée moyenne 11+ jours." : "Your financial decisions average 6.5/10 confidence and resolve within 48 hours. Your people decisions: 4/10, average duration 11+ days."}</span></div>
        <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}><span style={{ color: "#B8860B", fontFamily: "var(--m)", fontSize: 10, fontWeight: 600, flexShrink: 0, marginTop: 2 }}>2</span><span style={{ color: "#5A5650" }}>{lang === "fr" ? "Le délai n'est pas de la prudence — c'est de l'évitement. Votre confiance baisse avec le temps, pas l'inverse." : "The delay isn't caution — it's avoidance. Your confidence drops with time, it doesn't improve."}</span></div>
        <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}><span style={{ color: "#8B4513", fontFamily: "var(--m)", fontSize: 10, fontWeight: 600, flexShrink: 0, marginTop: 2 }}>3</span><span style={{ color: "#5A5650" }}>{lang === "fr" ? "1 décision interpersonnelle est en attente depuis 12+ jours. Chaque semaine de délai ajoute de la charge mentale." : "1 people decision has been pending 12+ days. Each week of delay adds mental load without improving the outcome."}</span></div>
        <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}><span style={{ color: "#6B9B5E", fontFamily: "var(--m)", fontSize: 10, fontWeight: 600, flexShrink: 0, marginTop: 2 }}>→</span><span style={{ color: "#3A3632", fontWeight: 500 }}>{lang === "fr" ? "Résolvez votre décision la plus ancienne cette semaine. Pas plus de réflexion — une conversation." : "Resolve your oldest pending decision this week. Not more thinking — one conversation."}</span></div>
      </div>
    </div>

    {/* Decision cards */}
    <Lbl>{lang === "fr" ? "Décisions récentes" : "Recent decisions"}</Lbl>
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {decisions.map(function(d) { return (<div key={d.id} onClick={function() { onAsk(tx(d.decision, lang) + " — " + tx(d.options, lang)); }}
        style={{ padding: "16px 18px", borderRadius: 12, background: "#FAF8F4", border: "1px solid #E8E4DE", cursor: "pointer" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
          <div style={{ fontSize: 14, color: "#2A2622", fontWeight: 500, flex: 1, lineHeight: 1.4 }}>{tx(d.decision, lang)}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0, marginLeft: 12 }}>
            <div style={{ width: 24, height: 24, borderRadius: 6, background: confColor(d.confidence) + "18", border: "1px solid " + confColor(d.confidence) + "40", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: confColor(d.confidence), fontFamily: "var(--m)", fontWeight: 600 }}>{d.confidence}</div>
          </div>
        </div>
        <div style={{ fontSize: 12, color: "#8A8478", lineHeight: 1.5, marginBottom: 6 }}>{tx(d.options, lang)}</div>
        <div style={{ fontSize: 11, color: "#A09A90", fontStyle: "italic", marginBottom: 8 }}>"{tx(d.gut, lang)}"</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ fontSize: 10, color: "#A09A90", fontFamily: "var(--m)" }}>{d.date}</span>
            <span style={{ fontSize: 10, color: "#A09A90", fontFamily: "var(--m)", textTransform: "uppercase" }}>{d.domain}</span>
            {d.timing && <span style={{ fontSize: 9, color: "#8A8478", fontFamily: "var(--m)", padding: "1px 6px", background: "#EAE6DE", borderRadius: 3 }}>{tx(d.timing, lang)}</span>}
          </div>
          <span style={{ fontSize: 10, padding: "2px 8px", borderRadius: 4, background: d.status === "decided" ? "#E8F0E4" : "#FFF8F0", color: d.status === "decided" ? "#6B9B5E" : "#C4964A", fontFamily: "var(--m)" }}>
            {d.status === "decided" ? (lang === "fr" ? "décidée" : "decided") : (lang === "fr" ? "en cours" : "pending")}
          </span>
        </div>
        {d.outcome && <div style={{ marginTop: 8, padding: "8px 10px", borderRadius: 6, background: "#E8F0E4", fontSize: 12, color: "#3A5A32" }}>→ {tx(d.outcome, lang)}</div>}
      </div>); })}
    </div>
    <Hr />
    <Card detail={{ en: "AI reviews all your decisions and finds patterns.", fr: "L'IA analyse toutes vos décisions et trouve des tendances." }}
      q1={{ en: "What patterns do you see in my decisions?", fr: "Quelles tendances vois-tu dans mes décisions?" }}
      q2={{ en: "Where am I most indecisive and why?", fr: "Ou suis-je le plus indecis et pourquoi?" }} onAsk={onAsk}>
      <div style={{ fontSize: 14, color: "#3A3632" }}>{lang === "fr" ? "🔍 Analyser mes tendances décisionnelles" : "🔍 Analyze my decision patterns"}</div>
    </Card>
  </div>);
};

// ══════════════════════════════════════════════════════════════════════════
// SHADOW BOARD — 3 AI Advisors
// ══════════════════════════════════════════════════════════════════════════
const ShadowBoardPage = ({ onAsk, profile, userName }) => { const lang = useLang();
  var defaultAdvisors = [
    { id: "optimist", name: { en: "The Optimist", fr: "L'Optimiste" }, icon: "☀️", style: { en: "Sees upside, speed, and opportunity. Asks 'what's the best case?' Pushes toward action.", fr: "Voit le potentiel, la vitesse, l'opportunité. Demande 'quel est le meilleur scenario?' Pousse a l'action." }, color: "#6B9B5E" },
    { id: "skeptic", name: { en: "The Skeptic", fr: "Le Sceptique" }, icon: "🔍", style: { en: "Finds risks, blind spots, and second-order effects. Asks 'what could go wrong?' Protects from mistakes.", fr: "Trouve les risques, angles morts et effets secondaires. Demande 'qu'est-ce qui pourrait mal tourner?'" }, color: "#B85C4A" },
    { id: "operator", name: { en: "The Operator", fr: "L'Operateur" }, icon: "⚙️", style: { en: "Focuses on execution, resources, and timeline. Asks 'how do we actually do this?' Turns ideas into plans.", fr: "Se concentre sur l'exécution, les ressources et le calendrier. Demande 'comment on fait concretement?'" }, color: "#5A8BAF" },
  ];

  var [question, setQuestion] = useState("");
  var [responses, setResponses] = useState(null);
  var [loading, setLoading] = useState(false);

  var askBoard = async function() {
    if (!question.trim() || loading) return;
    setLoading(true);
    setResponses(null);

    var sys = "You are simulating 3 advisors for " + (userName || "the user") + ". " + (lang === "fr" ? "Respond in French." : "") + " Return ONLY valid JSON, no markdown, no backticks. Format: {\"optimist\": \"2-3 paragraphs from the Optimist perspective — sees upside, pushes toward action\", \"skeptic\": \"2-3 paragraphs from the Skeptic — finds risks, blind spots, what could go wrong\", \"operator\": \"2-3 paragraphs from the Operator — exécution plan, resources needed, timeline, practical steps\"}";

    try {
      var controller = new AbortController();
      var timeoutId = setTimeout(function() { controller.abort(); }, 15000);
      var res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json", "x-api-key": (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_ANTHROPIC_API_KEY) || "", "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 2000, system: sys, messages: [{ role: "user", content: question }] }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        var data = await res.json();
        var text = "";
        if (data.content) { for (var i = 0; i < data.content.length; i++) { if (data.content[i].type === "text") text += data.content[i].text; } }
        var clean = text.replace(/```json|```/g, "").trim();
        var parsed = JSON.parse(clean);
        setResponses(parsed);
      } else {
        // Fallback demo responses
        setResponses({
          optimist: lang === "fr" ? "C'est une opportunité rare. Le timing est bon, le marché est la, et vous avez les competences pour l'executer. Les risques sont réels mais gereables. Je recommande d'avancer rapidement — l'avantage du premier arrivant est crucial ici. Chaque semaine d'hesitation est une semaine ou quelqu'un d'autre construit la même chose." : "This is a rare opportunity. The timing is right, the market is there, and you have the skills to execute. Risks are real but manageable. I recommend moving fast — first-mover advantage matters here. Every week of hesitation is a week someone else is building the same thing.",
          skeptic: lang === "fr" ? "Ralentissez. Trois preoccupations: 1) Avez-vous valide que des gens paieront pour ca? 2) Votre bande passante est deja limitee — ajouter ça signifie abandonner autre chose. 3) Le marché est plus encombre que vous ne le pensez. Avant d'investir plus de temps, parlez a 5 clients potentiels et demandez-leur s'ils sortiraient leur carte de credit aujourd'hui." : "Slow down. Three concerns: 1) Have you validated people will pay for this? 2) Your bandwidth is already stretched — adding this means dropping something else. 3) The market is more crowded than you think. Before investing more time, talk to 5 potential customers and ask if they'd pull out their credit card today.",
          operator: lang === "fr" ? "Voici comment j'executerais: Semaine 1 — MVP avec 3 fonctionnalités clés seulement. Semaine 2 — 5 beta testeurs de votre reseau (gratuit, 30 min d'onboarding chacun). Semaine 3 — iterer selon les retours, corriger les points de friction. Semaine 4 — lancer a 10 utilisateurs payants a 199$/mois. Budget: 0$ en infra (Vercel gratuit + API Claude ~50$/mois). Risque principal: votre temps. Allouez 2h/jour max et protègez le reste." : "Here's how I'd execute: Week 1 — MVP with 3 core features only. Week 2 — 5 beta testers from your network (free, 30 min onboarding each). Week 3 — iterate on feedback, fix friction points. Week 4 — launch to 10 paying users at $199/mo. Budget: $0 on infra (Vercel free + Claude API ~$50/mo). Main risk: your time. Allocate 2h/day max and protect the rest.",
        });
      }
    } catch (err) {
      setResponses({
        optimist: lang === "fr" ? "Foncez. Le potentiel dépasse les risques. Vous avez l'avantage competitif." : "Go for it. Upside outweighs risks. You have the competitive edge.",
        skeptic: lang === "fr" ? "Attendez. Validez d'abord. Parlez a 5 clients potentiels avant d'investir plus." : "Wait. Validate first. Talk to 5 potential customers before investing more.",
        operator: lang === "fr" ? "4 semaines pour un MVP. 5 beta testeurs. Iterer. Lancer. Budget minimal." : "4 weeks to MVP. 5 beta testers. Iterate. Launch. Minimal budget.",
      });
    }
    setLoading(false);
  };

  return (<div>
    <div style={{ fontSize: 26, fontWeight: 300, color: "#2A2622", marginBottom: 6, fontFamily: "var(--s)" }}>Shadow Board</div>
    <div style={{ fontSize: 13, color: "#8A8478", marginBottom: 28, lineHeight: 1.5 }}>{lang === "fr" ? "3 conseillers IA analysent votre décision simultanement." : "3 AI advisors analyze your decision simultaneously."}</div>

    {/* Advisor cards */}
    <div style={{ display: "flex", gap: 8, marginBottom: 24, overflowX: "auto" }}>
      {defaultAdvisors.map(function(a) { return (<div key={a.id} style={{ flex: "1 1 0", minWidth: 140, padding: "12px 14px", borderRadius: 10, background: "#FAF8F4", border: "1px solid #E8E4DE" }}>
        <div style={{ fontSize: 20, marginBottom: 6 }}>{a.icon}</div>
        <div style={{ fontSize: 13, color: a.color, fontWeight: 500, marginBottom: 4 }}>{tx(a.name, lang)}</div>
        <div style={{ fontSize: 10, color: "#8A8478", lineHeight: 1.4 }}>{tx(a.style, lang)}</div>
      </div>); })}
    </div>

    {/* Input */}
    <Lbl>{lang === "fr" ? "Votre décision ou question" : "Your décision or question"}</Lbl>
    <textarea value={question} onChange={function(e) { setQuestion(e.target.value); }}
      placeholder={lang === "fr" ? "ex. Devrais-je investir 50K$ dans cette startup IA? Devrais-je quitter mon emploi pour lancer ma propre entreprise?" : "e.g. Should I invest $50K in this AI startup? Should I leave my job to start my own company?"}
      style={{ width: "100%", minHeight: 80, padding: "14px 16px", borderRadius: 10, border: "1px solid #E0DCD4", background: "#FFF", fontSize: 14, outline: "none", color: "#2A2622", fontFamily: "var(--b)", resize: "vertical", lineHeight: 1.6, marginBottom: 12 }} />
    <button onClick={askBoard} disabled={!question.trim() || loading}
      style={{ padding: "12px 28px", borderRadius: 8, border: "none", background: loading ? "#D8D4CC" : (question.trim() ? "#2A2622" : "#D8D4CC"), color: "#FDFBF7", fontSize: 13, cursor: question.trim() && !loading ? "pointer" : "default", fontFamily: "var(--m)", marginBottom: 28 }}>
      {loading ? (lang === "fr" ? "Consultation en cours..." : "Consulting advisors...") : (lang === "fr" ? "Consulter le conseil →" : "Consult the board →")}
    </button>

    {/* Loading animation */}
    {loading && (<div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
      {defaultAdvisors.map(function(a) { return (<div key={a.id} style={{ flex: "1 1 0", minWidth: 140, padding: "20px 16px", borderRadius: 12, background: "#FAF8F4", border: "1px solid #E8E4DE", textAlign: "center" }}>
        <div style={{ fontSize: 18, marginBottom: 8 }}>{a.icon}</div>
        <div style={{ fontSize: 11, color: "#A09A90", fontFamily: "var(--m)" }}><span className="dotpulse">●</span> <span className="dotpulse" style={{ animationDelay: "0.2s" }}>●</span> <span className="dotpulse" style={{ animationDelay: "0.4s" }}>●</span></div>
      </div>); })}
    </div>)}

    {/* Responses — 3 panels */}
    {responses && (<div>
      <Lbl>{lang === "fr" ? "Analyse du conseil" : "Board analysis"}</Lbl>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {defaultAdvisors.map(function(a) {
          var text = responses[a.id] || "";
          return (<div key={a.id} style={{ padding: "18px 20px", borderRadius: 14, background: "#FAF8F4", borderLeft: "4px solid " + a.color }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <span style={{ fontSize: 18 }}>{a.icon}</span>
              <span style={{ fontSize: 14, color: a.color, fontWeight: 500 }}>{tx(a.name, lang)}</span>
            </div>
            <div style={{ fontSize: 13, color: "#3A3632", lineHeight: 1.65, whiteSpace: "pre-wrap" }}>{text}</div>
            <button onClick={function() { onAsk(tx(a.name, lang) + ": " + text); }}
              style={{ marginTop: 10, fontSize: 11, color: "#A09A90", background: "#E8E4DE", border: "none", borderRadius: 6, padding: "5px 12px", cursor: "pointer", fontFamily: "var(--m)" }}>
              {lang === "fr" ? "Approfondir →" : "Go deeper →"}
            </button>
          </div>);
        })}
      </div>
    </div>)}
  </div>);
};

const DealRoomPage = ({ onAsk }) => (<ComingSoonPage title="Deal Room" icon="🔍"
  description={{ en: "Paste a pitch deck, term sheet, or investment opportunity. Your Chief of Staff gives instant analysis: red flags, comparable deals, questions to ask, and negotiation leverage. Like having a VP of Strategy review every deal before you commit.", fr: "Collez un pitch deck, term sheet ou opportunité. Votre Chef de cabinet donne une analyse instantanee: signaux d'alarme, deals comparables, questions a poser, et leviers de négociation." }}
  features={[
    { en: "Instant red flag detection on pitch decks and term sheets", fr: "Détection instantanee des signaux d'alarme sur pitch decks et term sheets" },
    { en: "Comparable deal analysis from market data", fr: "Analyse de deals comparables a partir de donnees du marché" },
    { en: "Auto-generated due diligence question list", fr: "Liste de questions de due diligence auto-générée" },
    { en: "Negotiation playbook: what to push on, what to accept", fr: "Guide de négociation: sur quoi insister, quoi accepter" },
  ]} onAsk={onAsk} />);

const EnergyMapPage = ({ onAsk }) => (<ComingSoonPage title="Energy Map" icon="🔋"
  description={{ en: "Visual heat map of your week showing when you performed vs. when you drained. Correlated with your schedule, sleep, and meals. After 4 weeks: 'Your worst decisions happen on Tuesdays after back-to-back calls. Protect Tuesday afternoons.'", fr: "Carte thermique visuelle de votre semaine montrant quand vous performez vs quand vous vous épuiséz. Apres 4 semaines: 'Vos pires décisions arrivent les mardis apres des appels consecutifs.'" }}
  features={[
    { en: "Daily energy self-rating (10 seconds, builds powerful data)", fr: "Auto-evaluation quotidienne d'énergie (10 secondes, donnees puissantes)" },
    { en: "Correlation engine: links energy to schedule, food, and sleep", fr: "Moteur de correlation: lie l'énergie a l'agenda, l'alimentation et le sommeil" },
    { en: "Weekly pattern report: when to schedule hard vs. easy work", fr: "Rapport hebdomadaire: quand planifier le travail difficile vs facile" },
    { en: "Integrates with Apple Health / Oura for automatic tracking", fr: "Intégration Apple Health / Oura pour un suivi automatique" },
  ]} onAsk={onAsk} />);

const SettingsPage = ({ modules, setModules, lang, setLang, userName, setUserName, onRestart }) => {
  const [integrations, setIntegrations] = useState([
    { id: "gcal", name: "Google Calendar", icon: "📅", desc: { en: "Sync your schedule, conflicts, and meeting prep", fr: "Synchroniser agenda, conflits et préparation" }, connected: true, status: { en: "Connected — 12 events this week", fr: "Connecté — 12 événements cette semaine" }, detail: { en: "Unlocks: auto meeting prep briefs, schedule conflict alerts, energy-based task scheduling, and real-time daily moves adapted to your actual calendar.", fr: "Débloqué: briefs de préparation automatiques, alertes de conflits d'agenda, planification énergétique, et actions quotidiennes adaptees à votre vrai calendrier." } },
    { id: "outlook", name: "Outlook Calendar", icon: "📆", desc: { en: "Microsoft 365 calendar integration", fr: "Intégration calendrier Microsoft 365" }, connected: false, status: null },
    { id: "crm", name: "Contacts & CRM", icon: "👥", desc: { en: "Track relationships, last touchpoints, follow-up alerts", fr: "Suivre les relations, derniers contacts, alertes de suivi" }, connected: true, status: { en: "Connected — 48 contacts synced", fr: "Connecté — 48 contacts synchronises" } },
    { id: "gmail", name: "Gmail", icon: "✉️", desc: { en: "Flag emails needing response, surface who's waiting", fr: "Signaler les courriels en attente, qui attend votre réponse" }, connected: false, status: null },
    { id: "news", name: "News & Market Data", icon: "📰", desc: { en: "Real-time sector news and market intelligence", fr: "Nouvelles sectorielles et intelligence de marché en temps réel" }, connected: false, soon: true },
  ]);

  var toggleIntegration = function(idx) {
    var n = integrations.map(function(ig, i) { return i === idx ? Object.assign({}, ig, { connected: !ig.connected }) : ig; });
    setIntegrations(n);
  };

  return (<div>
    <div style={{ fontSize: 26, fontWeight: 300, color: "#2A2622", marginBottom: 28, fontFamily: "var(--s)" }}>{t("settings", lang)}</div>

    <Lbl>{t("userName", lang)}</Lbl>
    <input value={userName} onChange={function(e) { setUserName(e.target.value); }} style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid #E0DCD4", background: "#FFF", fontSize: 14, outline: "none", color: "#2A2622", width: "100%", maxWidth: 280, marginBottom: 24, fontFamily: "var(--b)" }} />
    <Hr />

    <Lbl>{t("language", lang)}</Lbl>
    <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>{[["en", "English"], ["fr", "Français"]].map(function(pair) { var code = pair[0]; var label = pair[1]; return (<button key={code} onClick={function() { setLang(code); }} style={{ padding: "10px 20px", borderRadius: 8, border: "1.5px solid " + (lang === code ? "#2A2622" : "#E0DCD4"), background: lang === code ? "#2A2622" : "transparent", color: lang === code ? "#FDFBF7" : "#6A6560", fontSize: 13, cursor: "pointer", transition: "all 0.15s" }}>{label}</button>); })}</div>
    <Hr />

    {/* Intégrations */}
    <Lbl>{lang === "fr" ? "Intégrations" : "Integrations"}</Lbl>
    <div style={{ fontSize: 13, color: "#8A8478", marginBottom: 16 }}>{lang === "fr" ? "Connectez vos outils pour une expérience personnalisée." : "Connect your tools for a tailored experience."}</div>
    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 24 }}>
      {integrations.map(function(ig, i) {
        return (<div key={ig.id} style={{ padding: "14px 16px", background: "#FAF8F4", borderRadius: 10, border: ig.connected ? "1.5px solid #6B9B5E40" : "1px solid #E8E4DE" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 20, width: 28, textAlign: "center" }}>{ig.icon}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, color: "#2A2622", fontWeight: 500 }}>{ig.name}</div>
              <div style={{ fontSize: 12, color: "#8A8478", marginTop: 2 }}>{tx(ig.desc, lang)}</div>
              {ig.connected && ig.status && <div style={{ fontSize: 11, color: "#6B9B5E", fontFamily: "var(--m)", marginTop: 4, display: "flex", alignItems: "center", gap: 5 }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#6B9B5E" }} />{tx(ig.status, lang)}
              </div>}
              {ig.connected && ig.detail && <div style={{ fontSize: 11, color: "#8A8478", marginTop: 6, lineHeight: 1.5, padding: "8px 10px", background: "#F0EDE6", borderRadius: 6 }}>
                {tx(ig.detail, lang)}
              </div>}
            </div>
            {ig.soon
              ? <span style={{ padding: "4px 10px", borderRadius: 6, background: "#E8E4DE", color: "#8A8478", fontSize: 10, fontFamily: "var(--m)", letterSpacing: 1 }}>{lang === "fr" ? "BIENTOT" : "SOON"}</span>
              : <button onClick={function() { toggleIntegration(i); }} style={{
                  padding: "6px 14px", borderRadius: 8, border: "none", cursor: "pointer",
                  background: ig.connected ? "#6B9B5E" : "#2A2622",
                  color: "#FFF", fontSize: 11, fontFamily: "var(--m)", letterSpacing: 0.5,
                  transition: "all 0.15s",
                }}>{ig.connected ? (lang === "fr" ? "Connecté ✓" : "Connected ✓") : (lang === "fr" ? "Connecter" : "Connect")}</button>
            }
          </div>
        </div>);
      })}
    </div>
    <Hr />

    {/* AI Autonomy Level */}
    <Lbl>{lang === "fr" ? "Niveau d'autonomie IA" : "AI Autonomy Level"}</Lbl>
    <div style={{ fontSize: 13, color: "#8A8478", marginBottom: 16, lineHeight: 1.55 }}>
      {lang === "fr"
        ? "Controlez ce que votre Chef de cabinet peut faire avec votre calendrier et vos outils."
        : "Control what your Chief of Staff can do with your calendar and tools."}
    </div>
    {[
      { level: "read", icon: "🔒", name: { en: "Read only", fr: "Lecture seule" }, desc: { en: "AI sees your calendar and data but never changes anything. You make all moves manually.", fr: "L'IA voit votre calendrier et vos donnees mais ne modifie jamais rien. Vous faites tous les changements manuellement." }, active: false },
      { level: "suggest", icon: "🔓", name: { en: "Suggest & approve", fr: "Suggèrer et approuver" }, desc: { en: "AI proposes calendar changes, meeting prep, and schedule optimizations. You approve each one before it happens.", fr: "L'IA propose des changements de calendrier, prep de réunions et optimisations. Vous approuvez chaque modification." }, active: true },
      { level: "auto", icon: "⚡", name: { en: "Full autonomy", fr: "Autonomie complete" }, desc: { en: "AI makes calendar changes automatically based on your rules and priorities. All changes are logged and reversible with one tap.", fr: "L'IA modifie votre calendrier automatiquement selon vos règles et priorités. Tous les changements sont traces et reversibles en un clic." }, active: false },
    ].map(function(tier) { return (<div key={tier.level} style={{
      padding: "14px 16px", borderRadius: 10, marginBottom: 8,
      background: tier.active ? "#FAF5EE" : "#FAF8F4",
      border: tier.active ? "1.5px solid #C4964A" : "1px solid #E8E4DE",
      cursor: "pointer", transition: "all 0.15s",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
        <span style={{ fontSize: 16 }}>{tier.icon}</span>
        <span style={{ fontSize: 14, color: "#2A2622", fontWeight: 500 }}>{tx(tier.name, lang)}</span>
        {tier.active && <span style={{ fontSize: 9, padding: "2px 8px", borderRadius: 4, background: "#C4964A", color: "#FFF", fontFamily: "var(--m)", letterSpacing: 1 }}>{lang === "fr" ? "ACTIF" : "ACTIVE"}</span>}
      </div>
      <div style={{ fontSize: 12, color: "#8A8478", lineHeight: 1.5, paddingLeft: 26 }}>{tx(tier.desc, lang)}</div>
    </div>); })}
    <div style={{ fontSize: 11, color: "#A09A90", fontFamily: "var(--m)", marginTop: 8, marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
      <span style={{ fontSize: 12 }}>🛡</span>
      {lang === "fr" ? "Tous les niveaux incluent un journal d'audit complet et un bouton annuler" : "All levels include a full audit log and one-tap undo"}
    </div>
    <Hr />

    <Lbl>{lang === "fr" ? "Modules actifs" : "Active Modules"}</Lbl>
    <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 20 }}>{modules.filter(function(m) { return m.enabled; }).map(function(mod) { return (<div key={mod.id} style={{ display: "flex", alignItems: "center", padding: "12px 14px", background: "#FAF8F4", borderRadius: 8, gap: 12 }}><span style={{ fontSize: 16, width: 24, textAlign: "center" }}>{mod.icon}</span><span style={{ flex: 1, fontSize: 14, color: "#3A3632" }}>{tx(mod.label, lang)}</span><span style={{ fontSize: 10, color: "#6B9B5E", fontFamily: "var(--m)" }}>{lang === "fr" ? "actif" : "active"}</span></div>); })}</div>

    <Lbl>{lang === "fr" ? "Feuille de route" : "Roadmap"}</Lbl>
    <div style={{ fontSize: 13, color: "#8A8478", marginBottom: 12, lineHeight: 1.55 }}>{lang === "fr" ? "Modules en développement. Votre feedback influence les priorités." : "Modules in development. Your feedback shapes priorities."}</div>
    <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 24 }}>{modules.filter(function(m) { return m.roadmap; }).map(function(mod) { return (<div key={mod.id} style={{ display: "flex", alignItems: "center", padding: "12px 14px", background: "#FAF8F4", borderRadius: 8, gap: 12, opacity: 0.7 }}><span style={{ fontSize: 16, width: 24, textAlign: "center" }}>{mod.icon}</span><span style={{ flex: 1, fontSize: 14, color: "#3A3632" }}>{tx(mod.label, lang)}</span><span style={{ padding: "3px 10px", borderRadius: 6, background: "#E8E4DE", color: "#8A8478", fontSize: 9, fontFamily: "var(--m)", letterSpacing: 1 }}>{"PHASE " + (mod.phase || "3")}</span></div>); })}</div>
    <Hr />

    <button onClick={onRestart} style={{ padding: "10px 20px", borderRadius: 8, border: "1.5px solid #E0DCD4", background: "transparent", color: "#8A8478", fontSize: 13, cursor: "pointer", fontFamily: "var(--m)" }}>{lang === "fr" ? "Relancer l'accueil" : "Restart onboarding"}</button>
  </div>);
};

const Dashboard = ({ initLang, initName, initModules, profile, aiContent, onRestart }) => {
  const [lang, setLang] = useState(initLang);
  const [userName, setUserName] = useState(initName);
  const [modules, setModules] = useState(initModules);
  const [sec, setSec] = useState("morning");
  const [chatOpen, setChatOpen] = useState(false);
  const [chatQ, setChatQ] = useState("");
  const [chatK, setChatK] = useState(0);
  const [fadeK, setFadeK] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [completedMoves, setCompletedMoves] = useState([false, false, false]);
  useEffect(() => { const c = () => setIsMobile(window.innerWidth < 700); c(); window.addEventListener("resize", c); return () => window.removeEventListener("resize", c); }, []);

  const D = aiContent;
  const openChat = (q) => { setChatQ(q); setChatK(k => k + 1); setChatOpen(true); };
  const go = (id) => { setSec(id); setFadeK(k => k + 1); setDrawerOpen(false); };
  const enabled = modules.filter(m => m.enabled);
  const ac = D.alerts ? D.alerts.filter(a => a.level === "alert" || a.level === "warn").length : 0;

  // Mobile: 4 core icons + more drawer
  var coreIds = ["morning", "decisions", "wealth", "reflect"];
  var coreModules = coreIds.map(function(id) { return enabled.find(function(m) { return m.id === id; }); }).filter(Boolean);
  var drawerModules = enabled.filter(function(m) { return coreIds.indexOf(m.id) === -1; });
  const pages = { morning: <MorningPage D={D} onAsk={openChat} userName={userName} completedMoves={completedMoves} setCompletedMoves={setCompletedMoves} />, family: <FamilyPage D={D} onAsk={openChat} />, wealth: <WealthPage D={D} onAsk={openChat} />, health: <HealthPage D={D} onAsk={openChat} />, pro: <ProPage D={D} onAsk={openChat} />, rel: <RelPage D={D} onAsk={openChat} />, ceobrief: <CEOBriefPage D={D} onAsk={openChat} userName={userName} />, decisions: <DecisionsPage onAsk={openChat} />, shadow: <ShadowBoardPage onAsk={openChat} profile={profile} userName={userName} />, dealroom: <DealRoomPage onAsk={openChat} />, energymap: <EnergyMapPage onAsk={openChat} />, score: <ScorePage D={D} onAsk={openChat} />, reflect: <ReflectPage D={D} onAsk={openChat} completedMoves={completedMoves} />, settings: <SettingsPage modules={modules} setModules={setModules} lang={lang} setLang={setLang} userName={userName} setUserName={setUserName} onRestart={onRestart} /> };

  return (<LangCtx.Provider value={lang}>
    <div style={{ display: "flex", flexDirection: isMobile ? "column" : "row", minHeight: "100vh", background: "#FDFBF7", fontFamily: "var(--b)", "--s": "'Cormorant Garamond', Georgia, serif", "--b": "'DM Sans', 'Helvetica Neue', sans-serif", "--m": "'JetBrains Mono', 'SF Mono', monospace" }}>
      {!isMobile && (<nav style={{ width: 54, minHeight: "100vh", background: "#F5F1EA", borderRight: "1px solid #E8E4DE", display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 18, gap: 2, flexShrink: 0, position: "sticky", top: 0, height: "100vh" }}>
        <div style={{ width: 26, height: 26, borderRadius: 6, background: "#2A2622", color: "#FDFBF7", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 600, fontFamily: "var(--m)", marginBottom: 14 }}>{userName.charAt(0).toUpperCase()}</div>
        {enabled.map(s => (<button key={s.id} onClick={() => go(s.id)} title={tx(s.label, lang)} style={{ width: 36, height: 36, borderRadius: 7, border: "none", cursor: "pointer", background: sec === s.id ? "#E8E4DE" : "transparent", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.15s", position: "relative" }}>{s.icon}{s.id === "morning" && ac > 0 && <span style={{ position: "absolute", top: 4, right: 4, width: 7, height: 7, borderRadius: "50%", background: "#B85C4A" }} />}</button>))}
        <div style={{ flex: 1 }} />
        <button onClick={() => go("settings")} title={t("settings", lang)} style={{ width: 36, height: 36, borderRadius: 7, border: "none", cursor: "pointer", background: sec === "settings" ? "#E8E4DE" : "transparent", color: sec === "settings" ? "#2A2622" : "#A09A90", fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 4 }}>⚙</button>
        <button onClick={() => chatOpen ? setChatOpen(false) : openChat(null)} title={t("chiefOfStaff", lang)} style={{ width: 36, height: 36, borderRadius: 7, border: "none", cursor: "pointer", background: chatOpen ? "#2A2622" : "transparent", color: chatOpen ? "#FDFBF7" : "#A09A90", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 18, fontFamily: "var(--m)", fontWeight: 600 }}>AI</button>
      </nav>)}
      <main style={{ flex: 1, maxWidth: isMobile ? "100%" : 620, padding: isMobile ? "20px 16px 100px" : "36px 44px 80px", marginRight: !isMobile && chatOpen ? 400 : 0, transition: "margin-right 0.3s" }}>
        <div key={fadeK} style={{ animation: "fadeIn 0.2s ease" }}>{pages[sec]}</div></main>
      {/* Mobile: 4+1 bottom bar */}
      {isMobile && (<nav style={{ position: "fixed", bottom: 0, left: 0, right: 0, height: 60, background: "#F5F1EA", borderTop: "1px solid #E8E4DE", display: "flex", alignItems: "center", justifyContent: "space-around", zIndex: 100, padding: "0 12px" }}>
        {coreModules.map(function(s) { var active = sec === s.id && !drawerOpen; return (<button key={s.id} onClick={function() { go(s.id); }} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, background: "none", border: "none", cursor: "pointer", padding: "4px 6px", position: "relative" }}>
          <span style={{ fontSize: 20, opacity: active ? 1 : 0.45, transition: "opacity 0.15s" }}>{s.icon}</span>
          <span style={{ fontSize: 8, color: active ? "#2A2622" : "#A09A90", fontFamily: "var(--m)", letterSpacing: 0.5 }}>{tx(s.label, lang).split(" ")[0]}</span>
          {s.id === "morning" && ac > 0 && <span style={{ position: "absolute", top: 2, right: 2, width: 6, height: 6, borderRadius: "50%", background: "#B85C4A" }} />}
        </button>); })}
        <button onClick={function() { setDrawerOpen(!drawerOpen); }} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, background: "none", border: "none", cursor: "pointer", padding: "4px 6px" }}>
          <span style={{ fontSize: 16, opacity: drawerOpen ? 1 : 0.45, letterSpacing: 2, transition: "opacity 0.15s" }}>•••</span>
          <span style={{ fontSize: 8, color: drawerOpen ? "#2A2622" : "#A09A90", fontFamily: "var(--m)", letterSpacing: 0.5 }}>{lang === "fr" ? "Plus" : "More"}</span>
        </button>
      </nav>)}

      {/* Mobile drawer overlay */}
      {isMobile && drawerOpen && (<>
        <div onClick={function() { setDrawerOpen(false); }} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", zIndex: 150, animation: "fadeIn 0.2s ease" }} />
        <div style={{ position: "fixed", bottom: 60, left: 0, right: 0, background: "#FDFBF7", borderTop: "1px solid #E8E4DE", borderRadius: "16px 16px 0 0", zIndex: 160, padding: "16px 16px 20px", maxHeight: "55vh", overflowY: "auto", animation: "drawerUp 0.25s ease" }}>
          <div style={{ width: 36, height: 4, borderRadius: 2, background: "#D8D4CC", margin: "0 auto 14px" }} />
          <div style={{ fontSize: 10, letterSpacing: 2, color: "#A09A90", fontFamily: "var(--m)", marginBottom: 12, textTransform: "uppercase" }}>{lang === "fr" ? "Tous les modules" : "All modules"}</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            {drawerModules.map(function(m) {
              var active = sec === m.id;
              return (<button key={m.id} onClick={function() { go(m.id); }}
                style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "14px 6px", borderRadius: 12, border: active ? "1.5px solid #C4964A" : "1px solid #E8E4DE", background: active ? "#FAF5EE" : "#FAF8F4", cursor: "pointer" }}>
                <span style={{ fontSize: 22 }}>{m.icon}</span>
                <span style={{ fontSize: 9, color: "#3A3632", fontFamily: "var(--m)", textAlign: "center", lineHeight: 1.3 }}>{tx(m.label, lang)}</span>
              </button>);
            })}
            <button onClick={function() { go("settings"); }}
              style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "14px 6px", borderRadius: 12, border: sec === "settings" ? "1.5px solid #C4964A" : "1px solid #E8E4DE", background: sec === "settings" ? "#FAF5EE" : "#FAF8F4", cursor: "pointer" }}>
              <span style={{ fontSize: 22 }}>⚙️</span>
              <span style={{ fontSize: 9, color: "#3A3632", fontFamily: "var(--m)" }}>{t("settings", lang)}</span>
            </button>
            <button onClick={function() { setDrawerOpen(false); openChat(null); }}
              style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "14px 6px", borderRadius: 12, border: "1px solid #2A2622", background: "#2A2622", cursor: "pointer" }}>
              <span style={{ fontSize: 14, color: "#C4964A", fontFamily: "var(--m)", fontWeight: 600 }}>AI</span>
              <span style={{ fontSize: 9, color: "#E8E4DE", fontFamily: "var(--m)" }}>{lang === "fr" ? "Chef" : "Chief"}</span>
            </button>
          </div>
        </div>
      </>)}
      {chatOpen && <Chat key={chatK} section={sec} initialQ={chatQ} onClose={() => setChatOpen(false)} lang={lang} userName={userName} profile={profile} isMobile={isMobile} dashData={D} completedMoves={completedMoves} />}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500&family=DM+Sans:wght@300;400;500&family=JetBrains+Mono:wght@300;400&display=swap');
        @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes shimmerMove { 0% { transform: translateX(-100%); } 100% { transform: translateX(200%); } }
        @keyframes slideIn { from { opacity: 0; transform: translateX(16px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes drawerUp { from { opacity: 0; transform: translateY(40px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes dotPulse { 0%,100% { opacity: 0.3; } 50% { opacity: 1; } }
        .dotpulse { color: #A09A90; font-size: 10px; animation: dotPulse 1.2s infinite; display: inline-block; }
        * { box-sizing: border-box; margin: 0; }
        button:hover { opacity: 0.8; }
        ::selection { background: #E8E4DE; }
        textarea::placeholder, input::placeholder { color: #C0BAB0; }
        @media (max-width: 699px) { .streaks-grid { grid-template-columns: 1fr 1fr !important; } }
      `}</style>
    </div>
  </LangCtx.Provider>);
};

const LOADING_CONTENT = { en: [
  { type: "provoke", icon: "🪞", text: "The last time you said 'I'll do it tomorrow' — how many tomorrows ago was that?" },
  { type: "fact", icon: "💀", text: "Jeff Bezos makes every major decision before 10am. By noon, he considers his day over. What are you doing before 10?" },
  { type: "surprise", icon: "🧊", text: "Your brain uses 20% of your daily energy. If you haven't eaten well or slept well, you're making decisions with a half-charged battery." },
  { type: "provoke", icon: "🔥", text: "You have roughly 4,000 weeks to live. On average, 2,000 are already gone. What are you doing with the ones left?" },
  { type: "surprise", icon: "🎰", text: "Warren Buffett attributes his success to reading 500 pages a day. Most CEOs read less than 5. Your Chief of Staff reads everything for you." },
  { type: "provoke", icon: "🫠", text: "The person you haven't called back in 30+ days? They noticed. They just didn't say anything. Yet." },
  { type: "fact", icon: "🧲", text: "Executives who journal daily are 42% more likely to achieve their goals. You're about to start tonight — without even trying." },
  { type: "surprise", icon: "🎭", text: "Your calendar shows what you said yes to. Your Chief of Staff shows you what you should have said no to." },
  { type: "provoke", icon: "⏳", text: "If your kids are 10, you have about 400 weekends left before they leave. Four hundred. Are you counting?" },
  { type: "fact", icon: "🧪", text: "Decision fatigue is real: judges grant parole 65% of the time after a meal break, and near 0% just before. Timing changes everything." },
], fr: [
  { type: "provoke", icon: "🪞", text: "La dernière fois que vous avez dit « je le ferai demain » — c'était il y a combien de demains?" },
  { type: "fact", icon: "💀", text: "Jeff Bezos prend toutes ses grandes décisions avant 10h. À midi, il considère sà journée terminée. Et vous, que faites-vous avant 10h?" },
  { type: "surprise", icon: "🧊", text: "Votre cerveau utilise 20% de votre énergie quotidienne. Si vous n'avez pas bien mangé ou dormi, vous décidez avec une batterie à moitié vide." },
  { type: "provoke", icon: "🔥", text: "Vous avez environ 4 000 semaines à vivre. En moyenne, 2 000 sont déjà passées. Que faites-vous des restantes?" },
  { type: "surprise", icon: "🎰", text: "Warren Buffett attribue son succès à la lecture de 500 pages par jour. La plupart des PDG en lisent moins de 5. Votre Chef de cabinet lit tout pour vous." },
  { type: "provoke", icon: "🫠", text: "La personne que vous n'avez pas rappelée depuis 30+ jours? Elle l'a remarqué. Elle n'a juste rien dit. Pour l'instant." },
  { type: "fact", icon: "🧲", text: "Les cadres qui tiennent un journal quotidien ont 42% plus de chances d'atteindre leurs objectifs. Vous allez commencer ce soir — sans même essayer." },
  { type: "surprise", icon: "🎭", text: "Votre agenda montre ce à quoi vous avez dit oui. Votre Chef de cabinet montre ce à quoi vous auriez dû dire non." },
  { type: "provoke", icon: "⏳", text: "Si vos enfants ont 10 ans, il vous reste environ 400 week-ends avant qu'ils partent. Quatre cents. Vous comptez?" },
  { type: "fact", icon: "🧪", text: "La fatigue décisionnelle est réelle: les juges accordent la libération 65% du temps après une pause repas, et près de 0% juste avant." },
]};

const RevealScreen = ({ name, lang, content, onEnter }) => {
  const [step, setStep] = useState(0);
  useEffect(() => {
    var t1 = setTimeout(function() { setStep(1); }, 600);
    var t2 = setTimeout(function() { setStep(2); }, 1400);
    var t3 = setTimeout(function() { setStep(3); }, 2200);
    var t4 = setTimeout(function() { setStep(4); }, 3200);
    return function() { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); };
  }, []);

  var moveCount = content && content.brief && content.brief.moves ? content.brief.moves.length : 3;
  var alertCount = content && content.alerts ? content.alerts.filter(function(a) { return a.level === "alert" || a.level === "warn"; }).length : 2;
  var networkCount = content && content.network ? content.network.length : 0;

  return (<div style={{ minHeight: "100vh", background: "#0C0C0E", color: "#E8E6E1", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: "'DM Sans', sans-serif", padding: 32 }}>
    <div style={{ textAlign: "center", maxWidth: 420 }}>
      <div style={{ fontSize: 13, letterSpacing: 3, color: "#C4964A", fontFamily: "'JetBrains Mono', monospace", marginBottom: 24, opacity: step >= 0 ? 1 : 0, transition: "opacity 0.5s" }}>{lang === "fr" ? "SYSTEME PRÊT" : "SYSTEM READY"}</div>
      <div style={{ fontSize: 32, fontWeight: 300, fontFamily: "'Cormorant Garamond', serif", marginBottom: 40, opacity: step >= 0 ? 1 : 0, transform: step >= 0 ? "translateY(0)" : "translateY(10px)", transition: "all 0.6s" }}>{name}</div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 40 }}>
        <div style={{ fontSize: 16, color: "#CCC", fontFamily: "'Cormorant Garamond', serif", opacity: step >= 1 ? 1 : 0, transform: step >= 1 ? "translateY(0)" : "translateY(8px)", transition: "all 0.5s" }}>
          🎯 {moveCount} {lang === "fr" ? "actions prioritaires générées" : "priority moves generated"}
        </div>
        <div style={{ fontSize: 16, color: "#CCC", fontFamily: "'Cormorant Garamond', serif", opacity: step >= 2 ? 1 : 0, transform: step >= 2 ? "translateY(0)" : "translateY(8px)", transition: "all 0.5s" }}>
          ⚠️ {alertCount} {lang === "fr" ? "angles morts détectés" : "blind spots detected"}
        </div>
        <div style={{ fontSize: 16, color: "#CCC", fontFamily: "'Cormorant Garamond', serif", opacity: step >= 3 ? 1 : 0, transform: step >= 3 ? "translateY(0)" : "translateY(8px)", transition: "all 0.5s" }}>
          🤝 {networkCount} {lang === "fr" ? "relations à protéger" : "relationships to protect"}
        </div>
      </div>

      {step >= 4 && <div style={{ animation: "obFadeUp 0.5s ease" }}>
        <div style={{ fontSize: 14, color: "#888", marginBottom: 20, fontFamily: "'JetBrains Mono', monospace" }}>
          {lang === "fr" ? "Votre Chef de cabinet est prêt." : "Your Chief of Staff is ready."}
        </div>
        <button onClick={onEnter} style={{ padding: "14px 36px", borderRadius: 10, border: "1.5px solid #C4964A", background: "transparent", color: "#C4964A", fontSize: 15, cursor: "pointer", fontFamily: "'Cormorant Garamond', serif", letterSpacing: 1, transition: "all 0.2s" }}>
          {lang === "fr" ? "Entrer dans votre système →" : "Enter your dashboard →"}
        </button>
      </div>}
    </div>
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400&family=DM+Sans:wght@300;400&family=JetBrains+Mono:wght@300;400&display=swap');
      @keyframes obFadeUp { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
      * { box-sizing: border-box; margin: 0; }
      button:hover { background: rgba(196,150,74,0.1) !important; }
    `}</style>
  </div>);
};

const LoadingScreen = ({ name, lang }) => {
  const [idx, setIdx] = useState(0); const [fk, setFk] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const items = LOADING_CONTENT[lang] || LOADING_CONTENT.en;
  useEffect(() => { const iv = setInterval(() => { setIdx(p => (p + 1) % items.length); setFk(k => k + 1); }, 6000); return () => clearInterval(iv); }, [items.length]);

  var processSteps = lang === "fr" ? [
    "🔍 Analyse de vos réponses...",
    "🧠 Profilage psychologique en cours...",
    "📊 Calcul de vos angles morts...",
    "🎯 Selection de vos 3 actions prioritaires...",
    "⚡ Génération de votre brief executif...",
    "🎵 Choix de la bande sonore parfaite...",
    "☕ Préparation du café virtuel...",
    "✨ Derniers ajustements — votre Chef de cabinet est presque prêt"
  ] : [
    "🔍 Analyzing your answers...",
    "🧠 Psychological profiling in progress...",
    "📊 Calculating your blind spots...",
    "🎯 Selecting your top 3 priority moves...",
    "⚡ Generating your executive brief...",
    "🎵 Picking the perfect soundtrack...",
    "☕ Brewing your virtual coffee...",
    "✨ Final touches — your Chief of Staff is almost ready"
  ];

  useEffect(() => {
    var stepTimer = setInterval(function() { setStepIdx(function(p) { return p < processSteps.length - 1 ? p + 1 : p; }); }, 2200);
    return function() { clearInterval(stepTimer); };
  }, []);

  const cur = items[idx];
  const tl = { fact: lang === "fr" ? "Le saviez-vous?" : "Did you know?", provoke: lang === "fr" ? "Pensez-y..." : "Think about this...", surprise: lang === "fr" ? "Surprenant" : "Surprising" };
  return (<div style={{ minHeight: "100vh", background: "#0C0C0E", color: "#E8E6E1", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: "'DM Sans', sans-serif", padding: 24 }}>
    <div style={{ textAlign: "center", maxWidth: 480, width: "100%" }}>
      <div style={{ fontSize: 26, fontWeight: 300, fontFamily: "'Cormorant Garamond', serif", marginBottom: 12, animation: "obFadeUp 0.6s ease" }}>{lang === "fr" ? "Un moment, " + name + "..." : "One moment, " + name + "..."}</div>

      {/* Animated process step */}
      <div key={stepIdx} style={{ fontSize: 12, color: "#888", marginBottom: 32, fontFamily: "'JetBrains Mono', monospace", animation: "cardFade 0.4s ease", minHeight: 18 }}>
        {processSteps[stepIdx]}
      </div>

      <div key={fk} style={{ padding: "24px 20px", borderRadius: 16, background: "#141418", border: "1px solid #252528", marginBottom: 36, animation: "cardFade 0.5s ease", minHeight: 100, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ fontSize: 10, letterSpacing: 2.5, color: "#C4964A", fontFamily: "'JetBrains Mono', monospace", marginBottom: 12, textTransform: "uppercase" }}>{cur.icon}  {tl[cur.type] || ""}</div>
        <div style={{ fontSize: 15, color: "#CCC", lineHeight: 1.65, fontFamily: "'Cormorant Garamond', serif" }}>{cur.text}</div></div>
      <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 20 }}>{items.slice(0, 5).map((_, i) => (<div key={i} style={{ width: i === idx % 5 ? 20 : 6, height: 6, borderRadius: 3, background: i === idx % 5 ? "#C4964A" : "#333", transition: "all 0.3s" }} />))}</div>
      <div style={{ display: "flex", justifyContent: "center" }}><div style={{ width: 40, height: 2, background: "#C4964A", borderRadius: 1, animation: "loading 1.5s infinite" }} /></div>
    </div>
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400&family=DM+Sans:wght@300;400&family=JetBrains+Mono:wght@300;400&display=swap');
      @keyframes obFadeUp { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes loading { 0% { width: 40px; opacity: 0.3; } 50% { width: 120px; opacity: 1; } 100% { width: 40px; opacity: 0.3; } }
      @keyframes cardFade { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
      * { box-sizing: border-box; margin: 0; }
    `}</style>
  </div>);
};

export default function App() {
  const [setup, setSetup] = useState(null);
  const [aiContent, setAiContent] = useState(null);
  const [showLoading, setShowLoading] = useState(false);
  const [showReveal, setShowReveal] = useState(false);

  useEffect(() => {
    if (setup && !aiContent) {
      setShowLoading(true);
      var minDelay = new Promise(function(r) { setTimeout(r, 4000); });
      var apiCall = generateAIContent(setup.profile).then(function(c) { return c; }).catch(function() { return null; });
      Promise.all([minDelay, apiCall]).then(function(results) {
        var content = results[1] || buildContent(setup.profile);
        setAiContent(content);
        setShowLoading(false);
        setShowReveal(true);
      });
    }
  }, [setup]);

  if (!setup) return <Onboarding onComplete={setSetup} />;
  if (showLoading || (!aiContent && !showReveal)) return <LoadingScreen name={setup.userName || "there"} lang={setup.lang || "en"} />;
  if (showReveal) return <RevealScreen name={setup.userName} lang={setup.lang} content={aiContent} onEnter={function() { setShowReveal(false); }} />;
  return <Dashboard initLang={setup.lang} initName={setup.userName} initModules={setup.modules} profile={setup.profile} aiContent={aiContent} onRestart={function() { setSetup(null); setAiContent(null); }} />;
}
