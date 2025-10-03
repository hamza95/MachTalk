(() => {
  "use strict";

  const root = window.WAT || (window.WAT = {});

  function resolveProfileService() {
    try {
      return root.resolve ? root.resolve("ProfileService") : null;
    } catch (err) {
      console.error("[WAT/profile-controller] No se pudo resolver ProfileService", err);
      return null;
    }
  }

  const service = resolveProfileService();
  if (!service) {
    console.warn("[WAT/profile-controller] ProfileService no disponible");
    return;
  }

  const COUNTRIES = [
    { code: "auto", name: "auto" },
    { code: "US", name: "United States" },
    { code: "GB", name: "United Kingdom" },
    { code: "CA", name: "Canada" },
    { code: "AU", name: "Australia" },
    { code: "IE", name: "Ireland" },
    { code: "ES", name: "España" },
    { code: "MX", name: "México" },
    { code: "AR", name: "Argentina" },
    { code: "CL", name: "Chile" },
    { code: "CO", name: "Colombia" },
    { code: "PE", name: "Perú" },
    { code: "CR", name: "Costa Rica" },
    { code: "UY", name: "Uruguay" },
    { code: "VE", name: "Venezuela" },
    { code: "BR", name: "Brasil" },
    { code: "FR", name: "France" },
    { code: "IT", name: "Italia" },
    { code: "DE", name: "Deutschland" },
    { code: "PT", name: "Portugal" },
    { code: "NL", name: "Netherlands" },
    { code: "SE", name: "Sverige" },
    { code: "NO", name: "Norge" },
    { code: "DK", name: "Danmark" }
  ];

  function flagFromISO(iso) {
    const code = String(iso || "").toUpperCase().trim();
    if (!/^[A-Z]{2}$/.test(code)) return "🏳️";
    const A = 127397;
    return String.fromCodePoint(...[...code].map((c) => c.charCodeAt(0) + A));
  }

  function ensureHoverCss() {
    if (document.getElementById("wat_scroll_select_css")) return;
    const style = document.createElement("style");
    style.id = "wat_scroll_select_css";
    style.textContent = ".wat-scroll-select option:hover{background:#e8f0fe;}";
    document.head.appendChild(style);
  }

  function baseInputCss() {
    return [
      "width:100%",
      "height:44px",
      "border:1px solid #ddd",
      "border-radius:12px",
      "padding:8px 12px",
      "font-size:15px",
      "outline:none",
      "background:#fff",
      "color:#111"
    ].join(";");
  }

  function baseTextCss() {
    return [
      "width:100%",
      "min-height:90px",
      "border:1px solid #ddd",
      "border-radius:12px",
      "padding:10px 12px",
      "font-size:15px",
      "outline:none",
      "background:#fff",
      "color:#111",
      "resize:vertical"
    ].join(";");
  }

  function labelCss() {
    return "display:block;margin:12px 0 6px;font-weight:600;font-size:14px;color:#222";
  }

  function buttonCss(primary) {
    return [
      "border:none",
      "border-radius:12px",
      "padding:10px 18px",
      "font-size:15px",
      "cursor:pointer",
      primary ? "background:#1a73e8;color:#fff" : "background:#f3f4f6;color:#111"
    ].join(";");
  }

  function buildCountrySelect(selected, id) {
    const sel = document.createElement("select");
    sel.id = id || "";
    sel.className = "wat-scroll-select";
    sel.style = baseInputCss() + ";overflow-y:auto;scroll-behavior:smooth";
    sel.dataset.baseHeight = "44px";
    ensureHoverCss();

    COUNTRIES.forEach((c) => {
      const option = document.createElement("option");
      option.value = c.code;
      option.textContent = c.code === "auto" ? "🌐  auto" : `${flagFromISO(c.code)}  ${c.name}`;
      if ((selected || "").toUpperCase() === c.code) option.selected = true;
      sel.appendChild(option);
    });

    sel.size = 1;
    sel.addEventListener("focus", () => {
      sel.size = Math.min(COUNTRIES.length, 10);
      sel.style.height = "auto";
      sel.style.maxHeight = "260px";
    });
    sel.addEventListener("blur", () => {
      sel.size = 1;
      sel.style.height = sel.dataset.baseHeight;
      sel.style.maxHeight = sel.dataset.baseHeight;
    });
    sel.addEventListener("keydown", (e) => {
      if (e.key === "Enter") sel.blur();
    });
    sel.addEventListener("change", () => sel.blur());
    return sel;
  }

  function relationOptions(lang) {
    const es = [
      "Amigo/a",
      "Amigo cercano",
      "Pareja",
      "Esposo/a",
      "Colega",
      "Jefe/Manager",
      "Cliente",
      "Proveedor",
      "Familia",
      "Hermano/a",
      "Padre/Madre",
      "Hijo/a",
      "Conocido/a",
      "Vecino/a",
      "Profesor/a",
      "Estudiante",
      "Entrenador/a",
      "Compañero/a de equipo",
      "Compañero/a de cuarto",
      "Arrendador/a",
      "Inquilino/a",
      "Agente de soporte",
      "Otro"
    ];
    const en = [
      "Friend",
      "Close friend",
      "Partner",
      "Spouse",
      "Colleague",
      "Manager",
      "Client",
      "Vendor",
      "Family",
      "Sibling",
      "Parent",
      "Child",
      "Acquaintance",
      "Neighbor",
      "Teacher",
      "Student",
      "Coach",
      "Teammate",
      "Roommate",
      "Landlord",
      "Tenant",
      "Support agent",
      "Other"
    ];
    return lang === "en" ? en : es;
  }

  function buildRelationSelect(selected, lang = "es", id) {
    const opts = relationOptions(lang);
    const sel = document.createElement("select");
    sel.id = id || "";
    sel.className = "wat-scroll-select";
    sel.style = baseInputCss() + ";overflow-y:auto;scroll-behavior:smooth";
    sel.dataset.baseHeight = "44px";
    ensureHoverCss();
    opts.forEach((name) => {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      sel.appendChild(option);
    });
    const match = opts.find((x) => x.toLowerCase() === String(selected || "").toLowerCase());
    sel.value = match || opts[0];
    sel.size = 1;
    sel.addEventListener("focus", () => {
      sel.size = Math.min(opts.length, 10);
      sel.style.height = "auto";
      sel.style.maxHeight = "260px";
    });
    sel.addEventListener("blur", () => {
      sel.size = 1;
      sel.style.height = sel.dataset.baseHeight;
      sel.style.maxHeight = sel.dataset.baseHeight;
    });
    sel.addEventListener("keydown", (e) => {
      if (e.key === "Enter") sel.blur();
    });
    sel.addEventListener("change", () => sel.blur());
    return sel;
  }

  function getActiveChatKey() {
    const hdr = document.querySelector("header") || document;
    const title =
      hdr.querySelector('[data-testid="conversation-info-header"]') ||
      hdr.querySelector('h1[title]') ||
      hdr.querySelector('header [dir="auto"]') ||
      hdr.querySelector('[role="heading"]');
    const text = (title && title.textContent) ? title.textContent.trim() : "";
    if (text) return `wa_chat::${text}`;
    return "wa_chat::unknown";
  }

  function toPlain(entity) {
    return entity && typeof entity.toJSON === "function" ? entity.toJSON() : entity;
  }

  async function getUserProfile() {
    const profile = await service.getUserProfile();
    return toPlain(profile);
  }

  async function upsertUserProfile(patch) {
    const profile = await service.updateUserProfile(patch);
    return toPlain(profile);
  }

  async function getContactProfileForActiveChat() {
    const profile = await service.getContactProfile(getActiveChatKey());
    return profile ? toPlain(profile) : null;
  }

  async function setContactProfileForActiveChat(data) {
    const profile = await service.setContactProfile(getActiveChatKey(), data);
    return toPlain(profile);
  }

  async function currentUiLang() {
    return await service.currentUiLang();
  }

  function t(lang, key) {
    return service.translate(lang, key);
  }

  async function openEditorForActiveChat({ required = false } = {}) {
    const chatKey = getActiveChatKey();
    const current = await service.getContactProfile(chatKey) || {};
    const lang = await currentUiLang();

    const prev = document.getElementById("wat_contact_modal");
    if (prev) prev.remove();

    const wrap = document.createElement("div");
    wrap.id = "wat_contact_modal";
    wrap.style = "position:fixed;inset:0;background:rgba(0,0,0,.32);z-index:999999;display:flex;align-items:center;justify-content:center";

    const card = document.createElement("div");
    card.style = "width:min(560px,92vw);max-height:88vh;overflow:auto;background:#fff;color:#111;border-radius:16px;padding:18px 18px 16px;box-shadow:0 12px 32px rgba(0,0,0,.28)";
    wrap.appendChild(card);

    const h2 = document.createElement("div");
    h2.style = "font-weight:700;font-size:20px;margin:6px 0 12px";
    h2.textContent = t(lang, "contactConfig");
    card.appendChild(h2);

    const note = document.createElement("div");
    note.style = "font-size:13px;color:#666;margin:-6px 0 10px";
    note.textContent = t(lang, "note");
    card.appendChild(note);

    const cont = document.createElement("div");
    card.appendChild(cont);

    const lblLang = document.createElement("label");
    lblLang.style = labelCss();
    lblLang.textContent = t(lang, "contactLanguage");
    const selLang = document.createElement("select");
    selLang.style = baseInputCss();
    selLang.innerHTML = `<option value="en">English</option><option value="es">Español</option>`;
    selLang.value = current.lang || "en";
    cont.append(lblLang, selLang);

    const lblCountry = document.createElement("label");
    lblCountry.style = labelCss();
    lblCountry.textContent = t(lang, "regionIso");
    const selCountry = buildCountrySelect(current.country || "auto", "wat_contact_country");
    cont.append(lblCountry, selCountry);

    const lblRel = document.createElement("label");
    lblRel.style = labelCss();
    lblRel.textContent = t(lang, "relation");
    const selRel = buildRelationSelect(current.relation || "Friend", lang, "wat_contact_relation");
    cont.append(lblRel, selRel);

    const lblNotes = document.createElement("label");
    lblNotes.style = labelCss();
    lblNotes.textContent = t(lang, "notes");
    const ta = document.createElement("textarea");
    ta.style = baseTextCss();
    ta.placeholder = t(lang, "contactNotesPlaceholder");
    ta.value = current.notes || "";
    cont.append(lblNotes, ta);

    const row = document.createElement("div");
    row.style = "display:flex;gap:12px;justify-content:flex-end;margin-top:14px";
    const cancel = document.createElement("button");
    cancel.style = buttonCss(false);
    cancel.textContent = required ? t(lang, "cancel") : t(lang, "close");
    const save = document.createElement("button");
    save.style = buttonCss(true);
    save.textContent = t(lang, "save");
    row.append(cancel, save);
    card.appendChild(row);

    let settlePromise = () => {};
    const closeModal = () => {
      if (wrap.isConnected) wrap.remove();
    };

    cancel.onclick = () => {
      closeModal();
      settlePromise(false);
    };

    save.onclick = async () => {
      save.disabled = true;
      const original = save.textContent;
      save.textContent = t(lang, "saving");
      const data = {
        lang: selLang.value,
        country: selCountry.value,
        relation: selRel.value,
        notes: ta.value.trim()
      };
      try {
        await service.setContactProfile(chatKey, data);
        save.textContent = t(lang, "saved");
        setTimeout(() => closeModal(), 800);
        settlePromise(true);
      } catch (err) {
        console.error("[WAT/profile-controller] Error guardando contacto", err);
      } finally {
        setTimeout(() => {
          save.disabled = false;
          save.textContent = original;
        }, 800);
      }
    };

    document.body.appendChild(wrap);
    return new Promise((resolve) => {
      let settled = false;
      settlePromise = (value) => {
        if (settled) return;
        settled = true;
        resolve(Boolean(value));
      };
    });
  }

  async function ensureForActiveChat({ forceIfMissing } = {}) {
    const chatKey = getActiveChatKey();
    const existing = await service.getContactProfile(chatKey);
    if (existing) return toPlain(existing);
    if (!forceIfMissing) return null;
    await openEditorForActiveChat({ required: true });
    const updated = await service.getContactProfile(chatKey);
    return updated ? toPlain(updated) : null;
  }

  root.WAT_PROFILE = {
    getUserProfile,
    upsertUserProfile,
    buildCountrySelect,
    buildRelationSelect,
    currentUiLang,
    t,
    flagFromISO
  };

  root.WAT_CONTACT = {
    ensureForActiveChat,
    openEditorForActiveChat,
    getForActiveChat: async () => service.getContactProfile(getActiveChatKey()),
    setForActiveChat: async (data) => service.setContactProfile(getActiveChatKey(), data),
    currentChatKey: getActiveChatKey,
    flagFromISO
  };
})();
