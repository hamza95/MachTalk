// Persistencia de perfil de usuario y de contacto por chat (con banderas) + relaciones localizadas

(() => {
    "use strict";
  
    const LKEY = "WATR_USER_PROFILE_V1";
    const CKEY = "WATR_CONTACTS_BY_CHAT_V2";
  
    // storage
    const stget = (keys) => new Promise(res => chrome.storage.local.get(keys, r => res(r || {})));
    const stset = (obj)  => new Promise(res => chrome.storage.local.set(obj, () => res(true)));
  
    // banderas
    function flagFromISO(iso) {
      const code = String(iso || "").toUpperCase().trim();
      if (!/^[A-Z]{2}$/.test(code)) return "🏳️";
      const A = 127397;
      return String.fromCodePoint(...[...code].map(c => c.charCodeAt(0) + A));
    }
  
    const COUNTRIES = [
      { code:"auto", name:"auto" },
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

    function ensureHoverCss() {
      if (document.getElementById("wat_scroll_select_css")) return;
      const style = document.createElement("style");
      style.id = "wat_scroll_select_css";
      style.textContent = ".wat-scroll-select option:hover{background:#e8f0fe;}";
      document.head.appendChild(style);
    }

    function buildCountrySelect(selected, id) {
      const sel = document.createElement("select");
      sel.id = id || "";
      sel.className = "wat-scroll-select";
      sel.style = baseInputCss() + ";overflow-y:auto;scroll-behavior:smooth";
      sel.dataset.baseHeight = "44px";
      ensureHoverCss();

      COUNTRIES.forEach(c => {
        const o = document.createElement("option");
        o.value = c.code;
        o.textContent = c.code === "auto" ? "🌐  auto" : `${flagFromISO(c.code)}  ${c.name}`;
        if ((selected || "").toUpperCase() === c.code) o.selected = true;
        sel.appendChild(o);
      });

      // expandible para scroll fluido + teclado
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
  
    // i18n simple por perfil de usuario
    async function currentUiLang() {
      const me = await getUserProfile();
      const l = (me.lang || me.native_lang || "es").toLowerCase();
      return l.startsWith("en") ? "en" : "es";
    }
    function t(lang, key) {
      const map = {
        en: {
          yourProfile: "Your profile",
          nativeLang: "Native language",
          countryIso: "Country (ISO) or “auto”",
          about: "About me (optional)",
          contactConfig: "Configure contact",
          regionIso: "Region (ISO or \"auto\")",
          relation: "Relationship",
          notes: "Notes (optional)",
          cancel: "Cancel",
          close: "Close",
          save: "Save",
          saving: "Saving…",
          saved: "✓ Saved",
          note: "Saving preferences by visible name for this chat."
        },
        es: {
          yourProfile: "Tu perfil",
          nativeLang: "Idioma nativo",
          countryIso: "País (ISO) o “auto”",
          about: "Sobre mí (opcional)",
          contactConfig: "Configurar contacto",
          regionIso: "Región (ISO o “auto”)",
          relation: "Relación",
          notes: "Notas (opcional)",
          cancel: "Cancelar",
          close: "Cerrar",
          save: "Guardar",
          saving: "Guardando…",
          saved: "✓ Guardado",
          note: "Guardaremos esta preferencia asociada al nombre visible del chat."
        }
      };
      return (map[lang] && map[lang][key]) || key;
    }
  
    // Relaciones localizadas y ampliadas
    function relationOptions(lang="es"){
      const es = [
        "Amigo/a","Amigo cercano","Pareja","Esposo/a",
        "Colega","Jefe/Manager","Cliente","Proveedor",
        "Familia","Hermano/a","Padre/Madre","Hijo/a",
        "Conocido/a","Vecino/a","Profesor/a","Estudiante",
        "Entrenador/a","Compañero/a de equipo","Compañero/a de cuarto",
        "Arrendador/a","Inquilino/a","Agente de soporte","Otro"
      ];
      const en = [
        "Friend","Close friend","Partner","Spouse",
        "Colleague","Manager","Client","Vendor",
        "Family","Sibling","Parent","Child",
        "Acquaintance","Neighbor","Teacher","Student",
        "Coach","Teammate","Roommate",
        "Landlord","Tenant","Support agent","Other"
      ];
      return lang==="en" ? en : es;
    }

    function buildRelationSelect(selected, lang="es", id) {
      const opts = relationOptions(lang);
      const sel = document.createElement("select");
      sel.id = id || "";
      sel.className = "wat-scroll-select";
      sel.style = baseInputCss() + ";overflow-y:auto;scroll-behavior:smooth";
      sel.dataset.baseHeight = "44px";
      ensureHoverCss();
      opts.forEach(name => {
        const o = document.createElement("option");
        o.value = name;
        o.textContent = name;
        sel.appendChild(o);
      });
      const match = opts.find(x => x.toLowerCase() === String(selected || "").toLowerCase());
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

    function baseInputCss() {
      return [
        "width:100%","height:44px",
        "border:1px solid #ddd","border-radius:12px",
        "padding:8px 12px","font-size:15px","outline:none",
        "background:#fff","color:#111"
      ].join(";");
    }
    function baseTextCss() {
      return [
        "width:100%","min-height:90px",
        "border:1px solid #ddd","border-radius:12px",
        "padding:10px 12px","font-size:15px","outline:none",
        "background:#fff","color:#111","resize:vertical"
      ].join(";");
    }
    function labelCss(){
      return "display:block;margin:12px 0 6px;font-weight:600;font-size:14px;color:#222";
    }
    function buttonCss(primary){
      return [
        "border:none","border-radius:12px","padding:10px 18px","font-size:15px","cursor:pointer",
        primary ? "background:#1a73e8;color:#fff" : "background:#f3f4f6;color:#111"
      ].join(";");
    }
  
    // chat key
    function getActiveChatKey() {
      const hdr = document.querySelector('header') || document;
      const title = (hdr.querySelector('[data-testid="conversation-info-header"]') ||
                     hdr.querySelector('h1[title]') ||
                     hdr.querySelector('header [dir="auto"]') ||
                     hdr.querySelector('[role="heading"]'));
      const t = (title && title.textContent || "").trim();
      if (t) return `wa_chat::${t}`;
      return "wa_chat::unknown";
    }
  
    // Perfil usuario
    async function getUserProfile() {
      const r = await stget([LKEY]);
      const d = r[LKEY] || { lang: "es", country: "auto", about:"", native_lang:"es" };
      if (!d.native_lang && d.lang) d.native_lang = d.lang;
      return d;
    }
    async function upsertUserProfile(patch) {
      const cur = await getUserProfile();
      const nxt = { ...cur, ...patch };
      await stset({ [LKEY]: nxt });
      return nxt;
    }
  
    // Perfil por chat
    async function getContactProfiles() { const r = await stget([CKEY]); return r[CKEY] || {}; }
    async function getForChatKey(chatKey) { const all = await getContactProfiles(); return all[chatKey] || null; }
    async function setForChatKey(chatKey, data) { const all = await getContactProfiles(); all[chatKey] = data; await stset({ [CKEY]: all }); return true; }
  
    // Modal usuario (no lo tocamos aquí, lo usa popup)
    function openUserProfileModal() { /* mantenemos el popup para esto */ }
  
    // Modal contacto (localizado + más relaciones)
    async function openEditorForActiveChat({ required = false } = {}) {
      const key = getActiveChatKey();
      const cur = await getForChatKey(key) || { lang:"en", country:"auto", relation:"Friend", notes:"" };
      const lang = await currentUiLang();
  
      const prev = document.getElementById("wat_contact_modal"); if (prev) prev.remove();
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
  
      const cont = document.createElement("div"); card.appendChild(cont);
  
      // idioma
      const lbl1 = document.createElement("label"); lbl1.style = labelCss(); lbl1.textContent = lang==="en" ? "Contact language" : "Idioma del contacto";
      const selLang = document.createElement("select"); selLang.style = baseInputCss();
      selLang.innerHTML = `<option value="en">English</option><option value="es">Español</option>`;
      selLang.value = cur.lang || "en";
      cont.append(lbl1, selLang);
  
      // país/banderas
      const lbl2 = document.createElement("label"); lbl2.style = labelCss(); lbl2.textContent = t(lang, "regionIso");
      const selCountry = buildCountrySelect(cur.country || "auto", "wat_contact_country");
      cont.append(lbl2, selCountry);
  
      // relación (localizada + opciones extra)
      const lbl3 = document.createElement("label"); lbl3.style = labelCss(); lbl3.textContent = t(lang, "relation");
      const selRel = buildRelationSelect(cur.relation || "Friend", lang, "wat_contact_relation");
      cont.append(lbl3, selRel);
  
      // notas
      const lbl4 = document.createElement("label"); lbl4.style = labelCss(); lbl4.textContent = t(lang, "notes");
      const ta = document.createElement("textarea"); ta.style = baseTextCss(); ta.placeholder = lang==="en" ? "e.g., informal tone, US slang" : "Ej: trato informal, modismos CR, etc.";
      ta.value = cur.notes || "";
      cont.append(lbl4, ta);
  
      // acciones
      const row = document.createElement("div");
      row.style = "display:flex;gap:12px;justify-content:flex-end;margin-top:14px";
      const cancel = document.createElement("button"); cancel.style = buttonCss(false); cancel.textContent = required ? t(lang,"cancel") : t(lang,"close");
      const save   = document.createElement("button"); save.style   = buttonCss(true);  save.textContent = t(lang, "save");
      row.append(cancel, save); card.appendChild(row);

      cancel.onclick = () => wrap.remove();
      save.onclick = async () => {
        save.disabled = true;
        const orig = save.textContent;
        save.textContent = t(lang, "saving");
        const data = {
          lang: selLang.value,
          country: selCountry.value,
          relation: selRel.value,
          notes: ta.value.trim()
        };
        try {
          await setForChatKey(key, data);
          save.textContent = t(lang, "saved");
          setTimeout(() => {
            wrap.remove();
          }, 800);
          return data;
        } finally {
          setTimeout(() => {
            save.disabled = false;
            save.textContent = orig;
          }, 800);
        }
      };
  
      document.body.appendChild(wrap);
      return new Promise(resolve => { save.addEventListener("click", () => resolve(true), { once:true }); });
    }
  
    async function ensureForActiveChat({ forceIfMissing } = {}) {
      const key = getActiveChatKey();
      const existing = await getForChatKey(key);
      if (existing || !forceIfMissing) return existing || null;
      return await openEditorForActiveChat({ required: true });
    }
  
    // expose
    window.WAT_PROFILE = {
      getUserProfile,
      upsertUserProfile,
      openUserProfileModal,
      buildCountrySelect,
      buildRelationSelect,
      currentUiLang,
      t
    };
  
    window.WAT_CONTACT = {
      ensureForActiveChat,
      openEditorForActiveChat,
      getForActiveChat: async () => getForChatKey(getActiveChatKey()),
      setForActiveChat: async (data) => setForChatKey(getActiveChatKey(), data),
      currentChatKey: getActiveChatKey,
      flagFromISO
    };
  })();
  