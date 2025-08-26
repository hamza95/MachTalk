// =======================
// lang-detector.js — mini detector ES vs EN (n-gramas + señales), offline
// =======================
(() => {
    "use strict";
  
    // --- tablas pequeñas de n-gramas frecuentes por idioma (top ~40) ---
    // Fuente: listas públicas + poda manual pensada para mensajes cortos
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
  
    // señales fuertes
    const ES_CHARS = /[ñáéíóúüÑÁÉÍÓÚÜ¡¿]/;
    const ES_STRONG = /\b(hola|gracias|por\s+favor|disculpa|perd[oó]n|buenos|buenas|estoy|est[aá]s|est[aá]|quiero|puedo|tengo|usted|ustedes|vos|vosotros)\b/i;
    const ES_JERGA  = /\b(chamba|curro|laburo|faena|pega|brete|jale)\b/i;
  
    const EN_STRONG = /\b(hello|thanks|please|sorry|i'm|you're|we're|don't|can't|won't|need|want|maybe|gonna|wanna)\b/i;
  
    const asciiOnly = s => /^[\x00-\x7F]+$/.test(String(s));
    const clean = s => String(s || "").toLowerCase().replace(/[\u200B\u00A0]/g," ").replace(/\s+/g," ");
    const grams = (s, n=3) => {
      const t = " " + clean(s).replace(/[^a-záéíóúüñç ]/g," ") + " ";
      const arr = [];
      for (let i=0;i<=t.length-n;i++) arr.push(t.slice(i,i+n));
      return arr;
    };
  
    function scoreByList(text, list) {
      const g = grams(text, 3);
      let s = 0;
      for (const tri of g) {
        // peso por coincidencia exacta + prefijos frecuentes (ej. "ción"/"ion")
        if (list.includes(tri)) s += 2;
        else if (list.some(x => tri.startsWith(x) || tri.endsWith(x))) s += 1;
      }
      return s;
    }
  
    function detect(text) {
      const t = clean(text);
      const tokens = (t.match(/[a-záéíóúüñ]+/gi) || []).length;
  
      // 1) señales duras
      if (ES_CHARS.test(t) || ES_STRONG.test(t) || ES_JERGA.test(t)) return { lang:"es", conf:0.95, reason:"signals" };
      if (EN_STRONG.test(t) && !ES_CHARS.test(t)) return { lang:"en", conf:0.9, reason:"signals" };
  
      // 2) textos muy cortos
      if (tokens <= 1) {
        // heurística conservadora: si ASCII puro → en, si no → es
        return { lang: asciiOnly(t) ? "en" : "es", conf:0.55, reason:"very-short" };
      }
  
      // 3) n-gramas
      const esScore = scoreByList(t, ES_NG);
      const enScore = scoreByList(t, EN_NG);
  
      const total = esScore + enScore + 1e-6;
      let lang = esScore >= enScore ? "es" : "en";
      // confianza basada en margen
      const margin = Math.abs(esScore - enScore) / total; // 0..1
      const conf = 0.55 + Math.min(0.45, margin);
  
      return { lang, conf, reason:"ngrams", esScore, enScore };
    }
  
    // API pública
    window.WAT_LD = { detect };
  })();
  