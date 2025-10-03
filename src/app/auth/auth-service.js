(() => {
  "use strict";

  const ns = window.WAT_APP_AUTH || (window.WAT_APP_AUTH = {});
  const AUTH_EVENTS = ns.AUTH_EVENTS;
  const makeError = window.WAT_DOMAIN_AUTH?.createAuthError;
  const normalizeEmail = window.WAT_DOMAIN_AUTH?.normalizeEmail;
  const createUserRegistration = window.WAT_DOMAIN_AUTH?.createUserRegistration;
  const hashPassword = window.WAT_DOMAIN_AUTH?.hashPassword;
  const verifyPassword = window.WAT_DOMAIN_AUTH?.verifyPassword;

  function createAuthService({ repository, eventBus, logger, tokenProvider }) {
    if (!repository) throw new Error("[WAT/auth-service] repository requerido");
    const bus = eventBus || { publish: () => {} };
    const log = logger || console;
    
    // Check if we should use API instead of local storage
    const useAPI = window.location && window.location.protocol === 'chrome-extension:';
    
    if (useAPI) {
      log.info("[WAT/auth-service] Using API mode for browser extension");
      // Test API connectivity first
      testAPIConnectivity().then(isConnected => {
        if (isConnected) {
          log.info("[WAT/auth-service] API server is reachable");
        } else {
          log.warn("[WAT/auth-service] API server is not reachable, falling back to local storage");
        }
      });
      return createAPIAuthService({ apiClient: createAPIClient(), eventBus: bus, logger: log });
    }
    
    async function testAPIConnectivity() {
      try {
        log.info("[WAT/auth-service] Testing API connectivity to http://localhost:3000/api/test");
        const response = await fetch('http://localhost:3000/api/test');
        log.info("[WAT/auth-service] API connectivity test response", { 
          status: response.status, 
          ok: response.ok,
          statusText: response.statusText
        });
        return response.ok;
      } catch (err) {
        log.error("[WAT/auth-service] API connectivity test failed", { 
          error: err.message, 
          name: err.name,
          stack: err.stack
        });
        console.error("[WAT/auth-service] Full connectivity error:", err);
        return false;
      }
    }
    
    function createAPIClient() {
      const baseURL = "http://localhost:3000/api";
      return {
        async post(endpoint, data) {
          try {
            log.info("[WAT/APIClient] Making POST request", { endpoint, data: { ...data, password: '[HIDDEN]' } });
            const response = await fetch(`${baseURL}${endpoint}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(data)
            });
            
            log.info("[WAT/APIClient] Response received", { status: response.status, ok: response.ok });
            
            if (!response.ok) {
              const errorData = await response.json();
              log.error("[WAT/APIClient] API error response", { status: response.status, error: errorData });
              throw new Error(errorData.error || 'API request failed');
            }
            
            const result = await response.json();
            log.info("[WAT/APIClient] API success response", { result });
            return result;
          } catch (err) {
            log.error("[WAT/APIClient] API POST request failed", { 
              endpoint, 
              error: err.message, 
              stack: err.stack,
              name: err.name,
              cause: err.cause,
              fullError: err.toString()
            });
            console.error("[WAT/APIClient] Full POST error object:", err);
            throw err;
          }
        },
        async get(endpoint) {
          try {
            log.info("[WAT/APIClient] Making GET request", { endpoint, url: `${baseURL}${endpoint}` });
            const response = await fetch(`${baseURL}${endpoint}`);
            log.info("[WAT/APIClient] GET response received", { status: response.status, ok: response.ok });
            
            if (!response.ok) {
              const errorData = await response.json();
              throw new Error(errorData.error || 'API request failed');
            }
            return await response.json();
          } catch (err) {
            log.error("[WAT/APIClient] API GET request failed", { 
              endpoint, 
              error: err.message, 
              stack: err.stack,
              name: err.name,
              cause: err.cause,
              fullError: err.toString()
            });
            console.error("[WAT/APIClient] Full error object:", err);
            throw err;
          }
        }
      };
    }
    
    function createAPIAuthService({ apiClient, eventBus, logger }) {
      const bus = eventBus || { publish: () => {} };
      const log = logger || console;
      
      log.info("[WAT/APIAuthService] API Auth Service initialized");
      
      async function signUp({ email, password, displayName, confirmPassword } = {}) {
        log.info("[WAT/APIAuthService] SignUp attempt via API", { email });
        const id = normalizeEmail ? normalizeEmail(email) : String(email || "").trim().toLowerCase();
        if (!id) throw makeError ? makeError("EMAIL_INVALID", "Correo inválido") : new Error("Correo inválido");

        if (!password) {
          throw makeError ? makeError("PASSWORD_REQUIRED", "Password is required") : new Error("Password is required");
        }

        if (password !== confirmPassword) {
          throw makeError ? makeError("PASSWORDS_MISMATCH", "Passwords do not match") : new Error("Passwords do not match");
        }

        try {
          log.info("[WAT/APIAuthService] Sending signup request to API", { email: id });
          const response = await apiClient.post('/auth/signup', {
            email: id,
            password,
            displayName: displayName || id,
            confirmPassword
          });

          log.info("[WAT/APIAuthService] API response received", { success: response.success, message: response.message });

          if (response.success) {
            const account = {
              email: id,
              displayName: displayName || id,
              createdAt: Date.now()
            };
            
            log.info("[WAT/APIAuthService] User account created successfully", { email: id });
            bus.publish?.(AUTH_EVENTS?.SIGNED_UP || "auth:signed-up", { account });
            return account;
          }
          
          throw new Error(response.error || "Signup failed");
        } catch (err) {
          log.error("[WAT/APIAuthService] Signup failed", { error: err.message, stack: err.stack });
          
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
            
            localStorage.setItem('wat_active_account', JSON.stringify(account));
            
            bus.publish?.(AUTH_EVENTS?.SIGNED_IN || "auth:signed-in", { account });
            return account;
          }
          
          throw new Error(response.error || "Signin failed");
        } catch (err) {
          log.error("[WAT/APIAuthService] Signin failed", err);
          
          if (err.message.includes('Invalid credentials')) {
            const authError = makeError ? makeError("INVALID_CREDENTIALS", "Invalid email or password") : new Error("Invalid email or password");
            authError.code = "INVALID_CREDENTIALS";
            throw authError;
          }
          
          throw err;
        }
      }

      async function getActiveAccount() {
        try {
          const stored = localStorage.getItem('wat_active_account');
          if (stored) {
            return JSON.parse(stored);
          }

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
          log.error("[WAT/APIAuthService] Error getting active account", err);
          return null;
        }
      }

      async function listAccounts() {
        const active = await getActiveAccount();
        return active ? [active] : [];
      }

      async function signIn({ email, token, displayName, credentials } = {}) {
        const id = normalizeEmail ? normalizeEmail(email) : String(email || "").trim().toLowerCase();
        if (!id) throw makeError ? makeError("EMAIL_INVALID", "Correo inválido") : new Error("Correo inválido");

        let finalToken = String(token || "").trim();
        if (!finalToken) throw makeError ? makeError("TOKEN_INVALID", "Token requerido") : new Error("Token requerido");

        const account = {
          email: id,
          displayName: displayName || id,
          token: finalToken,
          createdAt: Date.now()
        };

        localStorage.setItem('wat_active_account', JSON.stringify(account));
        
        bus.publish?.(AUTH_EVENTS?.SIGNED_IN || "auth:signed-in", { account });
        return account;
      }

      async function signOut() {
        try {
          log.info("[WAT/APIAuthService] Signing out via API");
          // Call server logout endpoint
          await apiClient.post('/auth/logout');
          log.info("[WAT/APIAuthService] Server logout successful");
        } catch (err) {
          log.warn("[WAT/APIAuthService] Server logout failed, continuing with local logout", err);
        }
        
        // Clear local storage
        localStorage.removeItem('wat_active_account');
        bus.publish?.(AUTH_EVENTS?.SIGNED_OUT || "auth:signed-out", {});
        log.info("[WAT/APIAuthService] Local logout completed");
      }

      async function switchAccount(email) {
        throw new Error("Account switching not supported with API authentication");
      }

      async function deleteAccount(email) {
        throw new Error("Account deletion not implemented");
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

    async function signIn({ email, token, displayName, credentials } = {}) {
      const id = normalizeEmail ? normalizeEmail(email) : String(email || "").trim().toLowerCase();
      if (!id) throw makeError ? makeError("EMAIL_INVALID", "Correo inválido") : new Error("Correo inválido");

      let finalToken = String(token || "").trim();
      if (!finalToken && typeof tokenProvider === "function") {
        try {
          finalToken = await tokenProvider({ email: id, credentials });
        } catch (err) {
          log.error("[WAT/auth-service] tokenProvider falló", err);
          throw makeError ? makeError("TOKEN_FETCH_FAILED", "No se pudo obtener token", err) : err;
        }
      }

      if (!finalToken) throw makeError ? makeError("TOKEN_INVALID", "Token requerido") : new Error("Token requerido");

      const account = await repository.upsertAccount({ email: id, displayName, token: finalToken });
      bus.publish?.(AUTH_EVENTS?.SIGNED_IN || "auth:signed-in", { account });
      return account;
    }

    async function signOut() {
      await repository.setCurrentAccount(null);
      bus.publish?.(AUTH_EVENTS?.SIGNED_OUT || "auth:signed-out", {});
    }

    async function switchAccount(email) {
      const account = await repository.switchAccount(email);
      bus.publish?.(AUTH_EVENTS?.ACCOUNT_SWITCHED || "auth:account-switched", { account });
      return account;
    }

    async function deleteAccount(email) {
      const ok = await repository.deleteAccount(email);
      if (ok) {
        bus.publish?.(AUTH_EVENTS?.ACCOUNT_DELETED || "auth:account-deleted", { email });
      }
      return ok;
    }

    async function getActiveAccount() {
      return await repository.getActiveAccount();
    }

    async function listAccounts() {
      return await repository.listAccounts();
    }

    async function signUp({ email, password, displayName, confirmPassword } = {}) {
      if (!createUserRegistration) {
        throw new Error("[WAT/auth-service] User registration not available");
      }

      const registration = createUserRegistration({ email, password, displayName, confirmPassword });
      const hashedPassword = hashPassword ? hashPassword(registration.password) : registration.password;
      
      log.info("[WAT/auth-service] SignUp attempt", { 
        email: registration.email, 
        hasHashPassword: !!hashPassword,
        hashedPassword: hashedPassword.substring(0, 10) + "..."
      });
      
      // Check if user already exists
      const existingAccounts = await repository.listAccounts();
      const existingUser = existingAccounts.find(acc => acc.email === registration.email);
      
      if (existingUser) {
        throw makeError ? makeError("USER_EXISTS", "User already exists") : new Error("User already exists");
      }

      // Create a demo API token for new users
      const demoToken = `sk-demo-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      const account = await repository.upsertAccount({ 
        email: registration.email, 
        displayName: registration.displayName, 
        token: demoToken,
        password: hashedPassword
      });
      
      log.info("[WAT/auth-service] Account created", { 
        email: account.email, 
        hasPassword: !!account.password,
        passwordLength: account.password?.length
      });
      
      bus.publish?.(AUTH_EVENTS?.SIGNED_UP || "auth:signed-up", { account });
      return account;
    }

    async function signInWithPassword({ email, password } = {}) {
      const id = normalizeEmail ? normalizeEmail(email) : String(email || "").trim().toLowerCase();
      if (!id) throw makeError ? makeError("EMAIL_INVALID", "Correo inválido") : new Error("Correo inválido");

      // Use findUserByEmail if available (MongoDB), otherwise fallback to listAccounts
      const user = repository.findUserByEmail ? 
        await repository.findUserByEmail(id) : 
        (await repository.listAccounts()).find(acc => acc.email === id);
      
      log.info("[WAT/auth-service] SignIn attempt", { email: id, hasUser: !!user, hasPassword: !!user?.password });
      
      if (!user) {
        throw makeError ? makeError("USER_NOT_FOUND", "User not found") : new Error("User not found");
      }

      if (!user.password) {
        log.warn("[WAT/auth-service] No password set for user", { email: id });
        throw makeError ? makeError("PASSWORD_NOT_SET", "Password not set for this account") : new Error("Password not set for this account");
      }

      const isValidPassword = verifyPassword ? verifyPassword(password, user.password) : false;
      
      log.info("[WAT/auth-service] Password verification", { 
        hasVerifyPassword: !!verifyPassword, 
        isValidPassword
      });
      
      if (!isValidPassword) {
        throw makeError ? makeError("INVALID_PASSWORD", "Invalid password") : new Error("Invalid password");
      }

      const account = await repository.setCurrentAccount(user.email);
      bus.publish?.(AUTH_EVENTS?.SIGNED_IN || "auth:signed-in", { account });
      return account;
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

  ns.createAuthService = ns.createAuthService || createAuthService;
})();
