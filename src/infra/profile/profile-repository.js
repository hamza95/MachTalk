(() => {
  "use strict";

  const ns = window.WAT_INFRA_PROFILE || (window.WAT_INFRA_PROFILE = {});

  function createProfileRepository({ userStorageRepo, contactStorageRepo, createUserProfile, createContactProfile }) {
    if (!userStorageRepo || !contactStorageRepo) throw new Error("[WAT/profile-repo] storage repos requeridos");

    async function getUserProfile() {
      const raw = await userStorageRepo.read();
      return createUserProfile ? createUserProfile(raw) : raw;
    }

    async function saveUserProfile(patch) {
      const next = createUserProfile ? createUserProfile(patch) : patch;
      await userStorageRepo.write(next.toJSON ? next.toJSON() : next);
      return next;
    }

    async function mergeUserProfile(diff) {
      await userStorageRepo.merge(diff);
      const merged = await userStorageRepo.read();
      return createUserProfile ? createUserProfile(merged) : merged;
    }

    async function getContactProfiles() {
      const raw = await contactStorageRepo.read();
      const result = {};
      Object.entries(raw || {}).forEach(([key, value]) => {
        try {
          result[key] = createContactProfile ? createContactProfile(value) : value;
        } catch {
          result[key] = createContactProfile ? createContactProfile({}) : {};
        }
      });
      return result;
    }

    async function getContactProfile(chatKey) {
      const raw = await contactStorageRepo.read();
      const entry = raw?.[chatKey];
      if (!entry) return null;
      try {
        return createContactProfile ? createContactProfile(entry) : entry;
      } catch {
        return createContactProfile ? createContactProfile({}) : {};
      }
    }

    async function setContactProfile(chatKey, data) {
      const profile = createContactProfile ? createContactProfile(data) : data;
      const json = profile.toJSON ? profile.toJSON() : profile;
      await contactStorageRepo.merge({ [chatKey]: json });
      return profile;
    }

    async function removeContactProfile(chatKey) {
      const existing = await contactStorageRepo.read();
      if (!existing || !existing[chatKey]) return false;
      delete existing[chatKey];
      await contactStorageRepo.write(existing);
      return true;
    }

    return {
      getUserProfile,
      saveUserProfile,
      mergeUserProfile,
      getContactProfiles,
      getContactProfile,
      setContactProfile,
      removeContactProfile
    };
  }

  ns.createProfileRepository = ns.createProfileRepository || createProfileRepository;
})();
