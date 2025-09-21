(() => {
  "use strict";

  const root = window.WAT || (window.WAT = {});
  const ns = root.POPUP || (root.POPUP = {});
  window.WAT_POPUP = ns;

  const DEFAULT_DEMO_AUTH = {
    username: "user",
    password: "password",
    apiKey: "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"
  };

  const STR = {
    es: {
      authTitle: "Inicia sesión",
      signupTitle: "Crear cuenta",
      authHint: "Inicia sesión con tu correo y contraseña para acceder al traductor.",
      signupHint: "Crea una cuenta para acceder al traductor.",
      authEmail: "Correo",
      authEmailPh: "tu@correo.com",
      authPassword: "Contraseña",
      authPasswordPh: "Ingresa tu contraseña",
      authToken: "Token API personal",
      authTokenPh: "sk-...",
      authConfirmPassword: "Confirmar contraseña",
      authConfirmPasswordPh: "Repite tu contraseña",
      authDisplayName: "Nombre (opcional)",
      authDisplayNamePh: "Tu nombre",
      authSubmit: "Guardar y usar token",
      signupSubmit: "Crear cuenta",
      authSaving: "Guardando token…",
      signupSaving: "Creando cuenta…",
      authSaved: "✓ Token guardado",
      signupSaved: "✓ Cuenta creada",
      authError: "Error",
      authIncomplete: "Datos incompletos",
      savedTitle: "Personas guardadas",
      savedUse: "Usar",
      savedDelete: "Eliminar",
      savedDeleteAsk: "¿Eliminar esta persona?",
      logout: "Cerrar sesión",
      sessionPrefix: "Sesión",
      loginTab: "Iniciar sesión",
      signupTab: "Registrarse"
    },
    en: {
      authTitle: "Sign in",
      signupTitle: "Create account",
      authHint: "Sign in with your email and password to access the translator.",
      signupHint: "Create an account to access the translator.",
      authEmail: "Email",
      authEmailPh: "you@email.com",
      authPassword: "Password",
      authPasswordPh: "Enter your password",
      authToken: "Personal API token",
      authTokenPh: "sk-...",
      authConfirmPassword: "Confirm password",
      authConfirmPasswordPh: "Repeat your password",
      authDisplayName: "Name (optional)",
      authDisplayNamePh: "Your name",
      authSubmit: "Save and use token",
      signupSubmit: "Create account",
      authSaving: "Saving token…",
      signupSaving: "Creating account…",
      authSaved: "✓ Token saved",
      signupSaved: "✓ Account created",
      authError: "Error",
      authIncomplete: "Missing information",
      savedTitle: "Saved people",
      savedUse: "Use",
      savedDelete: "Delete",
      savedDeleteAsk: "Remove this person?",
      logout: "Log out",
      sessionPrefix: "Signed in",
      loginTab: "Sign in",
      signupTab: "Sign up"
    }
  };

  function mapAccount(account) {
    if (!account) return null;
    return {
      id: account.id || account.email,
      email: account.email,
      displayName: account.displayName || account.email
    };
  }

  function createAuthViewModel({ demoAuth } = {}) {
    const container = root.container || window.WAT_RUNTIME?.container;
    if (!container) throw new Error("[WAT/AuthVM] Container no disponible");

    const authService = container.resolve("AuthService");
    const profileService = container.resolve("ProfileService");
    const eventBus = container.resolve("EventBus");
    const loggerFactory = container.resolve("LoggerFactory");
    const logger = loggerFactory("[WAT/AuthVM]");
    const AUTH_EVENTS = window.WAT_APP_AUTH?.AUTH_EVENTS || {};

    const listeners = new Set();
    let state = {
      lang: "en",
      strings: STR.en,
      active: null,
      accounts: []
    };

    const demoCfg = { ...DEFAULT_DEMO_AUTH, ...(demoAuth || {}) };

    function getStrings(lang) {
      return STR[lang] || STR.en;
    }

    async function computeLang() {
      try {
        const profileLang = await profileService.currentUiLang();
        // Force English as default if no language is set or if it's Spanish
        return profileLang || "en";
      } catch (err) {
        logger.warn("Could not determine UI language", err);
        return "en"; // Always default to English
      }
    }

    function notify() {
      for (const cb of listeners) {
        try { cb(state); } catch (err) { logger.error("listener error", err); }
      }
    }

    async function refresh() {
      const lang = await computeLang();
      let active = null;
      let accounts = [];
      try {
        active = mapAccount(await authService.getActiveAccount());
        const list = await authService.listAccounts();
        accounts = list.map(mapAccount).filter(Boolean);
      } catch (err) {
        logger.error("No se pudo cargar cuentas", err);
      }
      state = { lang, strings: getStrings(lang), active, accounts };
      notify();
      return state;
    }

    async function ensureDemoToken(email) {
      const payload = { username: demoCfg.username, password: demoCfg.password, email };
      logger.info("Solicitando token demo", payload);
      await new Promise((resolve) => setTimeout(resolve, 220));
      if (!demoCfg.apiKey) throw new Error("DEMO_TOKEN_MISSING");
      return { apiToken: demoCfg.apiKey, displayName: email || demoCfg.username };
    }

    function normalizeEmail(email) {
      return String(email || "").trim().toLowerCase();
    }

    async function signIn({ email, token, displayName, allowDemo = true } = {}) {
      const id = normalizeEmail(email);
      if (!id) {
        const err = new Error("EMAIL_REQUIRED");
        err.code = "EMAIL_REQUIRED";
        throw err;
      }
      let finalToken = String(token || "").trim();
      let usedDemo = false;
      if (!finalToken) {
        if (!allowDemo) {
          const err = new Error("TOKEN_REQUIRED");
          err.code = "TOKEN_REQUIRED";
          throw err;
        }
        const demo = await ensureDemoToken(id);
        finalToken = demo.apiToken;
        displayName = demo.displayName;
        usedDemo = true;
      }
      await authService.signIn({ email: id, token: finalToken, displayName: displayName || id });
      await refresh();
      return { usedDemo };
    }

    async function signUp({ email, password, displayName, confirmPassword } = {}) {
      const id = normalizeEmail(email);
      if (!id) {
        const err = new Error("EMAIL_REQUIRED");
        err.code = "EMAIL_REQUIRED";
        throw err;
      }
      
      await authService.signUp({ email: id, password, displayName, confirmPassword });
      await refresh();
    }

    async function signInWithPassword({ email, password } = {}) {
      const id = normalizeEmail(email);
      if (!id) {
        const err = new Error("EMAIL_REQUIRED");
        err.code = "EMAIL_REQUIRED";
        throw err;
      }
      
      await authService.signInWithPassword({ email: id, password });
      await refresh();
    }

    async function signOut() {
      logger.info("[WAT/AuthVM] SignOut called");
      try {
        await authService.signOut();
        logger.info("[WAT/AuthVM] AuthService signOut completed");
        await refresh();
        logger.info("[WAT/AuthVM] Refresh completed after signOut");
      } catch (err) {
        logger.error("[WAT/AuthVM] SignOut failed", err);
        throw err;
      }
    }

    async function switchAccount(email) {
      await authService.switchAccount(email);
      await refresh();
    }

    async function deleteAccount(email) {
      await authService.deleteAccount(email);
      await refresh();
    }

    async function getActiveAccount() {
      return await authService.getActiveAccount();
    }

    function onChange(cb) {
      if (typeof cb === "function") listeners.add(cb);
      return () => listeners.delete(cb);
    }

    if (eventBus) {
      eventBus.subscribe(AUTH_EVENTS.SIGNED_IN, () => refresh().catch((err) => logger.error(err)));
      eventBus.subscribe(AUTH_EVENTS.SIGNED_OUT, () => refresh().catch((err) => logger.error(err)));
      eventBus.subscribe(AUTH_EVENTS.ACCOUNT_SWITCHED, () => refresh().catch((err) => logger.error(err)));
      eventBus.subscribe(AUTH_EVENTS.ACCOUNT_DELETED, () => refresh().catch((err) => logger.error(err)));
    }

    return {
      getState: () => state,
      refresh,
      signIn,
      signUp,
      signInWithPassword,
      signOut,
      switchAccount,
      deleteAccount,
      getActiveAccount,
      onChange,
      stringsForLang: getStrings
    };
  }

  ns.createAuthViewModel = ns.createAuthViewModel || createAuthViewModel;
})();
