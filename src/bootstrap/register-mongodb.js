(() => {
  "use strict";

  const container = window.WAT_RUNTIME?.container;
  if (!container) return;

  // Register MongoDB Connection
  container.register("MongoDBConnection", (c) => {
    const connectionFactory = window.WAT_INFRA_DATABASE?.createMongoDBConnection;
    const loggerFactory = c.resolve("LoggerFactory");
    const logger = loggerFactory("[WAT/MongoDBConnection]");
    
    return connectionFactory({
      connectionString: process.env.MONGODB_URI || "mongodb+srv://hamzaazmat619:1234ABCD@webtranslatorcluster.dxspjtq.mongodb.net/?retryWrites=true&w=majority&appName=WebTranslatorCluster",
      logger
    });
  });

  // Register MongoDB Auth Repository
  container.register("MongoDBAuthRepository", (c) => {
    const repoFactory = window.WAT_INFRA_AUTH?.createMongoDBAuthRepository;
    const createUserAccount = window.WAT_DOMAIN_AUTH?.createUserAccount;
    const createApiToken = window.WAT_DOMAIN_AUTH?.createApiToken;
    const loggerFactory = c.resolve("LoggerFactory");
    const mongoConnection = c.resolve("MongoDBConnection");
    const logger = loggerFactory("[WAT/MongoDBAuthRepository]");
    
    return repoFactory({
      mongoClient: mongoConnection,
      createUserAccount,
      createApiToken,
      logger,
      databaseName: "whatsapp_translator",
      collectionName: "users"
    });
  });

  // Override AuthService to use API client
  container.register("AuthService", (c) => {
    const serviceFactory = window.WAT_APP_AUTH?.createAPIAuthService;
    const apiClient = c.resolve("APIClient");
    const eventBus = c.resolve("EventBus");
    const loggerFactory = c.resolve("LoggerFactory");
    const logger = loggerFactory("[WAT/APIAuthService]");
    return serviceFactory({ apiClient, eventBus, logger });
  }, { override: true });

  // Register API Client for HTTP requests to the server
  container.register("APIClient", (c) => {
    const loggerFactory = c.resolve("LoggerFactory");
    const logger = loggerFactory("[WAT/APIClient]");
    const baseURL = "http://localhost:3000/api";
    
    return {
      async post(endpoint, data) {
        try {
          const response = await fetch(`${baseURL}${endpoint}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
          });
          
          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'API request failed');
          }
          
          return await response.json();
        } catch (err) {
          logger.error("API request failed", { endpoint, error: err.message });
          throw err;
        }
      },
      
      async get(endpoint) {
        try {
          const response = await fetch(`${baseURL}${endpoint}`);
          
          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'API request failed');
          }
          
          return await response.json();
        } catch (err) {
          logger.error("API request failed", { endpoint, error: err.message });
          throw err;
        }
      }
    };
  });
})();
