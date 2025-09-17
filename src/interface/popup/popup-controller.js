(() => {
  "use strict";

  const root = window.WAT || (window.WAT = {});
  const ns = root.POPUP || (root.POPUP = {});
  window.WAT_POPUP = ns;

  const $ = (sel) => document.querySelector(sel);

  function bootstrap() {
    if (!ns.createAuthViewModel || !ns.createProfileViewModel) {
      console.warn("[WAT/popup] ViewModels no disponibles");
      return;
    }

    const authVM = ns.createAuthViewModel();
    const profileVM = ns.createProfileViewModel();

    const authView = $("#auth-view");
    const appView = $("#app-view");
    const authForm = $("#auth-form");
    const authEmail = $("#auth-email");
    const authToken = $("#auth-token");
    const authStatus = $("#auth-status");
    const authSubmit = $("#auth-submit");
    const savedBlock = $("#auth-saved");
    const savedList = $("#auth-saved-list");
    const logoutBtn = $("#logout-btn");
    const sessionInfo = $("#session-info");
    const sessionEmail = $("#session-email");
    const authEmailLbl = document.querySelector('label[for="auth-email"]');
    const authTokenLbl = document.querySelector('label[for="auth-token"]');
    const savedTitle = $("#saved-title");
    const saveProfileBtn = $("#save-me");
    const nativeSelect = $("#native");
    const aboutInput = $("#about");
    const statusProfile = $("#me-status");
    const helpHint = $("#help-hint");

    let countrySelEl = null;
    let latestAuthState = authVM.getState();
    let latestProfileState = profileVM.getState();

    function setAuthStatus(text, color = "#666") {
      if (!authStatus) return;
      authStatus.textContent = text || "";
      if (text) {
        authStatus.style.color = color;
      } else {
        authStatus.removeAttribute("style");
      }
    }

    function showAuthView() {
      authView?.classList.remove("hidden");
      appView?.classList.add("hidden");
    }

    function showAppView() {
      appView?.classList.remove("hidden");
      authView?.classList.add("hidden");
    }

    function renderSavedUsers(state) {
      if (!savedBlock || !savedList) return;
      savedList.replaceChildren();
      const users = state.accounts || [];
      if (!users.length) {
        savedBlock.classList.add("hidden");
        return;
      }
      savedBlock.classList.remove("hidden");
      const strings = state.strings;
      users.forEach((user) => {
        const row = document.createElement("div");
        row.className = "auth-user" + (state.active && state.active.id === user.id ? " is-active" : "");

        const name = document.createElement("div");
        name.className = "auth-user-name";
        name.textContent = user.displayName || user.email || user.id;

        const actions = document.createElement("div");
        actions.className = "auth-user-actions";

        const useBtn = document.createElement("button");
        useBtn.className = "mini-btn primary";
        useBtn.type = "button";
        useBtn.textContent = strings.savedUse;
        useBtn.addEventListener("click", async () => {
          await authVM.switchAccount(user.id);
        });

        const delBtn = document.createElement("button");
        delBtn.className = "mini-btn";
        delBtn.type = "button";
        delBtn.textContent = strings.savedDelete;
        delBtn.addEventListener("click", async () => {
          if (!confirm(strings.savedDeleteAsk)) return;
          await authVM.deleteAccount(user.id);
        });

        actions.appendChild(useBtn);
        actions.appendChild(delBtn);

        row.appendChild(name);
        row.appendChild(actions);
        savedList.appendChild(row);
      });
    }

    function renderAuth(state) {
      latestAuthState = state;
      const strings = state.strings;

      if (authEmailLbl) authEmailLbl.textContent = strings.authEmail;
      if (authTokenLbl) authTokenLbl.textContent = strings.authToken;
      if (savedTitle) savedTitle.textContent = strings.savedTitle;
      if (authEmail) authEmail.placeholder = strings.authEmailPh;
      if (authToken) authToken.placeholder = strings.authTokenPh;
      if (authSubmit) authSubmit.textContent = strings.authSubmit;
      if (logoutBtn) logoutBtn.textContent = strings.logout;
      const authTitle = $("#auth-title");
      const authHint = $("#auth-hint");
      if (authTitle) authTitle.textContent = strings.authTitle;
      if (authHint) authHint.textContent = strings.authHint;

      if (state.active) {
        showAppView();
      } else {
        showAuthView();
        authEmail?.focus();
      }

      if (sessionInfo) {
        if (!state.active) {
          sessionInfo.style.display = "none";
          if (sessionEmail) sessionEmail.textContent = "";
        } else {
          sessionInfo.style.display = "flex";
          if (sessionEmail) sessionEmail.textContent = `${strings.sessionPrefix}: ${state.active.email || state.active.id}`;
        }
      }

      renderSavedUsers(state);
    }

    function mountFlagSelect(selected) {
      const wrap = $("#country-wrap");
      if (!wrap) return null;
      wrap.replaceChildren();
      const builder = window.WAT_PROFILE?.buildCountrySelect;
      let sel = null;
      if (typeof builder === "function") {
        sel = builder(selected || "auto", "wat_user_country_popup");
      }
      if (!sel) {
        sel = document.createElement("select");
        sel.id = "wat_user_country_popup";
        sel.className = "wat-scroll-select";
        sel.style = "width:100%;height:44px;border:1px solid #ddd;border-radius:12px;padding:8px 12px;font-size:15px;outline:none;background:#fff;color:#111";
        sel.innerHTML = `<option value="auto">🌐  auto</option><option value="US">🇺🇸 United States</option>`;
        sel.addEventListener("change", () => sel.blur());
      }
      wrap.appendChild(sel);
      return sel;
    }

    function renderProfile(state) {
      latestProfileState = state;
      const strings = state.strings || {};
      const profile = state.profile || {};

      const pane = $("#me");
      if (!pane) return;
      const labels = pane.querySelectorAll(".lbl");
      const header = pane.querySelector("h3");
      if (header) header.textContent = strings.me || "";
      if (labels[0]) labels[0].textContent = strings.native || "";
      if (labels[1]) labels[1].textContent = strings.country || "";
      if (labels[2]) labels[2].textContent = strings.about || "";

      if (saveProfileBtn) saveProfileBtn.textContent = strings.save || "";

      if (nativeSelect) nativeSelect.value = profile.native_lang || profile.lang || "es";
      countrySelEl = mountFlagSelect(profile.country || "auto");
      if (aboutInput) {
        aboutInput.value = profile.about || "";
        aboutInput.placeholder = strings.aboutPh || "";
      }
      if (statusProfile) {
        statusProfile.textContent = "";
        statusProfile.removeAttribute("style");
      }
      if (helpHint) helpHint.innerHTML = strings.help || "";
      updatePlaceholder();
    }

    async function handleLogin(event) {
      event.preventDefault();
      const state = latestAuthState;
      const strings = state.strings;
      const email = (authEmail?.value || "").trim();
      if (!email) {
        setAuthStatus(`${strings.authError}: ${strings.authIncomplete}`, "#b00020");
        return;
      }
      setAuthStatus(strings.authSaving, "#666");
      if (authSubmit) authSubmit.disabled = true;
      try {
        const token = (authToken?.value || "").trim();
        await authVM.signIn({ email, token, allowDemo: true });
        setAuthStatus(strings.authSaved, "#0f7b18");
        if (authToken) authToken.value = "";
      } catch (err) {
        const code = err?.code;
        let message;
        if (code === "EMAIL_REQUIRED" || code === "TOKEN_REQUIRED" || code === "TOKEN_INVALID") {
          message = strings.authIncomplete;
        } else {
          message = err?.message || code || String(err);
        }
        setAuthStatus(`${strings.authError}: ${message}`, "#b00020");
      } finally {
        if (authSubmit) authSubmit.disabled = false;
      }
    }

    async function handleLogout() {
      await authVM.signOut();
      authEmail?.focus();
    }

    async function handleProfileSave() {
      if (!saveProfileBtn) return;
      const strings = latestProfileState.strings || {};
      const btn = saveProfileBtn;
      const status = statusProfile;
      const orig = btn.textContent;
      btn.disabled = true;
      btn.textContent = strings.saving || "…";
      if (status) {
        status.textContent = "";
        status.removeAttribute("style");
      }
      try {
        const countryVal = (countrySelEl?.value || "auto").trim();
        const aboutValue = ((aboutInput && aboutInput.value) || "").trim();
        await profileVM.saveProfile({
          native_lang: nativeSelect?.value,
          lang: nativeSelect?.value,
          country: countryVal || "auto",
          about: aboutValue
        });
        btn.textContent = strings.saved || "✓";
        setTimeout(() => {
          btn.disabled = false;
          btn.textContent = orig;
        }, 1200);
      } catch (err) {
        btn.disabled = false;
        btn.textContent = orig;
        if (status) {
          status.textContent = `Error: ${err?.message || err}`;
          status.style.color = "#b00020";
        }
      }
    }

    function updatePlaceholder() {
      if (!aboutInput || !nativeSelect) return;
      const val = nativeSelect.value.toLowerCase();
      const strings = profileVM.stringsForLang(val);
      aboutInput.placeholder = strings.aboutPh || "";
    }

    authVM.onChange(renderAuth);
    profileVM.onChange(renderProfile);

    authVM.refresh().catch((err) => console.error(err));
    profileVM.refresh().catch((err) => console.error(err));

    authForm?.addEventListener("submit", handleLogin);
    logoutBtn?.addEventListener("click", handleLogout);
    saveProfileBtn?.addEventListener("click", handleProfileSave);
    nativeSelect?.addEventListener("change", () => {
      updatePlaceholder();
    });
  }

  ns.bootstrap = ns.bootstrap || bootstrap;
})();
