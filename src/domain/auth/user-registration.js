(() => {
  "use strict";

  const ns = window.WAT_DOMAIN_AUTH || (window.WAT_DOMAIN_AUTH = {});

  function validatePassword(password) {
    if (!password || typeof password !== "string") {
      const err = new Error("Password is required");
      err.code = "PASSWORD_REQUIRED";
      throw err;
    }
    
    if (password.length < 8) {
      const err = new Error("Password must be at least 8 characters long");
      err.code = "PASSWORD_TOO_SHORT";
      throw err;
    }
    
    if (password.length > 128) {
      const err = new Error("Password must be less than 128 characters");
      err.code = "PASSWORD_TOO_LONG";
      throw err;
    }
    
    // Check for at least one letter and one number
    if (!/[a-zA-Z]/.test(password)) {
      const err = new Error("Password must contain at least one letter");
      err.code = "PASSWORD_NO_LETTER";
      throw err;
    }
    
    if (!/\d/.test(password)) {
      const err = new Error("Password must contain at least one number");
      err.code = "PASSWORD_NO_NUMBER";
      throw err;
    }
    
    return true;
  }

  function validateEmail(email) {
    const normalized = String(email || "").trim().toLowerCase();
    if (!normalized) {
      const err = new Error("Email is required");
      err.code = "EMAIL_REQUIRED";
      throw err;
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalized)) {
      const err = new Error("Invalid email format");
      err.code = "EMAIL_INVALID";
      throw err;
    }
    
    return normalized;
  }

  function createUserRegistration({ email, password, displayName, confirmPassword }) {
    const normalizedEmail = validateEmail(email);
    validatePassword(password);
    
    if (password !== confirmPassword) {
      const err = new Error("Passwords do not match");
      err.code = "PASSWORDS_MISMATCH";
      throw err;
    }
    
    const now = Date.now();
    const name = String(displayName || normalizedEmail).trim();
    
    return Object.freeze({
      email: normalizedEmail,
      password: password, // In real app, this would be hashed
      displayName: name,
      createdAt: now,
      toJSON: () => ({
        email: normalizedEmail,
        displayName: name,
        createdAt: now
        // Never include password in JSON
      })
    });
  }

  function hashPassword(password) {
    // Simple hash for browser environment - in production, use server-side bcrypt
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      const char = password.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString(36);
  }

  function verifyPassword(password, hashedPassword) {
    return hashPassword(password) === hashedPassword;
  }

  ns.createUserRegistration = ns.createUserRegistration || createUserRegistration;
  ns.validatePassword = ns.validatePassword || validatePassword;
  ns.validateEmail = ns.validateEmail || validateEmail;
  ns.hashPassword = ns.hashPassword || hashPassword;
  ns.verifyPassword = ns.verifyPassword || verifyPassword;
})();
