(() => {
  "use strict";

  const ns = window.WAT_APP_AUTH || (window.WAT_APP_AUTH = {});
  const AUTH_EVENTS = ns.AUTH_EVENTS;
  const makeError = window.WAT_DOMAIN_AUTH?.createAuthError;
  const normalizeEmail = window.WAT_DOMAIN_AUTH?.normalizeEmail;

  function createAPIAuthService({ apiClient, eventBus, logger }) {
    if (!apiClient) throw new Error("[WAT/api-auth-service] apiClient requerido");
    const bus = eventBus || { publish: () => {} };
    const log = logger || console;
    
    log.info("[WAT/APIAuthService] API Auth Service initialized");

    async function signIn({ email, token, displayName, credentials } = {}) {
      const id = normalizeEmail ? normalizeEmail(email) : String(email || "").trim().toLowerCase();
      if (!id) throw makeError ? makeError("EMAIL_INVALID", "Correo inválido") : new Error("Correo inválido");

      let finalToken = String(token || "").trim();
      if (!finalToken) throw makeError ? makeError("TOKEN_INVALID", "Token requerido") : new Error("Token requerido");

      // For API-based auth, we'll store the token in localStorage as a fallback
      // since the API doesn't handle token-based authentication yet
      const account = {
        email: id,
        displayName: displayName || id,
        token: finalToken,
        createdAt: Date.now()
      };

      // Store in localStorage as fallback
      localStorage.setItem('wat_active_account', JSON.stringify(account));
      
      bus.publish?.(AUTH_EVENTS?.SIGNED_IN || "auth:signed-in", { account });
      return account;
    }

    async function signOut() {
      localStorage.removeItem('wat_active_account');
      bus.publish?.(AUTH_EVENTS?.SIGNED_OUT || "auth:signed-out", {});
    }

    async function switchAccount(email) {
      // For API-based auth, switching accounts means signing in with password
      throw new Error("Account switching not supported with API authentication");
    }

    async function deleteAccount(email) {
      // Account deletion would need to be implemented in the API
      throw new Error("Account deletion not implemented");
    }

    async function getActiveAccount() {
      try {
        const stored = localStorage.getItem('wat_active_account');
        if (stored) {
          return JSON.parse(stored);
        }

        // Try to get from API
        const response = await apiClient.get('/auth/active');
        if (response.success) {
          const account = {
            email: response.user.email,
            displayName: response.user.displayName,
            createdAt: response.user.createdAt
          };
          localStorage.setItem('wat_active_account', JSON.stringify(account));
          return account;
        }
        
        return null;
      } catch (err) {
        log.error("[WAT/api-auth-service] Error getting active account", err);
        return null;
      }
    }

    async function listAccounts() {
      // For API-based auth, we only support one active account
      const active = await getActiveAccount();
      return active ? [active] : [];
    }

    async function signUp({ email, password, displayName, confirmPassword } = {}) {
      log.info("[WAT/APIAuthService] SignUp attempt via API", { email });
      const id = normalizeEmail ? normalizeEmail(email) : String(email || "").trim().toLowerCase();
      if (!id) throw makeError ? makeError("EMAIL_INVALID", "Correo inválido") : new Error("Correo inválido");

      // Basic validation
      if (!password) {
        throw makeError ? makeError("PASSWORD_REQUIRED", "Password is required") : new Error("Password is required");
      }

      if (password !== confirmPassword) {
        throw makeError ? makeError("PASSWORDS_MISMATCH", "Passwords do not match") : new Error("Passwords do not match");
      }

      try {
        const response = await apiClient.post('/auth/signup', {
          email: id,
          password,
          displayName: displayName || id,
          confirmPassword
        });

        if (response.success) {
          const account = {
            email: id,
            displayName: displayName || id,
            createdAt: Date.now()
          };
          
          bus.publish?.(AUTH_EVENTS?.SIGNED_UP || "auth:signed-up", { account });
          return account;
        }
        
        throw new Error(response.error || "Signup failed");
      } catch (err) {
        log.error("[WAT/api-auth-service] Signup failed", err);
        
        // Map common error messages
        if (err.message.includes('User already exists')) {
          const authError = makeError ? makeError("USER_EXISTS", "User already exists") : new Error("User already exists");
          authError.code = "USER_EXISTS";
          throw authError;
        }
        
        throw err;
      }
    }

    async function signInWithPassword({ email, password } = {}) {
      const id = normalizeEmail ? normalizeEmail(email) : String(email || "").trim().toLowerCase();
      if (!id) throw makeError ? makeError("EMAIL_INVALID", "Correo inválido") : new Error("Correo inválido");

      try {
        const response = await apiClient.post('/auth/signin', {
          email: id,
          password
        });

        if (response.success) {
          const account = {
            email: response.user.email,
            displayName: response.user.displayName,
            createdAt: response.user.createdAt
          };
          
          // Store in localStorage
          localStorage.setItem('wat_active_account', JSON.stringify(account));
          
          bus.publish?.(AUTH_EVENTS?.SIGNED_IN || "auth:signed-in", { account });
          return account;
        }
        
        throw new Error(response.error || "Signin failed");
      } catch (err) {
        log.error("[WAT/api-auth-service] Signin failed", err);
        
        // Map common error messages
        if (err.message.includes('Invalid credentials')) {
          const authError = makeError ? makeError("INVALID_CREDENTIALS", "Invalid email or password") : new Error("Invalid email or password");
          authError.code = "INVALID_CREDENTIALS";
          throw authError;
        }
        
        throw err;
      }
    }

    return {
      signIn,
      signUp,
      signInWithPassword,
      signOut,
      switchAccount,
      deleteAccount,
      getActiveAccount,
      listAccounts
    };
  }

  ns.createAPIAuthService = ns.createAPIAuthService || createAPIAuthService;
})();
