(() => {
  "use strict";

  const ns = window.WAT_SHARED || (window.WAT_SHARED = {});

  const ES_NG = [
    "que","iones","ión","ción"," est"," de "," la "," el "," los"," las"," por"," con"," para"," del",
    " una"," que"," ent"," sta"," sta","ció","ndo","ado","ados","das"," era"," era"," por"," más",
    " qué"," muy"," muy"," una"," sea"," tan"," pero"," sino"," aún"," pues"," como"," bien"," nada"
  ];
  const EN_NG = [
    " the","and","ing","ion"," you"," for"," tha"," ent","with","have"," not"," are","was","were",
    "this"," that"," your"," just"," will"," from"," been"," would"," could"," should"," into"," over",
    " ever"," very"," like"," love"," need"," want"," maybe"," right"," left"," side"," cost"," price"
  ];

  const ES_CHARS = /[ñáéíóúüÑÁÉÍÓÚÜ¡¿]/;
  const ES_STRONG = /\b(hola|gracias|por\s+favor|disculpa|perd[oó]n|buenos|buenas|estoy|est[aá]s|est[aá]|quiero|puedo|tengo|usted|ustedes|vos|vosotros)\b/i;
  const ES_JERGA  = /\b(chamba|curro|laburo|faena|pega|brete|jale)\b/i;
  const EN_STRONG = /\b(hello|thanks|please|sorry|i'm|you're|we're|don't|can't|won't|need|want|maybe|gonna|wanna)\b/i;

  const asciiOnly = (s) => /^[\x00-\x7F]+$/.test(String(s));
  const clean = (s) => String(s || "").toLowerCase().replace(/[\u200B\u00A0]/g, " ").replace(/\s+/g, " ");
  const grams = (s, n = 3) => {
    const t = " " + clean(s).replace(/[^a-záéíóúüñç ]/g, " ") + " ";
    const arr = [];
    for (let i = 0; i <= t.length - n; i++) arr.push(t.slice(i, i + n));
    return arr;
  };

  function scoreByList(text, list) {
    const g = grams(text, 3);
    let score = 0;
    for (const tri of g) {
      if (list.includes(tri)) score += 2;
      else if (list.some((x) => tri.startsWith(x) || tri.endsWith(x))) score += 1;
    }
    return score;
  }

  function detect(text) {
    const t = clean(text);
    const tokens = (t.match(/[a-záéíóúüñ]+/gi) || []).length;

    if (ES_CHARS.test(t) || ES_STRONG.test(t) || ES_JERGA.test(t)) return { lang: "es", conf: 0.95, reason: "signals" };
    if (EN_STRONG.test(t) && !ES_CHARS.test(t)) return { lang: "en", conf: 0.9, reason: "signals" };

    if (tokens <= 1) {
      return { lang: asciiOnly(t) ? "en" : "es", conf: 0.55, reason: "very-short" };
    }

    const esScore = scoreByList(t, ES_NG);
    const enScore = scoreByList(t, EN_NG);
    const total = esScore + enScore + 1e-6;
    const lang = esScore >= enScore ? "es" : "en";
    const margin = Math.abs(esScore - enScore) / total;
    const conf = 0.55 + Math.min(0.45, margin);

    return { lang, conf, reason: "ngrams", esScore, enScore };
  }

  function isProbablySpanish(text) {
    return ES_CHARS.test(String(text || ""));
  }

  function isProbablyEnglish(text) {
    const res = detect(text);
    return res.lang === "en";
  }

  function createLangDetector() {
    return { detect, isProbablyEnglish, isProbablySpanish };
  }

  ns.createLangDetector = ns.createLangDetector || createLangDetector;
})();
