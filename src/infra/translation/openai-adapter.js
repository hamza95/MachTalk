(() => {
  "use strict";

  const ns = window.WAT_INFRA_TRANSLATION || (window.WAT_INFRA_TRANSLATION = {});
  const OPENAI_ENDPOINT = "https://api.openai.com/v1/chat/completions";
  const WAT_SETTINGS_KEY = "WAT_SETTINGS";

  const DEFAULTS = {
    model: "gpt-4.1-nano",
    suggestions: 3,
    explanationsLang: "auto",
    targetLang: "es",
    timeoutMs: 12000,
    maxInputLen: 1800,
    autoDirection: true,
    denoiseMode: "auto"
  };

  const HISTORY_DEFAULTS = {
    maxInputLen: 1400,
    timeoutMs: 9000
  };

  const ES_CHARS = /[ñáéíóúüÑÁÉÍÓÚÜ¡¿]/;

  const clamp = (n, mi, ma) => Math.max(mi, Math.min(ma, n));
  const sanitize = (s = "") =>
    String(s)
      .replace(/\u200B|\u00A0/g, " ")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n[ \t]+/g, "\n")
      .trim();
  const truncate = (s = "", m = DEFAULTS.maxInputLen) => (s.length > m ? s.slice(0, m) + "…" : s);

  function detectLang(text) {
    const str = String(text || "");
    try {
      const detector = window.WAT?.resolve ? window.WAT.resolve("LangDetector") : null;
      if (detector?.detect) {
        const res = detector.detect(str);
        if (res?.lang) return res.lang;
      }
    } catch (err) {
      console.warn("[WAT/openai-adapter] LangDetector no disponible", err);
    }
    if (ES_CHARS.test(str)) return "es";
    if (/\b(the|and|you|your|is|are|to|for|of|with|will|would|could|should|i|i'm|don't)\b/i.test(str)) return "en";
    return /^[\x00-\x7F]+$/.test(str) ? "en" : "es";
  }

  async function getContactHints() {
    try {
      const contact = await window.WAT_CONTACT?.getForActiveChat?.();
      return contact || null;
    } catch {
      return null;
    }
  }

  async function getUserProfile() {
    try {
      return (await window.WAT_PROFILE?.getUserProfile?.()) || {};
    } catch {
      return {};
    }
  }

  function looksLikeList(text) {
    const t = String(text || "");
    return /(^|\n)\s*(?:\d+[):.]|[-•])\s+/.test(t);
  }

  function slangHints(iso, lang = "en") {
    const L = String(lang || "en").toLowerCase();
    const t = (en, es) => (L.startsWith("en") ? en : es);

    const map = {
      CR: [
        '“mae” ≈ ' + t("dude/bro", "compa/mae") + ' (informal, amistoso)',
        '“pura vida” = saludo/despedida/agradecimiento (tono positivo)',
        '“brete” = ' + t("work/job", "trabajo")
      ],
      PA: ['“frulo” = ' + t("fear", "miedo") + ' (coloquial)'],
      NI: ['“chivísimo” = ' + t("awesome", "buenísimo")],
      HN: ['“pisto” = ' + t("money", "dinero")],
      MX: [
        '“güey/we” ≈ ' + t("dude", "wey/compa") + ' (muy coloquial)',
        '“chamba” = ' + t("work/job", "trabajo"),
        '“lana” = ' + t("money", "dinero")
      ],
      GT: ['“pisto” = ' + t("money", "dinero")],
      SV: ['“chivo” = ' + t("cool", "bacán/bueno")],
      AR: [
        '“che” = ' + t("hey/mate", "oye/che"),
        '“pibe/piba” = ' + t("kid/guy/girl", "chico/a")
      ],
      UY: ['“bo” = ' + t("mate", "che")],
      CL: [
        '“weón/wn” varía según tono; neutralizar a ' + t("dude/guy", "tipo"),
        '“pega” = ' + t("job", "trabajo")
      ],
      PE: [
        '“causa” ≈ ' + t("buddy", "amigo"),
        '“chamba” = ' + t("work/job", "trabajo")
      ],
      CO: [
        '“parce” ≈ ' + t("buddy", "amigo"),
        '“pelao” = ' + t("kid/youngster", "joven")
      ],
      EC: ['“ñaño/a” = ' + t("bro/sis", "hermano/a")],
      VE: ['“pana” ≈ ' + t("buddy", "amigo")],
      BO: ['“changas” = ' + t("odd jobs", "trabajos ocasionales")],
      PR: ['“boricua” = ' + t("Puerto Rican", "puertorriqueño/a")],
      DO: ['“jevi” = ' + t("cool", "chévere")],
      ES: [
        '“tío/tía” (no familiar) ≈ ' + t("dude/guy", "tipo/persona"),
        '“curro” = ' + t("job", "trabajo")
      ],
      PT: ['Portuguese false friends: “pasta” = ' + t("money", "dinero")],
      US: [
        'Preferir ' + t('“dude/bro/buddy”', '“dude/bro”') + ' (informal, amistoso)',
        'Ortografía y registro en ' + t("American English", "inglés estadounidense")
      ],
      GB: [
        'Usar ' + t("British English", "inglés británico"),
        'Equivalentes: ' + t("mate/pal", "mate/colega")
      ],
      AU: [
        'Usar ' + t("Australian English", "inglés australiano"),
        '“arvo” = ' + t("afternoon", "tarde (coloquial)")
      ],
      CA: ['Ajustar a ' + t("Canadian English", "inglés canadiense")]
    };

    const list = map[String(iso || "").toUpperCase()];
    if (!list || !list.length) return "";
    return list.map((line) => `• ${line}`).join("\n");
  }

  function buildTranslatePrompt(input, opts) {
    const { targetLang, contact, user, uiExplainLang } = opts;
    const regionHint = contact?.country && contact.country !== "auto"
      ? `Contact Region: ${contact.country}`
      : "Contact Region: auto";
    const userRegion = user?.country ? `User Region: ${String(user.country).toUpperCase()}` : "User Region: auto";
    const relation = contact?.relation || "Friend";
    const notes = contact?.notes ? `Notes: ${contact.notes}` : "";

    const contactSlang = slangHints(contact?.country, targetLang);
    const userSlang = slangHints(user?.country, targetLang);
    const SLANG_BLOCK = [
      contactSlang && `CONTACT SLANG:\n${contactSlang}`,
      userSlang && `USER SLANG:\n${userSlang}`
    ].filter(Boolean).join("\n");

    const STRUCT_HINT = looksLikeList(input)
      ? `- Preserve original line breaks and ALL list markers (numbering "1:", "2)", "3.", and bullets "-" or "•").\n- Keep the same number of items in the same order.`
      : `- Keep original line breaks, do not add extra empty lines.`;

    return `
You are a culturally-aware translator.

HARD REQUIREMENTS:
- Translate the ENTIRE input into ${targetLang.toUpperCase()} even if some parts are already in that language.
- If the source already contains ${targetLang.toUpperCase()}, REWRITE it in ${targetLang.toUpperCase()} to correct typos and improve clarity/idiomaticity.
- NEVER output anything in the source language. The whole main block must be in ${targetLang.toUpperCase()}.

STRUCTURE:
${STRUCT_HINT}

STYLE & CORRECTIONS:
- Preserve meaning, tone, emojis, @handles, URLs, numbers.
- Adapt slang or idioms to natural equivalents for the target region when appropriate.
- Correct typos/grammar in the translation.

CONTEXT HINTS:
${regionHint}
${userRegion}
Relationship: ${relation}
${notes}
${SLANG_BLOCK ? `\nREGIONAL AND SLANG EQUIVALENTS (for guidance):\n${SLANG_BLOCK}\n` : ""}

STRICT OUTPUT:
- Provide ONLY the translated text.
- No explanations.

TEXT:
${input}
`.trim();
  }

  function buildMorePrompt(input, opts) {
    const { targetLang, contact, user, uiExplainLang } = opts;
    const regionHint = contact?.country && contact.country !== "auto"
      ? `Contact Region: ${contact.country}`
      : "Contact Region: auto";
    const userRegion = user?.country ? `User Region: ${String(user.country).toUpperCase()}` : "User Region: auto";
    const relation = contact?.relation || "Friend";
    const notes = contact?.notes ? `Notes: ${contact.notes}` : "";

    const contactSlang = slangHints(contact?.country, targetLang);
    const userSlang = slangHints(user?.country, targetLang);
    const SLANG_BLOCK = [
      contactSlang && `CONTACT SLANG:\n${contactSlang}`,
      userSlang && `USER SLANG:\n${userSlang}`
    ].filter(Boolean).join("\n");

    const STRUCT_HINT = looksLikeList(input)
      ? `- Preserve original line breaks and ALL list markers (numbering "1:", "2)", "3.", and bullets "-" or "•").\n- Keep the same number of items in the same order.`
      : `- Keep original line breaks, do not add extra empty lines.`;

    return `
You will produce one main translation + two alternative phrasings.

Main translation must be the best, natural option in ${targetLang.toUpperCase()}.
Each alternative must be separated using the exact separators:

--- ALT 1 ---
<full translation in ${targetLang.toUpperCase()}>
(<short helpful note in ${uiExplainLang}>)

--- ALT 2 ---
<full translation in ${targetLang.toUpperCase()}>
(<short helpful note in ${uiExplainLang}>)

HARD REQUIREMENTS:
- Translate EVERYTHING to ${targetLang.toUpperCase()} even if parts are already in that language. Rewrite to improve clarity.
- No text in the source language.

STRUCTURE:
${STRUCT_HINT}

STYLE:
- Natural, idiomatic, preserve tone and emojis.
- Replace slang only if source explicitly contains it. Otherwise keep neutral register.
- Correct mistakes.

CONTEXT HINTS:
${regionHint}
${userRegion}
Relationship: ${relation}
${notes}
${SLANG_BLOCK ? `\nREGIONAL AND SLANG EQUIVALENTS (for guidance):\n${SLANG_BLOCK}\n` : ""}

STRICT OUTPUT:
- Use exactly the separators above.
- No extra commentary outside the blocks.

TEXT:
${input}
`.trim();
  }

  function formatHistoryHints(h) {
    if (!h) return "";
    if (typeof h === "string") return h;
    const { contactCountry, userCountry, relation, notes } = h || {};
    const parts = [];
    if (relation) parts.push(`Relationship: ${relation}`);
    if (contactCountry) parts.push(`Contact Region: ${contactCountry}`);
    if (userCountry) parts.push(`User Region: ${userCountry}`);
    if (notes) parts.push(`Notes: ${notes}`);
    return parts.join("\n");
  }

  function buildHistoryPromptOneLine(input, targetLang, hints) {
    return `
You are a strict translator.

Translate the user's text into ${targetLang.toUpperCase()} and output ONLY the translation as a single line.
No numbering. No explanations. Preserve emojis, @handles, URLs, numbers, and tone.
${hints || ""}

TEXT:
${input}
`.trim();
  }

  function buildHistoryPromptPreserveLines(input, targetLang, hints) {
    return `
You are a careful translator.

Translate the text into ${targetLang.toUpperCase()}.
REQUIREMENTS:
- Preserve original line breaks.
- Keep list/bullet structure (keep "-", "•", "1.", etc. as-is but translate the text after them).
- No extra commentary, no numbering added, no headers.
- Preserve emojis, @handles, URLs, numbers, and tone.
- Output ONLY plain text with newline characters where appropriate.
${hints || ""}

TEXT:
${input}
`.trim();
  }

  async function fetchTO(url, options, timeoutMs) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort("timeout"), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(id);
    }
  }

  async function callModel({ apiKey, model, prompt, timeoutMs }) {
    const response = await fetchTO(OPENAI_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        top_p: 0.9,
        messages: [
          { role: "system", content: "You translate preserving structure and producing natural, region-aware language. Follow the OUTPUT RULES exactly." },
          { role: "user", content: prompt }
        ]
      })
    }, timeoutMs);

    if (!response.ok) {
      let extra = "";
      try { extra = await response.text(); } catch {}
      const err = new Error(`HTTP_${response.status}`);
      err.status = response.status;
      err.details = extra;
      throw err;
    }
    const payload = await response.json();
    return (payload?.choices?.[0]?.message?.content || "").trim();
  }

  function createOpenAIAdapter({ logger, authService }) {
    const log = logger || console;

  async function loadSettings() {
    const readSync = () => new Promise((resolve) => {
      try {
        chrome.storage.sync.get(WAT_SETTINGS_KEY, (res) => {
          resolve(res?.[WAT_SETTINGS_KEY] || {});
        });
        } catch {
          resolve({});
        }
      });

    const [stored, account, profile, contact] = await Promise.all([
      readSync(),
      (async () => {
        try {
          if (!authService) return null;
          return await authService.getActiveAccount();
        } catch (err) {
          log.error("[WAT/openai-adapter] Error obteniendo cuenta activa", err);
          return null;
        }
      })(),
      (async () => {
        try {
          return await window.WAT_PROFILE?.getUserProfile?.();
        } catch {
          return null;
        }
      })(),
      (async () => {
        try {
          return await window.WAT_CONTACT?.getForActiveChat?.();
        } catch {
          return null;
        }
      })()
    ]);

    const token = account?.token?.toString?.() || account?.token || stored.apiKey || "";
    const resolvedTarget = stored.targetLang && stored.targetLang !== "auto"
      ? stored.targetLang
      : (contact?.lang || profile?.native_lang || profile?.lang || "auto");

    return {
      model: stored.model || DEFAULTS.model,
      suggestions: clamp(+stored.suggestions || DEFAULTS.suggestions, 1, 3),
      explanationsLang: (stored.explanationsLang || DEFAULTS.explanationsLang).toLowerCase(),
      targetLang: resolvedTarget === "auto" ? "auto" : String(resolvedTarget || DEFAULTS.targetLang).toLowerCase(),
        timeoutMs: stored.timeoutMs || DEFAULTS.timeoutMs,
        maxInputLen: stored.maxInputLen || DEFAULTS.maxInputLen,
        autoDirection: stored.autoDirection !== false,
        denoiseMode: stored.denoiseMode || DEFAULTS.denoiseMode,
        apiKey: String(token || "").trim(),
        nativeLang: (stored.nativeLang || stored.userLang || stored.targetLang || "es").toLowerCase()
      };
    }

    async function decideTargetLang(settings, contact, sourceText, explicitTarget) {
      if (explicitTarget) return String(explicitTarget).toLowerCase();

      if (settings.autoDirection !== false) {
        if (contact?.lang) return String(contact.lang).toLowerCase();
        const src = detectLang(sourceText);
        return src === "es" ? "en" : "es";
      }

      if (settings.targetLang && settings.targetLang !== "auto") {
        return String(settings.targetLang).toLowerCase();
      }

      const src = detectLang(sourceText);
      return src === "es" ? "en" : "es";
    }

    async function translate({ text, targetLang, metadata } = {}) {
      const settings = await loadSettings();
      if (!settings.apiKey) {
        const err = new Error("NO_API_KEY");
        err.code = "NO_API_KEY";
        throw err;
      }
      const [contact, user] = await Promise.all([getContactHints(), getUserProfile()]);
      const tgt = await decideTargetLang(settings, contact, text, targetLang);
      const clean = sanitize(text);
      const clipped = truncate(clean, settings.maxInputLen);
      const uiExplain = (settings.explanationsLang === "auto"
        ? (user?.lang || settings.nativeLang || "es")
        : settings.explanationsLang);
      const uiExplainLang = String(uiExplain).toLowerCase().startsWith("en") ? "en" : "es";

      const prompt = buildTranslatePrompt(clipped, {
        targetLang: tgt,
        contact,
        user,
        uiExplainLang,
        metadata
      });

      return await callModel({
        apiKey: settings.apiKey,
        model: settings.model,
        prompt,
        timeoutMs: settings.timeoutMs
      });
    }

    async function translateMore({ text, targetLang, metadata } = {}) {
      const settings = await loadSettings();
      if (!settings.apiKey) {
        const err = new Error("NO_API_KEY");
        err.code = "NO_API_KEY";
        throw err;
      }
      const [contact, user] = await Promise.all([getContactHints(), getUserProfile()]);
      const tgt = await decideTargetLang(settings, contact, text, targetLang);
      const clean = sanitize(text);
      const clipped = truncate(clean, settings.maxInputLen);
      const uiExplain = (settings.explanationsLang === "auto"
        ? (user?.lang || settings.nativeLang || "es")
        : settings.explanationsLang);
      const uiExplainLang = String(uiExplain).toLowerCase().startsWith("en") ? "en" : "es";

      const prompt = buildMorePrompt(clipped, {
        targetLang: tgt,
        contact,
        user,
        uiExplainLang,
        metadata
      });

      return await callModel({
        apiKey: settings.apiKey,
        model: settings.model,
        prompt,
        timeoutMs: Math.max(9000, settings.timeoutMs)
      });
    }

    async function translateAuto({ text, targetLang, metadata, hints } = {}) {
      const settings = await loadSettings();
      const forcedTarget = await decideTargetLang(settings, null, text, targetLang);
      const looksList = /\n/.test(text) || looksLikeList(text);
      if (looksList) {
        return await translate({ text, targetLang: forcedTarget, metadata, hints });
      }
      return await translate({ text, targetLang: forcedTarget, metadata, hints });
    }

    async function translateHistory({ text, targetLang, mode = "one", hints, metadata } = {}) {
      const settings = await loadSettings();
      if (!settings.apiKey) {
        const err = new Error("NO_API_KEY");
        err.code = "NO_API_KEY";
        throw err;
      }

      const forcedTarget = await decideTargetLang(settings, null, text, targetLang);
      const maxLen = Math.min(settings.maxInputLen, HISTORY_DEFAULTS.maxInputLen);
      const clean = sanitize(text);
      const clipped = truncate(clean, maxLen);
      const hintText = formatHistoryHints(hints);
      const prompt = mode === "lines"
        ? buildHistoryPromptPreserveLines(clipped, forcedTarget, hintText)
        : buildHistoryPromptOneLine(clipped, forcedTarget, hintText);

      const raw = await callModel({
        apiKey: settings.apiKey,
        model: settings.model,
        prompt,
        timeoutMs: Math.max(settings.timeoutMs, HISTORY_DEFAULTS.timeoutMs)
      });

      if (mode === "lines") {
        return raw.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
      }
      return raw.split(/\n+/)[0].replace(/\s*\(.*\)\s*$/, "").trim();
    }

    return {
      translate,
      translateMore,
      translateAuto,
      translateHistory
    };
  }

  ns.createOpenAIAdapter = ns.createOpenAIAdapter || createOpenAIAdapter;
})();
