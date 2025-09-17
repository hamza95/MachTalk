const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

let events;

beforeEach(() => {
  global.window = {};
  events = [];
  delete require.cache[require.resolve("../src/app/profile/profile-service.js")];
  delete require.cache[require.resolve("../src/app/profile/profile-events.js")];
});

function createService(overrides = {}) {
  require("../src/app/profile/profile-events.js");
  require("../src/app/profile/profile-service.js");
  const { createProfileService } = global.window.WAT_APP_PROFILE;

  const storage = {
    profile: { native_lang: "es", lang: "es", country: "auto", about: "" },
    contacts: {},
    async getUserProfile() { return this.profile; },
    async saveUserProfile(next) { this.profile = next; return next; },
    async getContactProfile(key) { return this.contacts[key] || null; },
    async setContactProfile(key, data) { this.contacts[key] = data; return data; },
    async removeContactProfile(key) { const existed = !!this.contacts[key]; delete this.contacts[key]; return existed; },
    async getContactProfiles() { return this.contacts; }
  };

  const repository = overrides.repository || storage;
  const eventBus = overrides.eventBus || { publish: (type, payload) => events.push({ type, payload }) };
  const logger = overrides.logger || { error() {}, warn() {}, info() {} };
  return createProfileService({ repository, eventBus, logger });
}

test("updateUserProfile writes via repository and emits event", async () => {
  const service = createService();
  const updated = await service.updateUserProfile({ native_lang: "en", about: "Hi" });
  assert.equal(updated.native_lang || updated.lang, "en");
  assert.equal(events.at(-1).type, global.window.WAT_APP_PROFILE.PROFILE_EVENTS.USER_UPDATED);
});

test("setContactProfile stores data and emits event", async () => {
  const service = createService();
  const profile = await service.setContactProfile("chat-1", { lang: "en", relation: "Friend" });
  assert.equal(profile.lang, "en");
  assert.equal(events.at(-1).type, global.window.WAT_APP_PROFILE.PROFILE_EVENTS.CONTACT_UPDATED);
});

test("removeContactProfile publishes event when removed", async () => {
  const storage = {
    profile: {},
    contacts: { "chat-2": { lang: "en" } },
    async getUserProfile() { return this.profile; },
    async saveUserProfile(next) { this.profile = next; return next; },
    async getContactProfile(key) { return this.contacts[key] || null; },
    async setContactProfile(key, data) { this.contacts[key] = data; return data; },
    async removeContactProfile(key) { const existed = !!this.contacts[key]; delete this.contacts[key]; return existed; },
    async getContactProfiles() { return this.contacts; }
  };
  const service = createService({ repository: storage });
  const removed = await service.removeContactProfile("chat-2");
  assert.equal(removed, true);
  assert.equal(events.at(-1).type, global.window.WAT_APP_PROFILE.PROFILE_EVENTS.CONTACT_REMOVED);
});

