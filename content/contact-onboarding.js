// content/contact-onboarding.js
(() => {
    "use strict";
  
    const CKEY = "WATR_CONTACTS_BY_CHAT_V2";
  
    // storage helpers
    const stget = (k) => new Promise(res => chrome.storage.local.get(k, r => res(r || {})));
    const stset = (o) => new Promise(res => chrome.storage.local.set(o, () => res(true)));
  
    function getActiveChatKey() {
      const hdr = document.querySelector('header') || document;
      const title = (hdr.querySelector('[data-testid="conversation-info-header"]') ||
                     hdr.querySelector('h1[title]') ||
                     hdr.querySelector('header [dir="auto"]') ||
                     hdr.querySelector('[role="heading"]'));
      const t = (title && title.textContent || "").trim();
      return t ? `wa_chat::${t}` : "wa_chat::unknown";
    }
  
    async function getAll() { const r = await stget([CKEY]); return r[CKEY] || {}; }
    async function getForActiveChat() { const all = await getAll(); return all[getActiveChatKey()] || null; }
    async function setForActiveChat(data) { const all = await getAll(); all[getActiveChatKey()] = data; await stset({ [CKEY]: all }); }
  
    // ---- UI pieces ----
    function flag(iso) {
      const code = String(iso||"").toUpperCase(); if (!/^[A-Z]{2}$/.test(code)) return "🌐";
      const A = 127397; return String.fromCodePoint(...[...code].map(c=>c.charCodeAt(0)+A));
    }
    const COUNTRIES = ["auto","US","GB","CA","AU","IE","ES","MX","AR","CL","CO","PE","CR","UY","VE","BR","FR","IT","DE","PT","NL","SE","NO","DK"];

    function isDarkMode(){
      const html = document.documentElement;
      return html.classList.contains("dark") ||
             html.getAttribute("data-theme") === "dark" ||
             (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    }
    function cssInput(){
      const d = isDarkMode();
      return `width:100%;height:44px;border:1px solid ${d?"#555":"#ddd"};border-radius:12px;padding:8px 12px;font-size:15px;background:${d?"#2a2a2a":"#fff"};color:${d?"#eee":"#111"};outline:none`;
    }
    function cssText(){
      const d = isDarkMode();
      return `width:100%;min-height:90px;border:1px solid ${d?"#555":"#ddd"};border-radius:12px;padding:10px 12px;font-size:15px;background:${d?"#2a2a2a":"#fff"};color:${d?"#eee":"#111"};outline:none;resize:vertical`;
    }
    function cssLabel(){
      return `display:block;margin:12px 0 6px;font-weight:600;font-size:14px;color:${isDarkMode()?"#ddd":"#222"}`;
    }
    function cssBtn(p){
      const d = isDarkMode();
      return `border:none;border-radius:12px;padding:10px 18px;font-size:15px;cursor:pointer;${p?'background:#1a73e8;color:#fff':`background:${d?'#333':'#f3f4f6'};color:${d?'#eee':'#111'}`}`;
    }
  
    function buildCountrySelect(selVal){
      const s = document.createElement("select"); s.style = cssInput();
      COUNTRIES.forEach(c=>{
        const o=document.createElement("option"); o.value=c;
        o.textContent = c==="auto" ? "🌐  auto" : `${flag(c)}  ${c}`;
        if (selVal===c) o.selected = true; s.appendChild(o);
      });
      return s;
    }
  
    async function openEditor({ required=false } = {}) {
      const cur = await getForActiveChat() || { lang:"en", country:"auto", relation:"Friend", notes:"" };
  
      const prev=document.getElementById("wat_contact_modal"); if(prev) prev.remove();
      const wrap=document.createElement("div"); wrap.id="wat_contact_modal";
      wrap.style="position:fixed;inset:0;background:rgba(0,0,0,.32);z-index:999999;display:flex;align-items:center;justify-content:center";
      const card=document.createElement("div"); const d=isDarkMode();
      card.style=`width:min(560px,92vw);max-height:88vh;overflow:auto;background:${d?"#1e1e1e":"#fff"};color:${d?"#eee":"#111"};border-radius:16px;padding:18px 18px 16px;box-shadow:0 12px 32px rgba(0,0,0,.28)`;
      wrap.appendChild(card);
  
      const h2=document.createElement("div"); h2.style="font-weight:700;font-size:20px;margin:6px 0 12px"; h2.textContent="Configurar contacto"; card.appendChild(h2);
  
      const cont=document.createElement("div"); card.appendChild(cont);
  
      const l1=document.createElement("label"); l1.style=cssLabel(); l1.textContent="Idioma del contacto";
      const selLang=document.createElement("select"); selLang.style=cssInput(); selLang.innerHTML='<option value="en">English</option><option value="es">Español</option>'; selLang.value=cur.lang||"en";
  
      const l2=document.createElement("label"); l2.style=cssLabel(); l2.textContent='País (ISO) o "auto"';
      const selCountry=buildCountrySelect(cur.country||"auto");
  
      const l3=document.createElement("label"); l3.style=cssLabel(); l3.textContent="Relación";
      const selRel=document.createElement("select"); selRel.style=cssInput();
      selRel.innerHTML='<option>Friend</option><option>Sibling</option><option>Partner</option><option>Colleague</option><option>Family</option><option>Acquaintance</option>';
      selRel.value=cur.relation||"Friend";
  
      const l4=document.createElement("label"); l4.style=cssLabel(); l4.textContent="Notas (opcional)";
      const ta=document.createElement("textarea"); ta.style=cssText(); ta.placeholder="Ej: trato informal, modismos CR, etc."; ta.value=cur.notes||"";
  
      cont.append(l1,selLang,l2,selCountry,l3,selRel,l4,ta);
  
      const row=document.createElement("div"); row.style="display:flex;gap:12px;justify-content:flex-end;margin-top:14px";
      const cancel=document.createElement("button"); cancel.style=cssBtn(false); cancel.textContent="Cancelar";
      const save=document.createElement("button"); save.style=cssBtn(true); save.textContent="Guardar";
      row.append(cancel,save); card.appendChild(row);
  
      cancel.onclick=()=>wrap.remove();
      save.onclick=async()=>{
        await setForActiveChat({ lang: selLang.value, country: selCountry.value, relation: selRel.value, notes: ta.value.trim() });
        wrap.remove();
      };
  
      document.body.appendChild(wrap);
    }
  
    async function ensureForActiveChat({ forceIfMissing }={}) {
      const c = await getForActiveChat();
      if (!c && forceIfMissing) await openEditor({ required:true });
    }
  
    // expone
    window.WAT_CONTACT = {
      getForActiveChat,
      setForActiveChat,
      openEditorForActiveChat: openEditor,
      ensureForActiveChat
    };
  })();
  