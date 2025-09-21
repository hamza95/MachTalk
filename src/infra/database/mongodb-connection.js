(() => {
  "use strict";

  const ns = window.WAT_INFRA_DATABASE || (window.WAT_INFRA_DATABASE = {});

  function createMongoDBConnection({ 
    connectionString = "mongodb+srv://hamzaazmat619:1234ABCD@webtranslatorcluster.dxspjtq.mongodb.net/?retryWrites=true&w=majority&appName=WebTranslatorCluster",
    logger 
  } = {}) {
    const log = logger || console;
    let client = null;
    let isConnected = false;

    async function connect() {
      try {
        if (isConnected && client) {
          return client;
        }

        const { MongoClient } = require('mongodb');
        client = new MongoClient(connectionString);
        
        await client.connect();
        isConnected = true;
        
        log.info("[WAT/mongodb-connection] Connected to MongoDB", { connectionString });
        return client;
      } catch (err) {
        log.error("[WAT/mongodb-connection] Failed to connect to MongoDB", err);
        throw err;
      }
    }

    async function disconnect() {
      try {
        if (client && isConnected) {
          await client.close();
          isConnected = false;
          client = null;
          log.info("[WAT/mongodb-connection] Disconnected from MongoDB");
        }
      } catch (err) {
        log.error("[WAT/mongodb-connection] Error disconnecting from MongoDB", err);
      }
    }

    async function getClient() {
      if (!isConnected || !client) {
        await connect();
      }
      return client;
    }

    function isConnectionActive() {
      return isConnected && client;
    }

    return {
      connect,
      disconnect,
      getClient,
      isConnectionActive
    };
  }

  ns.createMongoDBConnection = ns.createMongoDBConnection || createMongoDBConnection;
})();
