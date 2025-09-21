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
    const signupForm = $("#signup-form");
    const authEmail = $("#auth-email");
    const authPassword = $("#auth-password");
    const authStatus = $("#auth-status");
    const authSubmit = $("#auth-submit");
    const apiToken = $("#api-token");
    const saveTokenBtn = $("#save-token");
    const tokenStatus = $("#token-status");
    const signupEmail = $("#signup-email");
    const signupPassword = $("#signup-password");
    const signupConfirmPassword = $("#signup-confirm-password");
    const signupDisplayName = $("#signup-display-name");
    const signupStatus = $("#signup-status");
    const signupSubmit = $("#signup-submit");
    const loginTab = $("#login-tab");
    const signupTab = $("#signup-tab");
    const authTitle = $("#auth-title");
    const authHint = $("#auth-hint");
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

    function setSignupStatus(text, color = "#666") {
      if (!signupStatus) return;
      signupStatus.textContent = text || "";
      if (text) {
        signupStatus.style.color = color;
      } else {
        signupStatus.removeAttribute("style");
      }
    }

    function switchToLogin() {
      if (loginTab) loginTab.classList.add("active");
      if (signupTab) signupTab.classList.remove("active");
      if (authForm) authForm.classList.add("active");
      if (signupForm) signupForm.classList.remove("active");
      if (authTitle) authTitle.textContent = latestAuthState.strings.authTitle;
      if (authHint) authHint.textContent = latestAuthState.strings.authHint;
      authEmail?.focus();
    }

    function switchToSignup() {
      if (loginTab) loginTab.classList.remove("active");
      if (signupTab) signupTab.classList.add("active");
      if (authForm) authForm.classList.remove("active");
      if (signupForm) signupForm.classList.add("active");
      if (authTitle) authTitle.textContent = latestAuthState.strings.signupTitle;
      if (authHint) authHint.textContent = latestAuthState.strings.signupHint;
      signupEmail?.focus();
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

      // Update labels and placeholders
      if (authEmailLbl) authEmailLbl.textContent = strings.authEmail;
      const authPasswordLbl = document.querySelector('label[for="auth-password"]');
      if (authPasswordLbl) authPasswordLbl.textContent = strings.authPassword;
      if (savedTitle) savedTitle.textContent = strings.savedTitle;
      if (authEmail) authEmail.placeholder = strings.authEmailPh;
      if (authPassword) authPassword.placeholder = strings.authPasswordPh;
      if (authSubmit) authSubmit.textContent = "Sign In";
      if (logoutBtn) logoutBtn.textContent = strings.logout;
      
      // Update tab buttons
      if (loginTab) loginTab.textContent = strings.loginTab;
      if (signupTab) signupTab.textContent = strings.signupTab;
      
      // Update signup form elements
      const signupEmailLbl = document.querySelector('label[for="signup-email"]');
      const signupPasswordLbl = document.querySelector('label[for="signup-password"]');
      const signupConfirmPasswordLbl = document.querySelector('label[for="signup-confirm-password"]');
      const signupDisplayNameLbl = document.querySelector('label[for="signup-display-name"]');
      
      if (signupEmailLbl) signupEmailLbl.textContent = strings.authEmail;
      if (signupPasswordLbl) signupPasswordLbl.textContent = strings.authPassword;
      if (signupConfirmPasswordLbl) signupConfirmPasswordLbl.textContent = strings.authConfirmPassword;
      if (signupDisplayNameLbl) signupDisplayNameLbl.textContent = strings.authDisplayName;
      
      if (signupEmail) signupEmail.placeholder = strings.authEmailPh;
      if (signupPassword) signupPassword.placeholder = strings.authPasswordPh;
      if (signupConfirmPassword) signupConfirmPassword.placeholder = strings.authConfirmPasswordPh;
      if (signupDisplayName) signupDisplayName.placeholder = strings.authDisplayNamePh;
      if (signupSubmit) signupSubmit.textContent = strings.signupSubmit;
      
      // Update title and hint based on current mode
      if (authTitle) {
        const isSignupMode = signupTab?.classList.contains("active");
        authTitle.textContent = isSignupMode ? strings.signupTitle : strings.authTitle;
      }
      if (authHint) {
        const isSignupMode = signupTab?.classList.contains("active");
        authHint.textContent = isSignupMode ? strings.signupHint : strings.authHint;
      }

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

      if (nativeSelect) nativeSelect.value = profile.native_lang || profile.lang || "en";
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
      const password = (authPassword?.value || "").trim();
      
      if (!email || !password) {
        setAuthStatus(`${strings.authError}: ${strings.authIncomplete}`, "#b00020");
        return;
      }
      
      setAuthStatus("Signing in...", "#666");
      if (authSubmit) authSubmit.disabled = true;
      
      try {
        await authVM.signInWithPassword({ email, password });
        setAuthStatus("✓ Signed in successfully", "#0f7b18");
        // Clear form
        if (authEmail) authEmail.value = "";
        if (authPassword) authPassword.value = "";
      } catch (err) {
        const code = err?.code;
        let message;
        if (code === "EMAIL_REQUIRED" || code === "PASSWORD_REQUIRED") {
          message = strings.authIncomplete;
        } else if (code === "USER_NOT_FOUND") {
          message = "User not found";
        } else if (code === "INVALID_PASSWORD") {
          message = "Invalid password";
        } else {
          message = err?.message || code || String(err);
        }
        setAuthStatus(`${strings.authError}: ${message}`, "#b00020");
      } finally {
        if (authSubmit) authSubmit.disabled = false;
      }
    }

    async function handleSignup(event) {
      event.preventDefault();
      const state = latestAuthState;
      const strings = state.strings;
      const email = (signupEmail?.value || "").trim();
      const password = (signupPassword?.value || "").trim();
      const confirmPassword = (signupConfirmPassword?.value || "").trim();
      const displayName = (signupDisplayName?.value || "").trim();
      
      if (!email || !password || !confirmPassword) {
        setSignupStatus(`${strings.authError}: ${strings.authIncomplete}`, "#b00020");
        return;
      }
      
      setSignupStatus(strings.signupSaving, "#666");
      if (signupSubmit) signupSubmit.disabled = true;
      
      try {
        await authVM.signUp({ email, password, displayName, confirmPassword });
        setSignupStatus(strings.signupSaved, "#0f7b18");
        // Clear form
        if (signupEmail) signupEmail.value = "";
        if (signupPassword) signupPassword.value = "";
        if (signupConfirmPassword) signupConfirmPassword.value = "";
        if (signupDisplayName) signupDisplayName.value = "";
        // Switch to login tab
        switchToLogin();
      } catch (err) {
        const code = err?.code;
        let message;
        if (code === "EMAIL_REQUIRED" || code === "PASSWORD_REQUIRED" || code === "PASSWORDS_MISMATCH") {
          message = strings.authIncomplete;
        } else if (code === "USER_EXISTS") {
          message = "User already exists";
        } else if (code === "PASSWORD_TOO_SHORT") {
          message = "Password too short";
        } else if (code === "PASSWORD_NO_LETTER" || code === "PASSWORD_NO_NUMBER") {
          message = "Password must contain letters and numbers";
        } else {
          message = err?.message || code || String(err);
        }
        setSignupStatus(`${strings.authError}: ${message}`, "#b00020");
      } finally {
        if (signupSubmit) signupSubmit.disabled = false;
      }
    }

    async function handleSaveToken() {
      if (!saveTokenBtn) return;
      const token = (apiToken?.value || "").trim();
      
      if (!token) {
        setTokenStatus("Please enter a valid API token", "#b00020");
        return;
      }
      
      const btn = saveTokenBtn;
      const status = tokenStatus;
      const orig = btn.textContent;
      
      btn.disabled = true;
      btn.textContent = "Saving...";
      
      try {
        // Update the current account with the new token
        const currentAccount = await authVM.getActiveAccount();
        if (currentAccount) {
          await authVM.signIn({ 
            email: currentAccount.email, 
            token: token, 
            displayName: currentAccount.displayName 
          });
          setTokenStatus("✓ Token saved successfully", "#0f7b18");
          if (apiToken) apiToken.value = "";
        } else {
          setTokenStatus("Error: No active account", "#b00020");
        }
      } catch (err) {
        setTokenStatus(`Error: ${err?.message || err}`, "#b00020");
      } finally {
        btn.disabled = false;
        btn.textContent = orig;
      }
    }

    function setTokenStatus(text, color = "#666") {
      if (!tokenStatus) return;
      tokenStatus.textContent = text || "";
      if (text) {
        tokenStatus.style.color = color;
      } else {
        tokenStatus.removeAttribute("style");
      }
    }

    async function handleLogout() {
      console.log("[WAT/popup] Logout button clicked");
      try {
        await authVM.signOut();
        console.log("[WAT/popup] Logout successful");
        authEmail?.focus();
      } catch (err) {
        console.error("[WAT/popup] Logout failed", err);
      }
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
    signupForm?.addEventListener("submit", handleSignup);
    loginTab?.addEventListener("click", switchToLogin);
    signupTab?.addEventListener("click", switchToSignup);
    saveTokenBtn?.addEventListener("click", handleSaveToken);
    logoutBtn?.addEventListener("click", handleLogout);
    saveProfileBtn?.addEventListener("click", handleProfileSave);
    nativeSelect?.addEventListener("change", () => {
      updatePlaceholder();
    });
  }

  ns.bootstrap = ns.bootstrap || bootstrap;
})();
