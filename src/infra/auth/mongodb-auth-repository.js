(() => {
  "use strict";

  const ns = window.WAT_INFRA_AUTH || (window.WAT_INFRA_AUTH = {});

  function createMongoDBAuthRepository({ 
    mongoClient, 
    createUserAccount, 
    createApiToken, 
    logger,
    databaseName = "whatsapp_translator",
    collectionName = "users"
  }) {
    if (!mongoClient) throw new Error("[WAT/mongodb-auth-repo] mongoClient requerido");
    const log = logger || console;

    const db = mongoClient.db(databaseName);
    const collection = db.collection(collectionName);

    async function getActiveAccount() {
      try {
        const user = await collection.findOne({ isActive: true });
        if (!user) return null;
        
        return createUserFromEntry(user);
      } catch (err) {
        log.error("[WAT/mongodb-auth-repo] Error getting active account", err);
        return null;
      }
    }

    function createUserFromEntry(entry) {
      return createUserAccount({
        email: entry.email,
        displayName: entry.displayName,
        token: createApiToken(entry.token),
        password: entry.password,
        createdAt: entry.createdAt,
        updatedAt: entry.updatedAt
      });
    }

    async function upsertAccount({ email, displayName, token, password }) {
      try {
        const now = Date.now();
        const filter = { email };
        const update = {
          $set: {
            email,
            displayName: displayName || email,
            token: token || null,
            password: password || null,
            updatedAt: now,
            isActive: true
          },
          $setOnInsert: {
            createdAt: now
          }
        };
        const options = { upsert: true, returnDocument: 'after' };

        const result = await collection.findOneAndUpdate(filter, update, options);
        const user = result.value || result;

        // Deactivate all other accounts
        await collection.updateMany(
          { email: { $ne: email } },
          { $set: { isActive: false } }
        );

        log.info("[WAT/mongodb-auth-repo] Account upserted", { 
          email: user.email, 
          hasPassword: !!user.password 
        });

        return createUserFromEntry(user);
      } catch (err) {
        log.error("[WAT/mongodb-auth-repo] Error upserting account", err);
        throw err;
      }
    }

    async function listAccounts() {
      try {
        const users = await collection.find({}).toArray();
        return users.map(createUserFromEntry);
      } catch (err) {
        log.error("[WAT/mongodb-auth-repo] Error listing accounts", err);
        return [];
      }
    }

    async function setCurrentAccount(email) {
      try {
        // Deactivate all accounts
        await collection.updateMany({}, { $set: { isActive: false } });
        
        // Activate the specified account
        const result = await collection.findOneAndUpdate(
          { email },
          { $set: { isActive: true, updatedAt: Date.now() } },
          { returnDocument: 'after' }
        );

        if (!result.value) {
          throw new Error(`User with email ${email} not found`);
        }

        log.info("[WAT/mongodb-auth-repo] Current account set", { email });
        return createUserFromEntry(result.value);
      } catch (err) {
        log.error("[WAT/mongodb-auth-repo] Error setting current account", err);
        throw err;
      }
    }

    async function deleteAccount(email) {
      try {
        const result = await collection.deleteOne({ email });
        
        if (result.deletedCount === 0) {
          throw new Error(`User with email ${email} not found`);
        }

        log.info("[WAT/mongodb-auth-repo] Account deleted", { email });
        return true;
      } catch (err) {
        log.error("[WAT/mongodb-auth-repo] Error deleting account", err);
        throw err;
      }
    }

    async function findUserByEmail(email) {
      try {
        const user = await collection.findOne({ email });
        return user ? createUserFromEntry(user) : null;
      } catch (err) {
        log.error("[WAT/mongodb-auth-repo] Error finding user by email", err);
        return null;
      }
    }

    async function createIndexes() {
      try {
        await collection.createIndex({ email: 1 }, { unique: true });
        await collection.createIndex({ isActive: 1 });
        log.info("[WAT/mongodb-auth-repo] Indexes created successfully");
      } catch (err) {
        log.error("[WAT/mongodb-auth-repo] Error creating indexes", err);
      }
    }

    return {
      getActiveAccount,
      upsertAccount,
      listAccounts,
      setCurrentAccount,
      deleteAccount,
      findUserByEmail,
      createIndexes
    };
  }

  ns.createMongoDBAuthRepository = ns.createMongoDBAuthRepository || createMongoDBAuthRepository;
})();
