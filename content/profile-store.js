// Persistencia de perfil de usuario y de contacto por chat (con banderas)
(() => {
    "use strict";
  
    const LKEY = "WATR_USER_PROFILE_V1";
    const CKEY = "WATR_CONTACTS_BY_CHAT_V2";
  
    // storage
    const stget = (keys) => new Promise(res => chrome.storage.local.get(keys, r => res(r || {})));
    const stset = (obj)  => new Promise(res => chrome.storage.local.set(obj, () => res(true)));
  
    // flags
    function flagFromISO(iso) {
      const code = String(iso || "").toUpperCase().trim();
      if (!/^[A-Z]{2}$/.test(code)) return "🌐";
      const A = 127397;
      return String.fromCodePoint(...[...code].map(c => c.charCodeAt(0) + A));
    }
  
    const COUNTRIES = [
      { code: "US", name: "United States" },{ code: "GB", name: "United Kingdom" },
      { code: "CA", name: "Canada" },{ code: "AU", name: "Australia" },{ code: "IE", name: "Ireland" },
      { code: "ES", name: "España" },{ code: "MX", name: "México" },{ code: "AR", name: "Argentina" },
      { code: "CL", name: "Chile" },{ code: "CO", name: "Colombia" },{ code: "PE", name: "Perú" },
      { code: "CR", name: "Costa Rica" },{ code: "UY", name: "Uruguay" },{ code: "VE", name: "Venezuela" },
      { code: "BR", name: "Brasil" },
      { code: "DE", name: "Deutschland" },{ code: "FR", name: "France" },{ code: "IT", name: "Italia" },
      { code: "PT", name: "Portugal" },{ code: "NL", name: "Netherlands" },{ code: "SE", name: "Sverige" },
      { code: "NO", name: "Norge" },{ code: "DK", name: "Danmark" }
    ];
  
    function baseInputCss() {
      return [
        "width:100%","height:44px","border:1px solid #ddd","border-radius:12px",
        "padding:8px 12px","font-size:15px","outline:none","background:#fff"
      ].join(";");
    }
    function baseTextCss() {
      return [
        "width:100%","min-height:90px","border:1px solid #ddd","border-radius:12px",
        "padding:10px 12px","font-size:15px","outline:none","background:#fff","resize:vertical"
      ].join(";");
    }
    function labelCss(){ return "display:block;margin:12px 0 6px;font-weight:600;font-size:14px;color:#222"; }
    function buttonCss(primary){
      return [
        "border:none","border-radius:12px","padding:10px 18px","font-size:15px","cursor:pointer",
        primary ? "background:#1a73e8;color:#fff" : "background:#f3f4f6;color:#111"
      ].join(";");
    }
  
    function buildCountrySelect(selected, id) {
      const sel = document.createElement("select");
      sel.id = id || "";
      sel.style = baseInputCss();
      const optAuto = document.createElement("option");
      optAuto.value = "auto";
      optAuto.textContent = "🌐  auto";
      sel.appendChild(optAuto);
      COUNTRIES.forEach(c => {
        const o = document.createElement("option");
        o.value = c.code;
        o.textContent = `${flagFromISO(c.code)}  ${c.name}`;
        if ((selected || "").toUpperCase() === c.code) o.selected = true;
        sel.appendChild(o);
      });
      return sel;
    }
  
    // idiomas con banderas típicas
    function buildLangSelect(selected) {
      const sel = document.createElement("select");
      sel.style = baseInputCss();
      const opts = [
        { v:"es", label:`${flagFromISO("ES")}  Español` },
        { v:"en", label:`${flagFromISO("US")}  English` }
      ];
      for (const o of opts) {
        const op = document.createElement("option");
        op.value = o.v; op.textContent = o.label;
        if ((selected||"es") === o.v) op.selected = true;
        sel.appendChild(op);
      }
      return sel;
    }
  
    function getActiveChatKey() {
      const hdr = document.querySelector('header') || document;
      const title = (hdr.querySelector('[data-testid="conversation-info-header"]') ||
                     hdr.querySelector('h1[title]') ||
                     hdr.querySelector('header [dir="auto"]') ||
                     hdr.querySelector('[role="heading"]'));
      const t = (title && title.textContent || "").trim();
      return t ? `wa_chat::${t}` : "wa_chat::unknown";
    }
  
    // user profile
    async function getUserProfile() {
      const r = await stget([LKEY]);
      return r[LKEY] || { native_lang: "es", country: "auto", about: "" };
    }
    async function upsertUserProfile(patch) {
      const cur = await getUserProfile();
      const nxt = { ...cur, ...patch };
      await stset({ [LKEY]: nxt });
      return nxt;
    }
  
    // contacts
    async function getContactProfiles() {
      const r = await stget([CKEY]); return r[CKEY] || {};
    }
    async function getForChatKey(chatKey) {
      const all = await getContactProfiles();
      return all[chatKey] || null;
    }
    async function setForChatKey(chatKey, data) {
      const all = await getContactProfiles();
      all[chatKey] = data;
      await stset({ [CKEY]: all });
      return true;
    }
  
    // popup "Mi perfil"
    function openUserProfileModal() {
      const prev = document.getElementById("wat_profile_modal"); if (prev) prev.remove();
  
      const wrap = document.createElement("div");
      wrap.id = "wat_profile_modal";
      wrap.style = "position:fixed;inset:0;background:rgba(0,0,0,.32);z-index:999999;display:flex;align-items:center;justify-content:center";
      const card = document.createElement("div");
      card.style = "width:min(560px,92vw);max-height:88vh;overflow:auto;background:#fff;border-radius:16px;padding:18px 18px 16px;box-shadow:0 12px 32px rgba(0,0,0,.28)";
      wrap.appendChild(card);
  
      const h2 = document.createElement("div");
      h2.style = "font-weight:700;font-size:20px;margin:6px 0 12px";
      h2.textContent = "Tu perfil";
      card.appendChild(h2);
  
      const cont = document.createElement("div");
      card.appendChild(cont);
  
      (async () => {
        const me = await getUserProfile();
  
        const lbl1 = document.createElement("label"); lbl1.style = labelCss(); lbl1.textContent = "Idioma nativo";
        const selLang = buildLangSelect(me.native_lang || "es");
  
        const lbl2 = document.createElement("label"); lbl2.style = labelCss(); lbl2.textContent = 'País (ISO) o “auto”';
        const selCountry = buildCountrySelect(me.country || "auto", "wat_user_country");
  
        const lbl3 = document.createElement("label"); lbl3.style = labelCss(); lbl3.textContent = "Sobre mí (opcional)";
        const ta = document.createElement("textarea"); ta.style = baseTextCss(); ta.placeholder = "Breve descripción";
        ta.value = me.about || "";
  
        cont.append(lbl1, selLang, lbl2, selCountry, lbl3, ta);
  
        const row = document.createElement("div");
        row.style = "display:flex;gap:12px;justify-content:flex-end;margin-top:14px";
        const cancel = document.createElement("button"); cancel.style = buttonCss(false); cancel.textContent = "Cerrar";
        const save   = document.createElement("button"); save.style   = buttonCss(true);  save.textContent = "Guardar";
        row.append(cancel, save); card.appendChild(row);
  
        cancel.onclick = () => wrap.remove();
        save.onclick = async () => {
          try {
            await upsertUserProfile({ native_lang: selLang.value, country: selCountry.value, about: ta.value.trim() });
            wrap.remove();
          } catch (e) { alert("Error al guardar perfil: " + e); }
        };
      })();
  
      document.body.appendChild(wrap);
    }
  
    // contacto actual (tuerca)
    async function ensureForActiveChat({ forceIfMissing } = {}) {
      const key = getActiveChatKey();
      const existing = await getForChatKey(key);
      if (existing || !forceIfMissing) return existing || null;
      return await openEditorForActiveChat({ required: true });
    }
  
    async function openEditorForActiveChat({ required = false } = {}) {
      const key = getActiveChatKey();
      const cur = await getForChatKey(key) || { lang:"en", country:"US", relation:"Friend", notes:"" };
  
      const prev = document.getElementById("wat_contact_modal"); if (prev) prev.remove();
      const wrap = document.createElement("div");
      wrap.id = "wat_contact_modal";
      wrap.style = "position:fixed;inset:0;background:rgba(0,0,0,.32);z-index:999999;display:flex;align-items:center;justify-content:center";
      const card = document.createElement("div");
      card.style = "width:min(560px,92vw);max-height:88vh;overflow:auto;background:#fff;border-radius:16px;padding:18px 18px 16px;box-shadow:0 12px 32px rgba(0,0,0,.28)";
      wrap.appendChild(card);
  
      const h2 = document.createElement("div");
      h2.style = "font-weight:700;font-size:20px;margin:6px 0 12px";
      h2.textContent = "Configurar contacto";
      card.appendChild(h2);
  
      const cont = document.createElement("div"); card.appendChild(cont);
  
      const lbl1 = document.createElement("label"); lbl1.style = labelCss(); lbl1.textContent = "Idioma del contacto";
      const selLang = buildLangSelect(cur.lang || "en");
  
      const lbl2 = document.createElement("label"); lbl2.style = labelCss(); lbl2.textContent = 'Región (ISO o "auto")';
      const selCountry = buildCountrySelect(cur.country || "US", "wat_contact_country");
  
      const lbl3 = document.createElement("label"); lbl3.style = labelCss(); lbl3.textContent = "Relación";
      const selRel = document.createElement("select"); selRel.style = baseInputCss();
      selRel.innerHTML = `
        <option>Friend</option><option>Sibling</option><option>Partner</option>
        <option>Colleague</option><option>Family</option><option>Acquaintance</option>`;
      selRel.value = cur.relation || "Friend";
  
      const lbl4 = document.createElement("label"); lbl4.style = labelCss(); lbl4.textContent = "Notas (opcional)";
      const ta = document.createElement("textarea"); ta.style = baseTextCss(); ta.placeholder = "Ej: trato informal, modismos CR, etc.";
      ta.value = cur.notes || "";
  
      cont.append(lbl1, selLang, lbl2, selCountry, lbl3, selRel, lbl4, ta);
  
      const row = document.createElement("div");
      row.style = "display:flex;gap:12px;justify-content:flex-end;margin-top:14px";
      const cancel = document.createElement("button"); cancel.style = buttonCss(false); cancel.textContent = required ? "Cancelar" : "Cerrar";
      const save   = document.createElement("button"); save.style   = buttonCss(true);  save.textContent = "Guardar";
      row.append(cancel, save); card.appendChild(row);
  
      cancel.onclick = () => { wrap.remove(); };
      save.onclick = async () => {
        const data = {
          lang: selLang.value,
          country: selCountry.value,
          relation: selRel.value,
          notes: ta.value.trim()
        };
        await setForChatKey(key, data);
        wrap.remove();
        return data;
      };
  
      document.body.appendChild(wrap);
      return new Promise(resolve => { save.addEventListener("click", () => resolve(true), { once:true }); });
    }
  
    // expose
    window.WAT_PROFILE = { getUserProfile, upsertUserProfile, openUserProfileModal };
    window.WAT_CONTACT = {
      ensureForActiveChat,
      openEditorForActiveChat,
      getForActiveChat: async () => getForChatKey(getActiveChatKey()),
      setForActiveChat: async (data) => setForChatKey(getActiveChatKey(), data),
      currentChatKey: getActiveChatKey,
      flagFromISO
    };
  })();
  